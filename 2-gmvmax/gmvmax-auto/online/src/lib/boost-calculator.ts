import { query } from "./db";
import { getAdsCredentials } from "./ads-credentials";
import { SHOPS } from "./shops";
import { closedRange, daysBetween } from "./cpm";

const isDateStr = (v: unknown): v is string => typeof v === "string" && /^\d{4}-\d{2}-\d{2}$/.test(v);

// Creative boost calculator (server-only).
// Ports the owner's "cb calculator" sheet 1:1: given the last 3 days of a
// Product GMV Max campaign and a per-creative boost budget, how many more
// creatives can be boosted while the worst-case day stays above the ROI floor.
// Golden test (sheet values): 3-day rev 2991.11/3830.05/3078.37,
// base 486.91/524.65/384.23, boost 506.74/534.86/384.23, target 6, RM10/creative,
// 1 active, RM10 budget -> safe 2, total 3, budget 30, worst spend 495.28,
// net cash 2495.83, floor 6.04, target sales 3438.70, needed 138.86, hard floor 2971.66.

const BASE_URL = "https://business-api.tiktok.com";
const API_VERSION = "v1.3";

export type CbDay = { date: string; revenue: number; baseCost: number; boostCost: number | null };
export type CbParams = {
  targetRoi: number;
  budgetPerCreative: number;
  currentActive: number;
  currentBoostBudget: number;
};
export type CbOutputs = {
  avgRevenue: number; avgBaseCost: number; avgBoostCost: number;
  roiBase: number; roiBoost: number; lowestSales: number;
  safeCreatives: number; newTotalActive: number; recommendedBudget: number;
  worstCaseSales: number; worstCaseSpend: number; worstCaseNetCash: number;
  floorRoi: number; targetDailySales: number; targetSalesNeeded: number;
  hardFloor: number; guidance: string[];
};

const r2 = (n: number) => Math.round(n * 100) / 100;
const mean = (xs: number[]) => xs.reduce((a, b) => a + b, 0) / xs.length;

export function computeBoost(days: CbDay[], p: CbParams): CbOutputs {
  const valid = days.filter(
    (d) => Number.isFinite(d.revenue) && Number.isFinite(d.baseCost) && d.revenue >= 0 && d.baseCost >= 0
  );
  if (!valid.length) throw new Error("need at least one day with revenue and base cost");
  const targetRoi = Number(p.targetRoi);
  const per = Number(p.budgetPerCreative);
  const active = Math.max(0, Math.floor(Number(p.currentActive) || 0));
  const curBoost = Math.max(0, Number(p.currentBoostBudget) || 0);
  if (!(targetRoi > 0)) throw new Error("targetRoi must be > 0");
  if (!(per > 0)) throw new Error("budgetPerCreative must be > 0");

  const avgRevenue = mean(valid.map((d) => d.revenue));
  const avgBaseCost = mean(valid.map((d) => d.baseCost));
  const avgBoostCost = mean(valid.map((d) => (Number.isFinite(d.boostCost as number) ? (d.boostCost as number) : d.baseCost)));
  const roiBase = avgBaseCost > 0 ? avgRevenue / avgBaseCost : 0;
  const roiBoost = avgBoostCost > 0 ? avgRevenue / avgBoostCost : 0;
  const lowestSales = Math.min(...valid.map((d) => d.revenue));

  // Same stress test as the sheet: worst day sales / target - base cost - boost already running.
  const safeCreatives = Math.max(0, Math.floor((lowestSales / targetRoi - avgBaseCost - curBoost) / per));
  const newTotalActive = active + safeCreatives;
  const recommendedBudget = newTotalActive * per;

  const worstCaseSales = lowestSales;
  const worstCaseSpend = avgBoostCost + Math.max(recommendedBudget - curBoost, 0);
  const worstCaseNetCash = worstCaseSales - worstCaseSpend;
  const floorRoi = worstCaseSpend > 0 ? worstCaseSales / worstCaseSpend : 0;
  const targetDailySales = worstCaseSpend * roiBoost;
  const targetSalesNeeded = targetDailySales - avgRevenue;
  const hardFloor = worstCaseSpend * targetRoi;

  const guidance: string[] = [];
  if (safeCreatives > 0) guidance.push(`✅ Safe to boost +${safeCreatives} creative(s) (New total: ${newTotalActive} active).`);
  else guidance.push(`⛔ No room to add boost — worst-case ROI would drop below ${targetRoi.toFixed(2)}. Hold or cut first.`);
  guidance.push(`Update TikTok Boosting Budget: Set to RM ${r2(recommendedBudget).toFixed(2)} (was RM ${r2(curBoost).toFixed(2)}).`);
  guidance.push(`Stagger release: Launch max 3-4 today.`);
  guidance.push(`Total Dashboard Sales Goal: RM ${r2(targetDailySales).toFixed(2)} (Hard Floor: RM ${r2(hardFloor).toFixed(2)}).`);
  guidance.push(`🗑️ Kill Rule: Pause any boosted ad with 0 sales in 48h to free up budget.`);

  return {
    avgRevenue: r2(avgRevenue), avgBaseCost: r2(avgBaseCost), avgBoostCost: r2(avgBoostCost),
    roiBase: r2(roiBase), roiBoost: r2(roiBoost), lowestSales: r2(lowestSales),
    safeCreatives, newTotalActive, recommendedBudget: r2(recommendedBudget),
    worstCaseSales: r2(worstCaseSales), worstCaseSpend: r2(worstCaseSpend), worstCaseNetCash: r2(worstCaseNetCash),
    floorRoi: r2(floorRoi), targetDailySales: r2(targetDailySales), targetSalesNeeded: r2(targetSalesNeeded),
    hardFloor: r2(hardFloor), guidance,
  };
}

