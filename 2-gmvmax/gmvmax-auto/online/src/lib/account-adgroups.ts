import { getAdsCredentials } from "./ads-credentials";
import { query } from "./db";
import { SHOPS } from "./shops";
import { parseBudgetAmount } from "./gmv";

// Campaigns whose ENABLE ad groups feed the /accounts drill (owner call, Nov 2026).
// Both sit on shop 1's advertiser.
export const ACCOUNT_ADGROUP_BOOSTER_CAMPAIGN = "1876729796667746"; // CI - LIVE BOOSTER
export const ACCOUNT_ADGROUP_CAMPAIGNS = [
  "1858701247728721", // CI - LIVE - BASE
  "1871558088306802", // 24/07/26 | CI | DR.SAMHAN | LIVE BOOSTER | RT
  ACCOUNT_ADGROUP_BOOSTER_CAMPAIGN,
];
const BASE_URL = "https://business-api.tiktok.com";
const API_VERSION = "v1.3";
const DAYS = ["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"];

const sleep = (ms: number) => new Promise((r) => setTimeout(r, ms));

const hhmm = (min: number) => {
  const h = Math.floor(min / 60);
  const m = min % 60;
  return `${String(h).padStart(2, "0")}:${String(m).padStart(2, "0")}`;
};

// TikTok dayparting = 336 chars: 7 days (Mon..Sun) x 48 half-hour slots.
// Returns a readable label, or "" when the raw value is missing/malformed.
export function daypartingLabel(raw: string): string {
  if (!raw || raw.length !== 336 || !/^[01]+$/.test(raw)) return "";
  if (!raw.includes("0")) return "Full time";
  if (!raw.includes("1")) return "Off";
  const dayRanges: string[] = [];
  for (let d = 0; d < 7; d++) {
    const day = raw.slice(d * 48, d * 48 + 48);
    const parts: string[] = [];
    let s = 0;
    while (s < 48) {
      if (day[s] !== "1") { s++; continue; }
      let e = s;
      while (e + 1 < 48 && day[e + 1] === "1") e++;
      parts.push(`${hhmm(s * 30)}–${hhmm((e + 1) * 30)}`);
      s = e + 1;
    }
    dayRanges.push(parts.join(", "));
  }
  // Group consecutive days with the same pattern: "Mon–Fri 09:00–17:00".
  const groups: { from: number; to: number; text: string }[] = [];
  for (let d = 0; d < 7; d++) {
    const text = dayRanges[d];
    const last = groups[groups.length - 1];
    if (last && last.text === text) last.to = d;
    else groups.push({ from: d, to: d, text });
  }
  return groups
    .filter((g) => g.text !== "")
    .map((g) => {
      const label = g.from === g.to ? DAYS[g.from] : g.from === 0 && g.to === 6 ? "Daily" : `${DAYS[g.from]}–${DAYS[g.to]}`;
      return `${label} ${g.text}`;
    })
    .join("; ") || "Off";
}

async function ttGet(accessToken: string, path: string, params: Record<string, string>): Promise<any[]> {
  const out: any[] = [];
  let page = 1;
  while (true) {
    const qs = new URLSearchParams({ ...params, page: String(page), page_size: "100" });
    const res = await fetch(`${BASE_URL}/open_api/${API_VERSION}${path}?${qs.toString()}`, {
      headers: { "Access-Token": accessToken, "Content-Type": "application/json" },
    });
    const body = await res.json();
    if (body.code !== 0) throw new Error(`${path} code=${body.code}: ${body.message ?? ""}`);
    out.push(...(body.data?.list ?? []));
    const total = body.data?.page_info?.total_page ?? 1;
    if (page >= total) break;
    page++;
    await sleep(300);
  }
  return out;
}

// Nightly + manual. ENABLE only; rows for paused/deleted groups are removed.
export async function syncAccountAdgroups(): Promise<{ count: number; removed: number; campaigns: Record<string, number> }> {
  const shop = SHOPS["1"];
  const creds = await getAdsCredentials(shop.advertiserId);
  if (!creds) throw new Error(`no access token for advertiser ${shop.advertiserId}`);
  const token = creds.access_token;

  const campaignRows = await ttGet(token, "/campaign/get/", {
    advertiser_id: shop.advertiserId,
    filtering: JSON.stringify({ campaign_ids: ACCOUNT_ADGROUP_CAMPAIGNS }),
  });
  const nameOf = new Map<string, string>(
    campaignRows.map((c: any) => [String(c.campaign_id ?? ""), String(c.campaign_name ?? "")])
  );

  let count = 0, removed = 0;
  const perCampaign: Record<string, number> = {};
  for (const campaignId of ACCOUNT_ADGROUP_CAMPAIGNS) {
    const list = (await ttGet(token, "/adgroup/get/", {
      advertiser_id: shop.advertiserId,
      filtering: JSON.stringify({ campaign_ids: [campaignId] }),
    })).filter((g) => String(g.operation_status ?? "").toUpperCase() === "ENABLE");

    const ids: string[] = [];
    for (const g of list) {
      const id = String(g.adgroup_id ?? "");
      if (!id) continue;
      const raw = String(g.dayparting ?? "");
      const budgetMode = g.budget_mode ? String(g.budget_mode).toUpperCase() : "";
      await query(
        `INSERT INTO creative.account_adgroups
           (adgroup_id, campaign_id, campaign_name, identity_id, adgroup_name, status, budget, budget_mode,
            dayparting_raw, dayparting_label, schedule_start_utc, schedule_end_utc, synced_at)
         VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11,$12,NOW())
         ON CONFLICT (adgroup_id) DO UPDATE SET
           campaign_id = EXCLUDED.campaign_id, campaign_name = EXCLUDED.campaign_name,
           identity_id = EXCLUDED.identity_id,
           adgroup_name = EXCLUDED.adgroup_name, status = EXCLUDED.status,
           budget = EXCLUDED.budget, budget_mode = EXCLUDED.budget_mode,
           dayparting_raw = EXCLUDED.dayparting_raw, dayparting_label = EXCLUDED.dayparting_label,
           schedule_start_utc = EXCLUDED.schedule_start_utc, schedule_end_utc = EXCLUDED.schedule_end_utc,
           synced_at = NOW()`,
        [
          id, campaignId, nameOf.get(campaignId) ?? "", String(g.identity_id ?? ""), String(g.adgroup_name ?? ""),
          String(g.operation_status ?? ""), parseBudgetAmount(g.budget), budgetMode,
          raw, daypartingLabel(raw),
          String(g.schedule_start_time ?? ""), String(g.schedule_end_time ?? ""),
        ]
      );
      ids.push(id);
    }
    const del = await query(
      `DELETE FROM creative.account_adgroups WHERE campaign_id = $1 AND NOT (adgroup_id = ANY($2::text[]))`,
      [campaignId, ids]
    );
    removed += del.rowCount ?? 0;
    count += ids.length;
    perCampaign[campaignId] = ids.length;
  }
  return { count, removed, campaigns: perCampaign };
}
