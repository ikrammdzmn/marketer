import { NextResponse } from "next/server";
import { requireAllowlistedUser } from "@/lib/authz";
import { getCpmMeasure, isCpmLevel, syncCpmSlice } from "@/lib/cpm";

// CPM module (available to every allowlisted user per owner).
// GET  /api/cpm?level=campaign|adgroup|ad&days=7
// POST /api/cpm {action:"sync", level, start, end}   (<=30d slice, complete days)

export async function GET(request: Request) {
  const access = await requireAllowlistedUser();
  if (!access.ok) return access.response;
  const { searchParams } = new URL(request.url);
  const level = searchParams.get("level") ?? "campaign";
  if (!isCpmLevel(level)) return NextResponse.json({ error: "bad level" }, { status: 400 });
  const days = Number(searchParams.get("days") ?? 7) || 7;
  try {
    return NextResponse.json(await getCpmMeasure(level, days));
  } catch (e) {
    return NextResponse.json(
      { error: e instanceof Error ? e.message : "measure failed" },
      { status: 500 }
    );
  }
}

export async function POST(request: Request) {
  const access = await requireAllowlistedUser();
  if (!access.ok) return access.response;
  try {
    const body = await request.json();
    if (body.action !== "sync") return NextResponse.json({ error: "unknown action" }, { status: 400 });
    if (!isCpmLevel(body.level)) return NextResponse.json({ error: "bad level" }, { status: 400 });
    const out = await syncCpmSlice(body.level, String(body.start ?? ""), String(body.end ?? ""));
    return NextResponse.json(out);
  } catch (e) {
    if ((e as { code?: string }).code === "42P01") {
      return NextResponse.json(
        { error: "CPM tables missing - run migrations/048_ttam_cpm.sql" },
        { status: 503 }
      );
    }
    return NextResponse.json(
      { error: e instanceof Error ? e.message : "sync failed" },
      { status: 400 }
    );
  }
}