// ---- TikTok reads (read-only) ----
type CbCampaign = { campaign_id: string; campaign_name: string; operation_status: string | null };

async function adsToken(): Promise<string> {
  const advertiserId = SHOPS["1"]?.advertiserId ?? "";
  const cred = await getAdsCredentials(advertiserId);
  if (!cred) throw new Error(`no ads credentials for advertiser ${advertiserId}`);
  return cred.access_token;
}

export async function listProductCampaigns(): Promise<CbCampaign[]> {
  const advertiserId = SHOPS["1"]?.advertiserId ?? "";
  const token = await adsToken();
  const out: CbCampaign[] = [];
  let page = 1;
  while (true) {
    const params = new URLSearchParams({
      advertiser_id: advertiserId,
      filtering: JSON.stringify({ gmv_max_promotion_types: ["PRODUCT_GMV_MAX"] }),
      page: String(page),
      page_size: "100",
    });
    const res = await fetch(`${BASE_URL}/open_api/${API_VERSION}/gmv_max/campaign/get/?${params.toString()}`, {
      headers: { "Access-Token": token, "Content-Type": "application/json" },
    });
    const body = await res.json();
    if (body.code !== 0) throw new Error(`gmv_max/campaign/get code=${body.code}: ${body.message ?? ""}`);
    for (const c of body.data?.list ?? []) {
      out.push({
        campaign_id: String(c.campaign_id),
        campaign_name: String(c.campaign_name ?? c.campaign_id),
        operation_status: c.operation_status ? String(c.operation_status) : null,
      });
    }
    const total = body.data?.page_info?.total_page ?? 1;
    if (page >= total) break;
    page++;
  }
  return out;
}

type BoostSession = { session_id: string; item_id: string | null; bid_type: string; budget: number; spu_id: string | null };

