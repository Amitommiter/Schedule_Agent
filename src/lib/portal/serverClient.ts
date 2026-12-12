import { execFile } from "node:child_process";
import dns from "node:dns/promises";
import net from "node:net";
import { promisify } from "node:util";
import {
  DEFAULT_ATTENDANCE_PATH,
  DEFAULT_TIMETABLE_PATH,
  normalizePortalHost,
  normalizePortalPath,
} from "./colleges";
import {
  cleanCellText,
  extractFormAction,
  extractHiddenFields,
  extractJsAlerts,
  extractNoSectionMapping,
  extractSelectOptions,
  extractSubmitButton,
  parseAttendanceHtml,
  parseStudentProfile,
  parseTimetableHtml,
} from "./parser";
import type {
  AttendanceRecord,
  PortalSyncRequestPayload,
  SyncedPortalSnapshot,
} from "./types";

const execFileAsync = promisify(execFile);

function isPrivateIp(ip: string): boolean {
  if (net.isIPv4(ip)) {
    const parts = ip.split(".").map(Number);
    if (parts.length !== 4 || parts.some(Number.isNaN)) return true;
    const [a, b] = parts;
    if (a === 0 || a === 10 || a === 127) return true;
    if (a === 169 && b === 254) return true;
    if (a === 172 && b >= 16 && b <= 31) return true;
    if (a === 192 && b === 168) return true;
    if (a === 100 && b >= 64 && b <= 127) return true;
    return false;
  }
  const lower = ip.toLowerCase();
  if (lower === "::1" || lower === "::") return true;
  if (lower.startsWith("fe80:") || lower.startsWith("fc") || lower.startsWith("fd")) {
    return true;
  }
  if (lower.startsWith("::ffff:")) {
    return isPrivateIp(lower.slice(7));
  }
  return false;
}

async function assertPublicHost(host: string): Promise<void> {
  const records = await dns.lookup(host, { all: true });
  if (!records || records.length === 0) {
    throw new Error(`Could not resolve portal host: ${host}`);
  }
  for (const rec of records) {
    if (isPrivateIp(rec.address)) {
      throw new Error(`Resolved address for ${host} is not public.`);
    }
  }
}

interface HttpResult {
  html: string;
  finalUrl: string;
}

class PortalHttpSession {
  private readonly cookies = new Map<string, string>();
  private readonly host: string;

  constructor(host: string) {
    this.host = host;
  }

  private cookieHeader(): string {
    return [...this.cookies.entries()].map(([k, v]) => `${k}=${v}`).join("; ");
  }

  private ingestSetCookie(headerLine: string): void {
    const pair = headerLine.split(";")[0]?.trim();
    if (!pair) return;
    const eq = pair.indexOf("=");
    if (eq <= 0) return;
    const name = pair.slice(0, eq).trim();
    const val = pair.slice(eq + 1).trim();
    if (val) {
      this.cookies.set(name, val);
    } else {
      this.cookies.delete(name);
    }
  }

  private parseCurlOutput(raw: string): HttpResult {
    const marker = "\n__EFFECTIVE_URL__:";
    const markerIdx = raw.lastIndexOf(marker);
    const finalUrl = markerIdx === -1 ? "" : raw.slice(markerIdx + marker.length).trim();
    let rest = markerIdx === -1 ? raw : raw.slice(0, markerIdx);

    while (/^HTTP\/\d(?:\.\d)?\s+\d+/i.test(rest)) {
      const sepCrlf = rest.indexOf("\r\n\r\n");
      const sepLf = rest.indexOf("\n\n");
      const sepIdx =
        sepCrlf !== -1 && (sepLf === -1 || sepCrlf < sepLf) ? sepCrlf : sepLf;
      const sepLen = sepIdx === sepCrlf ? 4 : 2;
      if (sepIdx === -1) break;

      const headerBlock = rest.slice(0, sepIdx);
      for (const line of headerBlock.split(/\r?\n/)) {
        const match = line.match(/^set-cookie:\s*(.+)$/i);
        if (match) this.ingestSetCookie(match[1]);
      }
      rest = rest.slice(sepIdx + sepLen);
    }

    if (finalUrl && !finalUrl.startsWith(`https://${this.host}/`)) {
      throw new Error(`Unexpected redirect outside ${this.host}`);
    }

    return { html: rest, finalUrl };
  }

