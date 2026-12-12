import dns from "node:dns/promises";
import https from "node:https";
import net from "node:net";
import tls from "node:tls";
import { LETSENCRYPT_ROOT_YR_PEM, LETSENCRYPT_YR1_PEM } from "./certs";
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

const BROWSER_USER_AGENT =
  "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0.0.0 Safari/537.36";

const portalHttpsAgent = new https.Agent({
  keepAlive: false,
  ca: [...tls.rootCertificates, LETSENCRYPT_YR1_PEM, LETSENCRYPT_ROOT_YR_PEM],
});

export class PortalUpstreamError extends Error {
  constructor(
    message: string,
    readonly statusCode: 502 | 504 = 502
  ) {
    super(message);
    this.name = "PortalUpstreamError";
  }
}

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
  private lastUrl?: string;

  constructor(host: string) {
    this.host = host;
  }

  private cookieHeader(): string {
    return [...this.cookies.entries()].map(([k, v]) => `${k}=${v}`).join("; ");
  }

  private ingestSetCookies(rawHeader: string | string[] | undefined): void {
    if (!rawHeader) return;
    const list = Array.isArray(rawHeader) ? rawHeader : [rawHeader];
    for (const headerLine of list) {
      const pair = headerLine.split(";")[0]?.trim();
      if (!pair) continue;
      const eq = pair.indexOf("=");
      if (eq <= 0) continue;
      const name = pair.slice(0, eq).trim();
      const val = pair.slice(eq + 1).trim();
      if (val) {
        this.cookies.set(name, val);
      } else {
        this.cookies.delete(name);
      }
    }
  }

  private requestOnce(
    urlString: string,
    method: "GET" | "POST",
    formBody?: string,
    timeoutMs = 20000
  ): Promise<{
    statusCode: number;
    location?: string;
    body: string;
    timings: { dnsMs: number; tcpMs: number; tlsMs: number; totalMs: number };
  }> {
    return new Promise((resolve, reject) => {
      const startedAt = Date.now();
      let phase: "dns" | "tcp" | "tls" | "http" = "dns";
      let dnsDoneAt = startedAt;
      let tcpDoneAt = startedAt;
      let tlsDoneAt = startedAt;

      const headers: Record<string, string> = {
        "User-Agent": BROWSER_USER_AGENT,
        Accept: "text/html,application/xhtml+xml,application/xml;q=0.9,image/avif,image/webp,*/*;q=0.8",
        "Accept-Language": "en-IN,en;q=0.9",
        "Upgrade-Insecure-Requests": "1",
      };
      const cookie = this.cookieHeader();
      if (cookie) {
        headers.Cookie = cookie;
      }
      if (method === "POST") {
        headers["Content-Type"] = "application/x-www-form-urlencoded";
        headers["Content-Length"] = String(Buffer.byteLength(formBody ?? "", "utf8"));
        headers.Origin = `https://${this.host}`;
        if (this.lastUrl) {
          headers.Referer = this.lastUrl;
        }
      }

      const req = https.request(
        urlString,
        {
          method,
          headers,
          agent: portalHttpsAgent,
          family: 4,
          timeout: timeoutMs,
        },
        (res) => {
          this.ingestSetCookies(res.headers["set-cookie"]);
          const chunks: Buffer[] = [];
          res.on("data", (chunk: Buffer) => chunks.push(chunk));
          res.on("end", () => {
            const totalMs = Date.now() - startedAt;
            this.lastUrl = urlString;
            resolve({
              statusCode: res.statusCode ?? 0,
              location: res.headers.location,
              body: Buffer.concat(chunks).toString("utf8"),
              timings: {
                dnsMs: dnsDoneAt - startedAt,
                tcpMs: tcpDoneAt - dnsDoneAt,
                tlsMs: tlsDoneAt - tcpDoneAt,
                totalMs,
              },
            });
          });
        }
      );

      req.on("socket", (socket) => {
        socket.on("lookup", () => {
          dnsDoneAt = Date.now();
          phase = "tcp";
        });
        socket.on("connect", () => {
          tcpDoneAt = Date.now();
          phase = "tls";
        });
        socket.on("secureConnect", () => {
          tlsDoneAt = Date.now();
          phase = "http";
        });
      });

      req.on("timeout", () => {
        const elapsed = Date.now() - startedAt;
        console.error(
          `[portal-sync] timeout host=${this.host} method=${method} phase=${phase} elapsedMs=${elapsed}`
        );
        req.destroy(
          new PortalUpstreamError(
            `Request to https://${this.host} timed out during ${phase} (${elapsed}ms).`,
            504
          )
        );
      });
      req.on("error", (err) => {
        if (err instanceof PortalUpstreamError) {
          reject(err);
          return;
        }
        const elapsed = Date.now() - startedAt;
        console.error(
          `[portal-sync] socket-error host=${this.host} method=${method} phase=${phase} elapsedMs=${elapsed} err=${err.message}`
        );
        reject(
          new PortalUpstreamError(
            `Could not connect to https://${this.host} (${phase}): ${err.message}`,
            502
          )
        );
      });

      if (method === "POST" && formBody) {
        req.write(formBody);
      }
      req.end();
    });
  }

  private async requestWithRedirects(
    path: string,
    method: "GET" | "POST",
    formBody?: string
  ): Promise<HttpResult> {
    let currentUrl = `https://${this.host}${path}`;
    let currentMethod: "GET" | "POST" = method;
    let currentBody = formBody;

    for (let hop = 0; hop <= 5; hop++) {
      const res = await this.requestOnce(currentUrl, currentMethod, currentBody);

      if (
        (res.statusCode === 301 ||
          res.statusCode === 302 ||
          res.statusCode === 303 ||
          res.statusCode === 307 ||
          res.statusCode === 308) &&
        res.location
      ) {
        const nextParsed = new URL(res.location, currentUrl);
        if (nextParsed.protocol !== "https:" || nextParsed.hostname !== this.host) {
          throw new Error(`Unexpected redirect outside https://${this.host}`);
        }
        currentUrl = nextParsed.toString();
        if (res.statusCode !== 307 && res.statusCode !== 308) {
          currentMethod = "GET";
          currentBody = undefined;
        }
        continue;
      }

      if (res.statusCode < 200 || res.statusCode >= 400) {
        if (res.statusCode >= 500) {
          throw new PortalUpstreamError(`College portal returned HTTP ${res.statusCode}.`, 502);
        }
        throw new Error(`College portal returned HTTP ${res.statusCode}.`);
      }

      return { html: res.body, finalUrl: currentUrl };
    }

    throw new PortalUpstreamError(`Too many redirects from https://${this.host}`, 502);
  }

  async probe(path = "/Internet/Student/Login.aspx"): Promise<{
    statusCode: number;
    timings: { dnsMs: number; tcpMs: number; tlsMs: number; totalMs: number };
    hasViewState: boolean;
  }> {
    const res = await this.requestOnce(`https://${this.host}${path}`, "GET", undefined, 10000);
    return {
      statusCode: res.statusCode,
      timings: res.timings,
      hasViewState: /__VIEWSTATE/i.test(res.body),
    };
  }

  async get(path: string): Promise<HttpResult> {
    return this.requestWithRedirects(path, "GET");
  }

  async post(path: string, formData: Record<string, string>): Promise<HttpResult> {
    const body = new URLSearchParams(formData).toString();
    return this.requestWithRedirects(path, "POST", body);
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

export async function probePortalHost(rawHost: string) {
  const host = normalizePortalHost(rawHost);
  if (!host) {
    throw new Error("Invalid college portal host.");
  }
  await assertPublicHost(host);
  const session = new PortalHttpSession(host);
  return session.probe();
}