export async function getBoostSessions(campaignId: string): Promise<{
  sessions: BoostSession[]; count: number; budget: number; error?: string;
}> {
  const advertiserId = SHOPS["1"]?.advertiserId ?? "";
  try {
    const token = await adsToken();
    const sessions: BoostSession[] = [];
    let page = 1;
    while (true) {
      const params = new URLSearchParams({
        advertiser_id: advertiserId,
        campaign_id: campaignId,
        page: String(page),
        page_size: "100",
      });
      const res = await fetch(`${BASE_URL}/open_api/${API_VERSION}/campaign/gmv_max/session/list/?${params.toString()}`, {
        headers: { "Access-Token": token, "Content-Type": "application/json" },
      });
      const body = await res.json();
      if (body.code !== 0) throw new Error(`session/list code=${body.code}: ${body.message ?? ""}`);
      for (const s of body.data?.session_list ?? []) {
        sessions.push({
          session_id: String(s.session_id),
          item_id: s.item_id ? String(s.item_id) : null,
          bid_type: String(s.bid_type ?? ""),
          budget: parseFloat(s.budget ?? 0) || 0,
          spu_id: s.product_list?.[0]?.spu_id ? String(s.product_list[0].spu_id) : null,
        });
      }
      const total = body.data?.page_info?.total_page ?? 1;
      if (page >= total) break;
      page++;
    }
    // Creative boost = CREATIVE_* sessions (the list grain has no item_id;
    // item_id only comes from session/get detail). Product max-delivery
    // sessions are not counted as boosted creatives.
    const creative = sessions.filter((s) => s.bid_type.includes("CREATIVE") || s.item_id);
    // Map session -> creative (item_id) via one detail call per 20 sessions.
    const byId = new Map(creative.map((s) => [s.session_id, s]));
    const ids = creative.map((s) => s.session_id);
    for (let i = 0; i < ids.length; i += 20) {
      const batch = ids.slice(i, i + 20);
      const p = new URLSearchParams({ advertiser_id: advertiserId, session_ids: JSON.stringify(batch) });
      const res2 = await fetch(`${BASE_URL}/open_api/${API_VERSION}/campaign/gmv_max/session/get/?${p.toString()}`, {
        headers: { "Access-Token": token, "Content-Type": "application/json" },
      });
      const b2 = await res2.json();
      if (b2.code !== 0) throw new Error(`session/get code=${b2.code}: ${b2.message ?? ""}`);
      for (const d of b2.data?.session_list ?? []) {
        const s = byId.get(String(d.session_id));
        if (s && d.item_id) s.item_id = String(d.item_id);
      }
    }
    return { sessions: creative, count: creative.length, budget: r2(creative.reduce((a, s) => a + s.budget, 0)) };
  } catch (e) {
    return { sessions: [], count: 0, budget: 0, error: e instanceof Error ? e.message : "session pull failed" };
  }
}

async function get3DayRows(campaignId: string): Promise<CbDay[]> {
  const advertiserId = SHOPS["1"]?.advertiserId ?? "";
  const shopId = SHOPS["1"]?.shopId ?? "";
  const token = await adsToken();
  const { start, end } = closedRange(3);
  const byDate = new Map<string, { spend: number; revenue: number }>();
  let page = 1;
  while (true) {
    // GMV Max metrics live on the GMV Max report endpoint; /report/integrated/get/
    // rejects e-commerce metrics like gross_revenue with 40002 (B163).
    const params = new URLSearchParams({
      advertiser_id: advertiserId,
      store_ids: JSON.stringify([shopId]),
      gmv_max_promotion_type: "PRODUCT_GMV_MAX",
      dimensions: JSON.stringify(["stat_time_day", "campaign_id"]),
      metrics: JSON.stringify(["cost", "gross_revenue"]),
      start_date: start,
      end_date: end,
      page: String(page),
      page_size: "1000",
    });
    const res = await fetch(`${BASE_URL}/open_api/${API_VERSION}/gmv_max/report/get/?${params.toString()}`, {
      headers: { "Access-Token": token, "Content-Type": "application/json" },
    });
    const body = await res.json();
    if (body.code !== 0) throw new Error(`gmv_max/report/get code=${body.code}: ${body.message ?? ""}`);
    for (const item of body.data?.list ?? []) {
      if (String(item.dimensions?.campaign_id ?? "") !== campaignId) continue;
      const d = String(item.dimensions?.stat_time_day ?? "").slice(0, 10);
      if (!d) continue;
      const cur = byDate.get(d) ?? { spend: 0, revenue: 0 };
      cur.spend += parseFloat(item.metrics?.cost ?? 0) || 0;
      cur.revenue += parseFloat(item.metrics?.gross_revenue ?? 0) || 0;
      byDate.set(d, cur);
    }
    const total = body.data?.page_info?.total_page ?? 1;
    if (page >= total) break;
    page++;
    await new Promise((r) => setTimeout(r, 500));
  }
  const out: CbDay[] = [];
  for (let i = 0; i < 3; i++) {
    const date = new Date(Date.parse(end + "T00:00:00Z") - (2 - i) * 86400000).toISOString().slice(0, 10);
    const row = byDate.get(date) ?? { spend: 0, revenue: 0 };
    out.push({ date, revenue: r2(row.revenue), baseCost: r2(row.spend), boostCost: null });
  }
  return out;
}

