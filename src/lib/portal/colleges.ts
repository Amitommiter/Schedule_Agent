import type { CollegePortalOption } from "./types";

export const VERIFIED_DU_PORTALS: CollegePortalOption[] = [
  {
    id: "aryabhatta",
    name: "Aryabhatta College",
    shortName: "Aryabhatta",
    host: "aryabhattacollege.in",
    authMode: "password",
  },
  {
    id: "arsd",
    name: "Atma Ram Sanatan Dharma College",
    shortName: "ARSD College",
    host: "arsdcollege.in",
    authMode: "password",
  },
  {
    id: "dcac",
    name: "Delhi College of Arts & Commerce",
    shortName: "DCAC",
    host: "dcacerp.com",
    authMode: "password",
  },
  {
    id: "macerp",
    name: "Maharaja Agrasen College",
    shortName: "Maharaja Agrasen",
    host: "macerp.macdu.in",
    authMode: "password",
  },
  {
    id: "deshbandhu",
    name: "Deshbandhu College (Day)",
    shortName: "Deshbandhu",
    host: "deshbandhucollege.in",
    authMode: "dob",
  },
  {
    id: "gargi",
    name: "Gargi College",
    shortName: "Gargi",
    host: "gargicollege.co.in",
    authMode: "dob",
  },
  {
    id: "hindu",
    name: "Hindu College",
    shortName: "Hindu",
    host: "hinducollege.biz",
    authMode: "dob",
  },
  {
    id: "jdm",
    name: "Janki Devi Memorial College",
    shortName: "JDM College",
    host: "jdmcollege.co.in",
    authMode: "dob",
  },
  {
    id: "maitreyi",
    name: "Maitreyi College",
    shortName: "Maitreyi",
    host: "maitreyicollege.in",
    authMode: "dob",
  },
  {
    id: "msc",
    name: "Mata Sundri College for Women",
    shortName: "Mata Sundri",
    host: "mscdu.in",
    authMode: "dob",
  },
  {
    id: "pgdav-eve",
    name: "PGDAV College (Evening)",
    shortName: "PGDAV Eve",
    host: "pgdaveve.com",
    authMode: "dob",
  },
  {
    id: "zhdc-eve",
    name: "Zakir Husain Delhi College (Evening)",
    shortName: "Zakir Husain Eve",
    host: "zhdce.in",
    authMode: "dob",
  },
];

export const DEFAULT_TIMETABLE_PATH = "/Internet/Student/TTL_Details_Std_Faculty.aspx";
export const DEFAULT_ATTENDANCE_PATH = "/Internet/Student/Attendance_Report_Monthly.aspx";

export function normalizePortalHost(input: string): string {
  const trimmed = input.trim().toLowerCase();
  if (!trimmed) {
    throw new Error("Enter or select a college portal hostname.");
  }

  let candidate = trimmed;
  if (candidate.includes("://")) {
    const parsed = new URL(candidate);
    if (parsed.protocol !== "https:" && parsed.protocol !== "http:") {
      throw new Error("Portal URL must use HTTPS.");
    }
    candidate = parsed.hostname.toLowerCase();
  } else {
    candidate = candidate.split("/")[0]?.split(":")[0] ?? "";
  }

  if (
    !/^[a-z0-9](?:[a-z0-9-]{0,61}[a-z0-9])?(?:\.[a-z0-9](?:[a-z0-9-]{0,61}[a-z0-9])?)+$/.test(
      candidate
    )
  ) {
    throw new Error("Enter a valid college portal domain (e.g., aryabhattacollege.in).");
  }

  if (
    candidate === "localhost" ||
    candidate.endsWith(".localhost") ||
    candidate.endsWith(".local") ||
    candidate.endsWith(".internal") ||
    /^\d+\.\d+\.\d+\.\d+$/.test(candidate)
  ) {
    throw new Error("Local or numeric IP hosts are not permitted.");
  }

  return candidate;
}

export function normalizePortalPath(input: string | undefined, fallback: string): string {
  const raw = (input ?? "").trim();
  if (!raw) return fallback;

  if (/^[a-z]+:\/\//i.test(raw) || raw.startsWith("//")) {
    throw new Error("Custom portal path must be a relative path on the college domain.");
  }

  const withSlash = raw.startsWith("/") ? raw : `/Internet/Student/${raw}`;
  if (withSlash.includes("..") || withSlash.length > 180 || !/^[a-zA-Z0-9/_.-]+$/.test(withSlash)) {
    throw new Error("Invalid custom portal page path.");
  }
  return withSlash;
}
