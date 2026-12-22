import { NextResponse } from "next/server";
import { requireAllowlistedUser } from "@/lib/authz";
import {
  computeBoost,
  getCbAutoFill,
  listProductCampaigns,
  pullCreativePages,
  saveCbRun,
  type CbDay,
  type CbParams,
} from "@/lib/boost-calculator";

// Creative boost calculator (available to every allowlisted user per owner).
// GET  /api/boost-calculator                    -> campaign picker list
// GET  /api/boost-calculator?campaign_id=ID     -> 3-day auto-fill + live boost sessions + history
// POST /api/boost-calculator {campaign_id, days, params, save?} -> outputs (+ history row when save)

export async function GET(request: Request) {
  const access = await requireAllowlistedUser();
  if (!access.ok) return access.response;
  const { searchParams } = new URL(request.url);
  const campaignId = searchParams.get("campaign_id") ?? "";
  try {
    if (!campaignId) return NextResponse.json({ campaigns: await listProductCampaigns() });
    return NextResponse.json(await getCbAutoFill(campaignId));
  } catch (e) {
    return NextResponse.json(
      { error: e instanceof Error ? e.message : "boost calculator load failed" },
      { status: 500 }
    );
  }
}

export async function POST(request: Request) {
  const access = await requireAllowlistedUser();
  if (!access.ok) return access.response;
  try {
    const body = await request.json();
    const campaignId = String(body.campaign_id ?? "");
    if (!campaignId) return NextResponse.json({ error: "need campaign_id" }, { status: 400 });
    // Boost Advisor: staged creative scan (bounded pages per request).
    if (body.action === "candidates") {
      const out = await pullCreativePages(
        campaignId,
        String(body.start ?? ""),
        String(body.end ?? ""),
        Number(body.start_page ?? 1),
        Number(body.max_pages ?? 10)
      );
      return NextResponse.json(out);
    }
    const days: CbDay[] = Array.isArray(body.days) ? body.days : [];
    const params: CbParams = {
      targetRoi: Number(body.params?.targetRoi),
      budgetPerCreative: Number(body.params?.budgetPerCreative),
      currentActive: Number(body.params?.currentActive),
      currentBoostBudget: Number(body.params?.currentBoostBudget),
    };
    const outputs = computeBoost(days, params);
    let saved = null;
    if (body.save === true) {
      saved = await saveCbRun({
        campaignId,
        campaignName: body.campaign_name ?? null,
        days,
        params,
        outputs,
        boostSnapshot: body.boost_snapshot ?? null,
        createdBy: access.email,
      });
    }
    return NextResponse.json({ outputs, saved });
  } catch (e) {
    if ((e as { code?: string }).code === "42P01") {
      return NextResponse.json(
        { error: "history table missing - run migrations/049_ttam_cb_runs.sql" },
        { status: 503 }
      );
    }
    return NextResponse.json(
      { error: e instanceof Error ? e.message : "calculate failed" },
      { status: 400 }
    );
  }
}