// Staged creative pull for the Boost Advisor: one request scans a bounded
// number of pages (Hobby 60s cap) and returns per-item aggregates so the
// client can merge batch by batch.
export async function pullCreativePages(
  campaignId: string, start: string, end: string, startPage: number, maxPages: number
) {
  if (!isDateStr(start) || !isDateStr(end) || start > end) throw new Error("bad range");
  if (daysBetween(start, end) > 30) throw new Error("max 30 days per pull");
  const advertiserId = SHOPS["1"]?.advertiserId ?? "";
  const shopId = SHOPS["1"]?.shopId ?? "";
  const token = await adsToken();
  // Creative grain requires BOTH campaign and item-group filters (40002).
  const infoParams = new URLSearchParams({ advertiser_id: advertiserId, campaign_id: campaignId });
  const infoRes = await fetch(`${BASE_URL}/open_api/${API_VERSION}/campaign/gmv_max/info/?${infoParams.toString()}`, {
    headers: { "Access-Token": token, "Content-Type": "application/json" },
  });
  const infoBody = await infoRes.json();
  if (infoBody.code !== 0) throw new Error(`gmv_max/info code=${infoBody.code}: ${infoBody.message ?? ""}`);
  const spus = (infoBody.data?.item_group_ids ?? []).map(String).filter(Boolean);
  if (!spus.length) throw new Error("campaign has no item group ids");
  const items = new Map<string, { item_id: string; name: string | null; acct: string | null; spend: number; orders: number; revenue: number; imp: number; clicks: number; v6: number }>();
  let page = Math.max(1, Math.floor(startPage) || 1);
  const cap = Math.min(Math.max(Math.floor(maxPages) || 10, 1), 10);
  let fetched = 0;
  let totalPage = 1;
  while (fetched < cap) {
    const params = new URLSearchParams({
      advertiser_id: advertiserId,
      store_ids: JSON.stringify([shopId]),
      gmv_max_promotion_type: "PRODUCT_GMV_MAX",
      dimensions: JSON.stringify(["item_id"]),
      metrics: JSON.stringify(["cost", "orders", "gross_revenue", "title", "tt_account_name", "product_impressions", "product_clicks", "ad_video_view_rate_6s"]),
      filtering: JSON.stringify({ campaign_ids: [campaignId], item_group_ids: spus }),
      start_date: start,
      end_date: end,
      page: String(page),
      page_size: "1000",
    });
    const res = await fetch(`${BASE_URL}/open_api/${API_VERSION}/gmv_max/report/get/?${params.toString()}`, {
      headers: { "Access-Token": token, "Content-Type": "application/json" },
    });
    const body = await res.json();
    if (body.code !== 0) throw new Error(`gmv_max/report/get code=${body.code}: ${body.message ?? ""}`);
    for (const x of body.data?.list ?? []) {
      const id = String(x.dimensions?.item_id ?? "");
      if (!id || id === "-1") continue; // product-card bucket excluded (repo rule)
      const m = x.metrics ?? {};
      const cur = items.get(id) ?? { item_id: id, name: m.title ? String(m.title).slice(0, 120) : null, acct: m.tt_account_name ? String(m.tt_account_name) : null, spend: 0, orders: 0, revenue: 0, imp: 0, clicks: 0, v6: 0 };
      cur.spend += parseFloat(m.cost ?? 0) || 0;
      cur.orders += parseInt(m.orders ?? 0, 10) || 0;
      cur.revenue += parseFloat(m.gross_revenue ?? 0) || 0;
      cur.imp += parseInt(m.product_impressions ?? 0, 10) || 0;
      cur.clicks += parseInt(m.product_clicks ?? 0, 10) || 0;
      cur.v6 = parseFloat(m.ad_video_view_rate_6s ?? 0) || cur.v6; // one row per item: rate is already range-aggregated
      if (!cur.name && m.title) cur.name = String(m.title).slice(0, 120);
      if (!cur.acct && m.tt_account_name) cur.acct = String(m.tt_account_name);
      items.set(id, cur);
    }
    totalPage = body.data?.page_info?.total_page ?? 1;
    fetched++;
    if (page >= totalPage) { page = 0; break; }
    page++;
    await new Promise((r) => setTimeout(r, 300));
  }
  const list = [...items.values()]
    .filter((x) => x.spend > 0) // candidate floor: real spend only
    .sort((a, b) => b.spend - a.spend)
    .slice(0, 500)
    .map((x) => ({ ...x, spend: r2(x.spend), revenue: r2(x.revenue) }));
  return { items: list, next_page: page || null, total_page: totalPage, pages_fetched: fetched, done: !page };
}

