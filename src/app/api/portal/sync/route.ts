import { execFile } from "node:child_process";
import { NextResponse } from "next/server";
import { PortalUpstreamError, syncStudentPortal } from "@/lib/portal/serverClient";
import type { PortalSyncRequestPayload } from "@/lib/portal/types";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

class AuthVerificationError extends Error {}

const DEFAULT_ALLOWED_ORIGINS = new Set([
  "https://schedules-6514e.web.app",
  "https://schedules-6514e.firebaseapp.com",
  "http://localhost:3000",
  "http://127.0.0.1:3000",
]);

function getAllowedOrigins(): Set<string> {
  const allowed = new Set(DEFAULT_ALLOWED_ORIGINS);
  const externalUrl = process.env.RENDER_EXTERNAL_URL?.trim();
  if (externalUrl) {
    try {
      allowed.add(new URL(externalUrl).origin);
    } catch {
      // ignore invalid URL
    }
  }
  const extra = process.env.PORTAL_ALLOWED_ORIGINS ?? "";
  for (const item of extra.split(",")) {
    const trimmed = item.trim();
    if (trimmed) allowed.add(trimmed);
  }
  return allowed;
}

function corsHeaders(request: Request): Record<string, string> {
  const origin = request.headers.get("origin")?.trim() ?? "";
  const headers: Record<string, string> = {
    "Access-Control-Allow-Methods": "POST, OPTIONS",
    "Access-Control-Allow-Headers": "Content-Type, Authorization",
    Vary: "Origin",
  };
  if (origin && getAllowedOrigins().has(origin)) {
    headers["Access-Control-Allow-Origin"] = origin;
  }
  return headers;
}

function curlJsonPost(
  url: string,
  payloadObj: Record<string, string>
): Promise<{ status: number; body: string }> {
  const escapedBody = JSON.stringify(payloadObj).replace(/\\/g, "\\\\").replace(/"/g, '\\"');
  const cfg = [
    `url = "${url}"`,
    `request = "POST"`,
    `header = "Content-Type: application/json"`,
    `data-raw = "${escapedBody}"`,
  ].join("\n");

  return new Promise((resolve, reject) => {
    const child = execFile(
      "curl",
      [
        "-sS",
        "--proto",
        "=https",
        "--tlsv1.2",
        "--max-time",
        "12",
        "-w",
        "\n__HTTP_STATUS__:%{http_code}\n",
        "-K",
        "-",
      ],
      { maxBuffer: 1024 * 1024 },
      (error, stdout) => {
        if (error) {
          reject(
            new Error(`Unable to verify sign-in session: ${error.message.split("\n")[0]}`)
          );
          return;
        }
        const marker = "\n__HTTP_STATUS__:";
        const idx = stdout.lastIndexOf(marker);
        const status = idx === -1 ? 0 : Number(stdout.slice(idx + marker.length).trim());
        const body = idx === -1 ? stdout : stdout.slice(0, idx);
        resolve({ status, body });
      }
    );

    child.stdin?.write(cfg);
    child.stdin?.end();
  });
}

async function verifyFirebaseIdToken(idToken: string): Promise<string> {
  if (!/^[A-Za-z0-9_-]+\.[A-Za-z0-9_-]+\.[A-Za-z0-9_-]+$/.test(idToken)) {
    throw new AuthVerificationError("Invalid sign-in token. Refresh and sign in again.");
  }

  const apiKey =
    process.env.NEXT_PUBLIC_FIREBASE_API_KEY || process.env.FIREBASE_API_KEY;
  if (!apiKey) {
    throw new Error("Server authentication configuration is incomplete.");
  }

  const url = `https://identitytoolkit.googleapis.com/v1/accounts:lookup?key=${encodeURIComponent(apiKey)}`;
  const useProxyCurl = Boolean(process.env.HTTPS_PROXY || process.env.https_proxy);

  let status = 0;
  let body = "";

  if (useProxyCurl) {
    const out = await curlJsonPost(url, { idToken });
    status = out.status;
    body = out.body;
  } else {
    const res = await fetch(url, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ idToken }),
      cache: "no-store",
    });
    status = res.status;
    body = await res.text();
  }

  if (status !== 200) {
    throw new AuthVerificationError("Session expired or invalid. Sign in again to sync.");
  }

  const data = JSON.parse(body) as { users?: Array<{ localId?: string }> };
  const uid = data.users?.[0]?.localId;
  if (!uid) {
    throw new AuthVerificationError("Unable to verify signed-in user.");
  }
  return uid;
}

export async function OPTIONS(request: Request) {
  return new NextResponse(null, {
    status: 204,
    headers: corsHeaders(request),
  });
}

export async function POST(request: Request) {
  const headers = corsHeaders(request);

  try {
    const authHeader = request.headers.get("authorization") ?? "";
    const token = authHeader.startsWith("Bearer ") ? authHeader.slice(7).trim() : "";
    if (!token) {
      return NextResponse.json(
        { error: "Sign in first before syncing your college portal." },
        { status: 401, headers }
      );
    }

    await verifyFirebaseIdToken(token);

    const body = (await request.json()) as Partial<PortalSyncRequestPayload>;
    if (!body.collegeHost || !body.rollNo || !body.studentName) {
      return NextResponse.json(
        { error: "College, Roll No., and Student Name are required." },
        { status: 400, headers }
      );
    }

    const snapshot = await syncStudentPortal({
      collegeHost: String(body.collegeHost),
      rollNo: String(body.rollNo),
      studentName: String(body.studentName),
      password: body.password ? String(body.password) : undefined,
      dobDay: body.dobDay ? String(body.dobDay) : undefined,
      dobMonth: body.dobMonth ? String(body.dobMonth) : undefined,
      dobYear: body.dobYear ? String(body.dobYear) : undefined,
      timetablePath: body.timetablePath ? String(body.timetablePath) : undefined,
      attendancePath: body.attendancePath ? String(body.attendancePath) : undefined,
    });

    return NextResponse.json(snapshot, { status: 200, headers });
  } catch (err) {
    const status =
      err instanceof AuthVerificationError
        ? 401
        : err instanceof PortalUpstreamError
          ? err.statusCode
          : 400;
    const message =
      err instanceof Error ? err.message : "Failed to fetch timetable and attendance.";
    return NextResponse.json({ error: message }, { status, headers });
  }
}
