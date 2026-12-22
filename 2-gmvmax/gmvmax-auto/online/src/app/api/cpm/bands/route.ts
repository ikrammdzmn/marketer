import { NextResponse } from "next/server";
import { requireAllowlistedUser } from "@/lib/authz";
import {
  getCpmBandHistory,
  isCpmLevel,
  previewCpmBands,
  saveCpmBands,
} from "@/lib/cpm";

// CPM band history + calibration.
// GET  /api/cpm/bands?level=campaign|adgroup|ad  -> history (newest first)
// POST /api/cpm/bands {level, start, end, confirm:false} -> quartile preview
// POST /api/cpm/bands {level, start, end, confirm:true}  -> save (deactivates older)

export async function GET(request: Request) {
  const access = await requireAllowlistedUser();
  if (!access.ok) return access.response;
  const { searchParams } = new URL(request.url);
  const level = searchParams.get("level") ?? "campaign";
  if (!isCpmLevel(level)) return NextResponse.json({ error: "bad level" }, { status: 400 });
  try {
    return NextResponse.json({ level, history: await getCpmBandHistory(level) });
  } catch (e) {
    if ((e as { code?: string }).code === "42P01") {
      return NextResponse.json({ needsMigration: true, error: "run migrations/048_ttam_cpm.sql" }, { status: 503 });
    }
    return NextResponse.json({ error: e instanceof Error ? e.message : "history failed" }, { status: 500 });
  }
}

export async function POST(request: Request) {
  const access = await requireAllowlistedUser();
  if (!access.ok) return access.response;
  try {
    const body = await request.json();
    if (!isCpmLevel(body.level)) return NextResponse.json({ error: "bad level" }, { status: 400 });
    const start = String(body.start ?? "");
    const end = String(body.end ?? "");
    if (body.confirm === true) {
      return NextResponse.json(await saveCpmBands(body.level, start, end));
    }
    return NextResponse.json(await previewCpmBands(body.level, start, end));
  } catch (e) {
    if ((e as { code?: string }).code === "42P01") {
      return NextResponse.json({ error: "CPM tables missing - run migrations/048_ttam_cpm.sql" }, { status: 503 });
    }
    return NextResponse.json({ error: e instanceof Error ? e.message : "bands failed" }, { status: 400 });
  }
}