export async function getCbHistory(campaignId: string) {  try {
    const r = await query(
      `SELECT id, campaign_id, campaign_name, inputs, params, outputs, boost_snapshot, created_by, created_at::text AS created_at
         FROM ttam.cb_runs WHERE campaign_id = $1 ORDER BY created_at DESC LIMIT 20`,
      [campaignId]
    );
    return r.rows;
  } catch (e) {
    if ((e as { code?: string }).code === "42P01") return [];
    throw e;
  }
}

export async function getCbAutoFill(campaignId: string) {
  const campaigns = await listProductCampaigns();
  const campaign = campaigns.find((c) => c.campaign_id === campaignId) ?? null;
  const [daysRaw, boost] = await Promise.all([get3DayRows(campaignId), getBoostSessions(campaignId)]);
  // The report exposes total cost only (boost included). The GMV Max
  // dashboard splits "Base budget" vs "Creative boost budget", but no API
  // field returns that split, so base = total - current boost budget is an
  // ESTIMATE (the field stays editable and is labelled so in the UI).
  const days: CbDay[] = daysRaw.map((d) => {
    const totalCost = d.baseCost;
    const baseOnly = Math.max(0, totalCost - boost.budget);
    return { ...d, baseCost: r2(baseOnly), boostCost: r2(totalCost) };
  });
  const params: CbParams = {
    targetRoi: 6,
    budgetPerCreative: 10,
    currentActive: boost.count,
    currentBoostBudget: boost.budget,
  };
  const history = await getCbHistory(campaignId);
  return { campaigns, campaign, days, params, boost, history };
}

export async function saveCbRun(input: {
  campaignId: string; campaignName?: string | null; days: CbDay[]; params: CbParams;
  outputs: CbOutputs; boostSnapshot?: unknown; createdBy?: string | null;
}) {
  const r = await query(
    `INSERT INTO ttam.cb_runs (campaign_id, campaign_name, inputs, params, outputs, boost_snapshot, created_by)
     VALUES ($1,$2,$3::jsonb,$4::jsonb,$5::jsonb,$6::jsonb,$7)
     RETURNING id, created_at::text AS created_at`,
    [
      input.campaignId, input.campaignName ?? null,
      JSON.stringify(input.days), JSON.stringify(input.params), JSON.stringify(input.outputs),
      input.boostSnapshot != null ? JSON.stringify(input.boostSnapshot) : null,
      input.createdBy ?? null,
    ]
  );
  return r.rows[0];
}
