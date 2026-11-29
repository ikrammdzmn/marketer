import { NextResponse } from "next/server";
import { syncAccountAdgroups } from "@/lib/account-adgroups";
import { requireModule } from "@/lib/authz";

export const dynamic = "force-dynamic";

// POST /api/account-adgroups/sync — manual "Sync ad groups" (accounts page).
// Allowlisted session + same-origin, same pattern as /api/campaigns/sync POST.
export async function POST(request: Request) {
  const access = await requireModule("accounts");
  if (!access.ok) return access.response;

  const origin = request.headers.get("origin");
  if (origin && origin !== new URL(request.url).origin) {
    return NextResponse.json({ error: "same-origin request required" }, { status: 403 });
  }
  try {
    const result = await syncAccountAdgroups();
    return NextResponse.json({ ok: true, ...result });
  } catch (e) {
    const message = e instanceof Error ? e.message : "sync failed";
    console.error("[account-adgroups/sync]", message);
    return NextResponse.json({ ok: false, error: message }, { status: 502 });
  }
}
