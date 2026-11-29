import { NextResponse } from "next/server";
import { query } from "@/lib/db";
import { requireModule } from "@/lib/authz";
import { ACCOUNT_ADGROUP_BOOSTER_CAMPAIGN, ACCOUNT_ADGROUP_CAMPAIGNS } from "@/lib/account-adgroups";

export const dynamic = "force-dynamic";

// GET /api/account-adgroups — ENABLE ad groups of the tracked campaigns (040/041/042 tables).
// Each row carries kind: "booster" for the booster campaign, "base" otherwise.
// Migrations not run yet → 503 naming them (same fail-open shape as creative-accounts).
export async function GET() {
  const access = await requireModule("accounts");
  if (!access.ok) return access.response;
  try {
    const r = await query(
      `SELECT adgroup_id, campaign_id, campaign_name, identity_id, adgroup_name, status, budget, budget_mode,
              dayparting_raw, dayparting_label, schedule_start_utc, schedule_end_utc, synced_at,
              CASE WHEN campaign_id = $2 THEN 'booster' ELSE 'base' END AS kind
         FROM creative.account_adgroups
        WHERE campaign_id = ANY($1::text[])
        ORDER BY campaign_name, adgroup_name`,
      [ACCOUNT_ADGROUP_CAMPAIGNS, ACCOUNT_ADGROUP_BOOSTER_CAMPAIGN]
    );
    const syncedAt = r.rows.reduce((m: string | null, x: any) => (!m || String(x.synced_at) > m ? String(x.synced_at) : m), null);
    return NextResponse.json({ campaignIds: ACCOUNT_ADGROUP_CAMPAIGNS, syncedAt, adgroups: r.rows });
  } catch {
    return NextResponse.json({ error: "040/041/042 account_adgroups migrations not run yet" }, { status: 503 });
  }
}
