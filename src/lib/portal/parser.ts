import type {
  AttendanceRecord,
  AttendanceSummary,
  StudentProfile,
  TimetableEntry,
} from "./types";

function decodeHtmlEntities(text: string): string {
  return text
    .replace(/&nbsp;/gi, " ")
    .replace(/&amp;/gi, "&")
    .replace(/&lt;/gi, "<")
    .replace(/&gt;/gi, ">")
    .replace(/&quot;/gi, '"')
    .replace(/&#39;/g, "'")
    .replace(/&#(\d+);/g, (_, n) => String.fromCharCode(Number(n)));
}

export function cleanCellText(rawHtml: string): string {
  return decodeHtmlEntities(rawHtml.replace(/<[^>]+>/g, " "))
    .replace(/\s+/g, " ")
    .trim();
}

export function extractHiddenFields(html: string): Record<string, string> {
  const fields: Record<string, string> = {};
  for (const match of html.matchAll(/<input[^>]+type=["']hidden["'][^>]*>/gi)) {
    const tag = match[0];
    const name = tag.match(/\bname=["']([^"']*)["']/i)?.[1];
    const valueMatch = tag.match(/\bvalue=(?:"([^"]*)"|'([^']*)')/i);
    const val = decodeHtmlEntities(valueMatch?.[1] ?? valueMatch?.[2] ?? "");
    if (name) {
      fields[name] = val;
    }
  }
  return fields;
}

export function extractFormAction(html: string, currentPath: string): string {
  const actionMatch = html.match(/<form[^>]+action=(?:"([^"]*)"|'([^']*)')/i);
  const rawAction = decodeHtmlEntities(actionMatch?.[1] ?? actionMatch?.[2] ?? "").trim();
  if (!rawAction || rawAction.startsWith("#")) return currentPath;
  if (rawAction.startsWith("/")) return rawAction;
  const dir = currentPath.slice(0, currentPath.lastIndexOf("/") + 1);
  return `${dir}${rawAction}`;
}

export function extractSubmitButton(html: string): { name: string; value: string } {
  for (const match of html.matchAll(/<input[^>]+type=["']submit["'][^>]*>/gi)) {
    const tag = match[0];
    const name = tag.match(/\bname=["']([^"']*)["']/i)?.[1];
    const valMatch = tag.match(/\bvalue=(?:"([^"]*)"|'([^']*)')/i);
    if (name) {
      return { name, value: decodeHtmlEntities(valMatch?.[1] ?? valMatch?.[2] ?? "Submit") };
    }
  }
  return { name: "btnsearch", value: "Submit" };
}

export function extractSelectOptions(html: string, fieldName: string): Array<{ value: string; label: string }> {
  const selectRe = new RegExp(
    `<select[^>]*name=["']${fieldName}["'][^>]*>([\\s\\S]*?)<\\/select>`,
    "i"
  );
  const match = html.match(selectRe);
  if (!match) return [];

  const options: Array<{ value: string; label: string }> = [];
  for (const opt of match[1].matchAll(/<option([^>]*)>([\s\S]*?)<\/option>/gi)) {
    const attrs = opt[1];
    const valMatch = attrs.match(/\bvalue=(?:"([^"]*)"|'([^']*)')/i);
    const label = cleanCellText(opt[2]);
    const value = decodeHtmlEntities(valMatch?.[1] ?? valMatch?.[2] ?? label);
    options.push({ value, label });
  }
  return options;
}

export function extractNoSectionMapping(html: string): { name: string; value: string } {
  const labelMatch = html.match(/<label[^>]*for=["']([^"']+)["'][^>]*>\s*NO\s*<\/label>/i);
  if (labelMatch) {
    const id = labelMatch[1];
    const inputMatch = html.match(new RegExp(`<input[^>]*id=["']${id}["'][^>]*>`, "i"));
    if (inputMatch) {
      const name = inputMatch[0].match(/\bname=["']([^"']*)["']/i)?.[1] ?? "section_mapping";
      const val =
        inputMatch[0].match(/\bvalue=(?:"([^"]*)"|'([^']*)')/i)?.[1] ?? id;
      return { name, value: val };
    }
  }
  return { name: "section_mapping", value: "rb_yes0" };
}

export function extractJsAlerts(html: string): string[] {
  const alerts: string[] = [];
  for (const m of html.matchAll(/alert\s*\(\s*(['"])([\s\S]*?)\1\s*\)/gi)) {
    const text = decodeHtmlEntities(m[2]).replace(/\s+/g, " ").trim();
    if (text) alerts.push(text);
  }
  return alerts;
}

function extractLeafRowCells(html: string): string[][] {
  const rows: string[][] = [];
  const chunks = html.split(/<tr\b[^>]*>/i).slice(1);
  for (const chunk of chunks) {
    const inner = chunk.split(/<\/tr>/i)[0] ?? "";
    if (!inner || /<table\b/i.test(inner)) continue;
    const cells = [...inner.matchAll(/<t[hd]\b[^>]*>([\s\S]*?)<\/t[hd]>/gi)].map((c) =>
      cleanCellText(c[1])
    );
    if (cells.some(Boolean)) {
      rows.push(cells);
    }
  }
  return rows;
}

export function parseStudentProfile(
  html: string,
  collegeHost: string,
  fallbackRollNo: string,
  fallbackName: string
): StudentProfile {
  const infoMap = new Map<string, string>();
  for (const cells of extractLeafRowCells(html)) {
    if (cells.length === 2 && cells[0] && cells[1] && cells[1].length < 180) {
      infoMap.set(cells[0].toLowerCase().replace(/\s+/g, " ").trim(), cells[1]);
    }
  }

  return {
    college: infoMap.get("college") ?? collegeHost,
    collegeHost,
    collegeRollNo: infoMap.get("college rollno") ?? fallbackRollNo,
    examRollNo: infoMap.get("exam rollno.") ?? infoMap.get("exam roll no") ?? "",
    name: infoMap.get("name") ?? fallbackName,
    course: infoMap.get("course") ?? "",
    part: infoMap.get("part") ?? "",
    semester: infoMap.get("semester") ?? "",
  };
}

export function parseTimetableHtml(html: string): TimetableEntry[] {
  const entries: TimetableEntry[] = [];
  let inDataRows = false;

  for (const cells of extractLeafRowCells(html)) {
    if (
      cells.length >= 7 &&
      /sr\.?\s*no/i.test(cells[0]) &&
      /paper/i.test(cells[1]) &&
      /paper\s*name/i.test(cells[2])
    ) {
      inDataRows = true;
      continue;
    }

    if (!inDataRows) continue;
    if (cells.length >= 8 && /^\d+$/.test(cells[0])) {
      entries.push({
        srNo: cells[0],
        paperId: cells[1],
        paperName: cells[2],
        facultyName: cells[3],
        section: cells[4],
        day: cells[5],
        period: cells[6],
        roomName: cells[7],
      });
    } else if (entries.length > 0 && cells.length < 6) {
      break;
    }
  }

  return entries;
}

function toInt(val: string | undefined): number {
  const parsed = Number.parseInt((val ?? "").replace(/[^\d-]/g, ""), 10);
  return Number.isFinite(parsed) ? parsed : 0;
}

export function parseAttendanceHtml(html: string): {
  records: AttendanceRecord[];
  summary: AttendanceSummary;
} {
  const records: AttendanceRecord[] = [];
  let inDataRows = false;

  for (const cells of extractLeafRowCells(html)) {
    if (
      cells.length >= 16 &&
      /sr\.?\s*no/i.test(cells[0]) &&
      /paper\s*code/i.test(cells[1])
    ) {
      inDataRows = true;
      continue;
    }

    if (!inDataRows) continue;
    if (cells.length >= 19 && /^\d+$/.test(cells[0])) {
      const med = toInt(cells[8]);
      const eca = toInt(cells[9]);
      const sports = toInt(cells[10]);
      const ncc = toInt(cells[11]);
      const nss = toInt(cells[12]);

      records.push({
        srNo: cells[0],
        paperCode: cells[1],
        paperName: cells[2],
        paperType: cells[3],
        month: cells[4],
        lecturesHeld: toInt(cells[6]),
        lecturesAttended: toInt(cells[7]),
        benefitMedical: med,
        benefitOther: eca + sports + ncc + nss,
        totalBenefit: toInt(cells[13]),
        finalHeld: toInt(cells[15]),
        finalAttended: toInt(cells[16]),
        facultyCode: cells[17],
        facultyName: cells[18],
      });
    } else if (records.length > 0 && cells.length < 10) {
      break;
    }
  }

  const plainText = decodeHtmlEntities(html.replace(/<[^>]+>/g, " ")).replace(/\s+/g, " ");
  const deliveredMatch = plainText.match(/Total Lect\.\s*Delivered:\s*(\d+)/i);
  const attendedMatch = plainText.match(
    /Total Lect\.\s*Attended\s*\([^)]*\):\s*(\d+)/i
  );
  const percentMatch = plainText.match(/Percent Attd\.\s*\([^)]*\):\s*([\d.]+)/i);

  const fallbackHeld = records.reduce((acc, r) => acc + r.finalHeld, 0);
  const fallbackAttd = records.reduce((acc, r) => acc + r.finalAttended, 0);

  const totalDelivered = deliveredMatch ? Number(deliveredMatch[1]) : fallbackHeld;
  const totalAttended = attendedMatch ? Number(attendedMatch[1]) : fallbackAttd;
  const percentIncludingMedical = percentMatch
    ? Number(percentMatch[1])
    : totalDelivered > 0
      ? Number(((totalAttended / totalDelivered) * 100).toFixed(2))
      : 0;

  return {
    records,
    summary: {
      totalDelivered,
      totalAttended,
      percentIncludingMedical,
    },
  };
}

// Leaf table row extractor handles ASP.NET GridViews inside unclosed outer wrapper rows.
export { extractLeafRowCells };
