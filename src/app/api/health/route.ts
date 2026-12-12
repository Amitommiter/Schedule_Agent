import { NextResponse } from "next/server";
import { VERIFIED_DU_PORTALS, normalizePortalHost } from "@/lib/portal/colleges";
import { probePortalHost } from "@/lib/portal/serverClient";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function GET(request: Request) {
  const { searchParams } = new URL(request.url);
  const probeParam = searchParams.get("probe")?.trim();

  if (!probeParam) {
    return NextResponse.json({ ok: true, service: "schedule-agent" }, { status: 200 });
  }

  const target =
    probeParam === "1" ? VERIFIED_DU_PORTALS[0].host : normalizePortalHost(probeParam);

  if (!target || !VERIFIED_DU_PORTALS.some((portal) => portal.host === target)) {
    return NextResponse.json(
      { ok: false, error: "Probe host must be a verified DU college portal." },
      { status: 400 }
    );
  }

  try {
    const result = await probePortalHost(target);
    return NextResponse.json({ ok: true, host: target, ...result }, { status: 200 });
  } catch (err) {
    const message = err instanceof Error ? err.message : "Probe failed.";
    return NextResponse.json({ ok: false, host: target, error: message }, { status: 504 });
  }
}