  private async runCurl(
    url: string,
    method: "GET" | "POST",
    formBody?: string
  ): Promise<HttpResult> {
    const cfgLines = [
      `url = "${url}"`,
      `request = "${method}"`,
      `user-agent = "Mozilla/5.0 (compatible; DU-Portal-Sync/1.0)"`,
    ];
    const cookie = this.cookieHeader();
    if (cookie) {
      cfgLines.push(`header = "Cookie: ${cookie.replace(/"/g, '\\"')}"`);
    }
    if (method === "POST") {
      cfgLines.push(`header = "Content-Type: application/x-www-form-urlencoded"`);
      cfgLines.push(`data-raw = "${(formBody ?? "").replace(/"/g, '\\"')}"`);
    }

    return new Promise((resolve, reject) => {
      const child = execFile(
        "curl",
        [
          "-fsSLi",
          "--proto",
          "=https",
          "--tlsv1.2",
          "--max-redirs",
          "5",
          "--max-time",
          "20",
          "-w",
          "\n__EFFECTIVE_URL__:%{url_effective}\n",
          "-K",
          "-",
        ],
        { maxBuffer: 8 * 1024 * 1024 },
        (error, stdout) => {
          if (error) {
            reject(
              new Error(`Could not connect to https://${this.host}: ${error.message.split("\n")[0]}`)
            );
            return;
          }
          try {
            resolve(this.parseCurlOutput(stdout));
          } catch (parseErr) {
            reject(parseErr);
          }
        }
      );

      child.stdin?.write(cfgLines.join("\n"));
      child.stdin?.end();
    });
  }

  async get(path: string): Promise<HttpResult> {
    return this.runCurl(`https://${this.host}${path}`, "GET");
  }

  async post(path: string, formData: Record<string, string>): Promise<HttpResult> {
    const body = new URLSearchParams(formData).toString();
    return this.runCurl(`https://${this.host}${path}`, "POST", body);
  }
}

function assertNoCaptcha(html: string): void {
  if (/\bcaptcha\b|g-recaptcha|cf-turnstile|h-captcha/i.test(html)) {
    throw new Error(
      "This college portal requires a CAPTCHA challenge that must be solved directly in the browser."
    );
  }
}

