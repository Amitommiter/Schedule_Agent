import { execFile } from "node:child_process";
import { NextResponse } from "next/server";
import { promisify } from "node:util";
import { syncStudentPortal } from "@/lib/portal/serverClient";
import type { PortalSyncRequestPayload } from "@/lib/portal/types";

const execFileAsync = promisify(execFile);

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

class AuthVerificationError extends Error {}

function curlJsonPost(url: string, payloadObj: Record<string, string>): Promise<{ status: number; body: string }> {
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
          reject(new Error(`Unable to verify sign-in session: ${error.message.split("\n")[0]}`));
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

  const apiKey = process.env.NEXT_PUBLIC_FIREBASE_API_KEY;
  if (!apiKey) {
    throw new Error("Server authentication configuration is incomplete.");
  }

  const url = `https://identitytoolkit.googleapis.com/v1/accounts:lookup?key=${encodeURIComponent(apiKey)}`;
  const { status, body } = await curlJsonPost(url, { idToken });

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

export async function POST(request: Request) {
  try {
    const authHeader = request.headers.get("authorization") ?? "";
    const token = authHeader.startsWith("Bearer ") ? authHeader.slice(7).trim() : "";
    if (!token) {
      return NextResponse.json(
        { error: "Sign in first before syncing your college portal." },
        { status: 401 }
      );
    }

    await verifyFirebaseIdToken(token);

    const body = (await request.json()) as Partial<PortalSyncRequestPayload>;
    if (!body.collegeHost || !body.rollNo || !body.studentName) {
      return NextResponse.json(
        { error: "College, Roll No., and Student Name are required." },
        { status: 400 }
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

    return NextResponse.json(snapshot, { status: 200 });
  } catch (err) {
    const status = err instanceof AuthVerificationError ? 401 : 400;
    const message =
      err instanceof Error ? err.message : "Failed to fetch timetable and attendance.";
    return NextResponse.json({ error: message }, { status });
  }
}

export { execFileAsync };