function extractInlineLoginError(html: string): string | null {
  const alerts = extractJsAlerts(html);
  if (alerts.length > 0) return alerts[0];

  const lblMsg = html.match(/id=["']lblmsg["'][^>]*>([\s\S]*?)<\/span>/i)?.[1];
  if (lblMsg) {
    const cleaned = cleanCellText(lblMsg);
    if (cleaned) return cleaned;
  }
  return null;
}

function normalizeDobPart(val: string | undefined): string {
  const digits = (val ?? "").trim().replace(/^0+/, "");
  return digits;
}

export async function syncStudentPortal(
  payload: PortalSyncRequestPayload
): Promise<SyncedPortalSnapshot> {
  const host = normalizePortalHost(payload.collegeHost);
  const rollNo = payload.rollNo.trim();
  const studentName = payload.studentName.trim();
  if (!rollNo || !studentName) {
    throw new Error("College Roll No. and Student Name are required.");
  }

  await assertPublicHost(host);

  const session = new PortalHttpSession(host);
  const loginPath = "/Internet/Student/Login.aspx";
  const loginPage = await session.get(loginPath);
  assertNoCaptcha(loginPage.html);

  const loginHidden = extractHiddenFields(loginPage.html);
  const loginAction = extractFormAction(loginPage.html, loginPath);
  const submitBtn = extractSubmitButton(loginPage.html);

  const usesPassword = /name=["']txtpassword["']/i.test(loginPage.html);
  const usesDob =
    /name=["']ddlDD["']/i.test(loginPage.html) &&
    /name=["']ddlMM["']/i.test(loginPage.html) &&
    /name=["']ddlYYYY["']/i.test(loginPage.html);

  if (!usesPassword && !usesDob) {
    throw new Error(
      `Unsupported login form on ${host}. Ensure this college uses the DU student portal.`
    );
  }

  const loginForm: Record<string, string> = {
    ...loginHidden,
    txtrollno: rollNo,
    txtname: studentName,
    [submitBtn.name]: submitBtn.value,
  };

  if (usesPassword) {
    const password = payload.password ?? "";
    if (!password) {
      throw new Error("Enter the student portal password for this college.");
    }
    loginForm.txtpassword = password;
  } else if (usesDob) {
    const dd = normalizeDobPart(payload.dobDay);
    const mm = normalizeDobPart(payload.dobMonth);
    const yyyy = (payload.dobYear ?? "").trim();
    if (!dd || !mm || !/^\d{4}$/.test(yyyy)) {
      throw new Error("Enter Day, Month, and 4-digit Year of birth for this college portal.");
    }
    loginForm.ddlDD = dd;
    loginForm.ddlMM = mm;
    loginForm.ddlYYYY = yyyy;
  }

  const postLogin = await session.post(loginAction, loginForm);
  const stillOnLogin =
    /Login(?:_Npd)?\.aspx/i.test(postLogin.finalUrl) ||
    (/name=["']txtrollno["']/i.test(postLogin.html) &&
      /name=["']txtname["']/i.test(postLogin.html));

  if (stillOnLogin) {
    const portalMsg = extractInlineLoginError(postLogin.html);
    throw new Error(
      portalMsg ??
        "College portal login failed. Check your Roll No., Student Name, and Password/DOB."
    );
  }

  // Fetch Timetable
  const ttlPath = normalizePortalPath(payload.timetablePath, DEFAULT_TIMETABLE_PATH);
  const ttlPage = await session.get(ttlPath);
  const ttlHidden = extractHiddenFields(ttlPage.html);
  const ttlNoRadio = extractNoSectionMapping(ttlPage.html);
  const ttlSubmit = extractSubmitButton(ttlPage.html);
  const dayOptions = extractSelectOptions(ttlPage.html, "ddlday");
  const fullWeekOpt =
    dayOptions.find((o) => /full\s*week/i.test(o.value) || /full\s*week/i.test(o.label))
      ?.value ?? "Full Week Time Table";

  const ttlResult = await session.post(extractFormAction(ttlPage.html, ttlPath), {
    ...ttlHidden,
    [ttlNoRadio.name]: ttlNoRadio.value,
    ddlday: fullWeekOpt,
    [ttlSubmit.name]: ttlSubmit.value,
  });

  const profileFromTtl = parseStudentProfile(ttlResult.html, host, rollNo, studentName);
  const timetable = parseTimetableHtml(ttlResult.html);

  // Fetch Monthly Attendance (Theory + Tutorial, plus Practical if available)
  const attPath = normalizePortalPath(payload.attendancePath, DEFAULT_ATTENDANCE_PATH);
  const attPage = await session.get(attPath);
  const paperOptions = extractSelectOptions(attPage.html, "ddlpapertype");
  const attSubmit = extractSubmitButton(attPage.html);

  const bothOpt =
    paperOptions.find((o) => /both/i.test(o.label) || /TE.*TU/i.test(o.value))?.value ??
    "'TE','TU'";
  const practicalOpt =
    paperOptions.find((o) => /practical/i.test(o.label) || /PE/i.test(o.value))?.value ??
    "'PE'";

  const attAction = extractFormAction(attPage.html, attPath);
  const attHidden1 = extractHiddenFields(attPage.html);

  const attRes1 = await session.post(attAction, {
    ...attHidden1,
    ddlpapertype: bothOpt,
    [attSubmit.name]: attSubmit.value,
  });

  const parsedBoth = parseAttendanceHtml(attRes1.html);
  const profileFromAtt = parseStudentProfile(attRes1.html, host, rollNo, studentName);

  let allAttendance: AttendanceRecord[] = [...parsedBoth.records];
  if (practicalOpt && practicalOpt !== bothOpt) {
    const attHidden2 = extractHiddenFields(attRes1.html);
    const attRes2 = await session.post(attAction, {
      ...attHidden2,
      ddlpapertype: practicalOpt,
      [attSubmit.name]: attSubmit.value,
    });
    const parsedPractical = parseAttendanceHtml(attRes2.html);
    if (parsedPractical.records.length > 0) {
      allAttendance = [
        ...allAttendance,
        ...parsedPractical.records.map((rec, idx) => ({
          ...rec,
          srNo: String(allAttendance.length + idx + 1),
        })),
      ];
    }
  }

  return {
    profile: {
      college: profileFromTtl.college !== host ? profileFromTtl.college : profileFromAtt.college,
      collegeHost: host,
      collegeRollNo: profileFromTtl.collegeRollNo || profileFromAtt.collegeRollNo || rollNo,
      examRollNo: profileFromTtl.examRollNo || profileFromAtt.examRollNo,
      name: profileFromTtl.name || profileFromAtt.name || studentName,
      course: profileFromTtl.course || profileFromAtt.course,
      part: profileFromTtl.part || profileFromAtt.part,
      semester: profileFromTtl.semester || profileFromAtt.semester,
    },
    timetable,
    attendance: allAttendance,
    attendanceSummary: parsedBoth.summary,
    syncedAt: new Date().toISOString(),
  };
}

// Re-export promisified execFile helper cleanly if future portal endpoints need it
export { execFileAsync };
