import { query } from "./db";
import { getAdsCredentials } from "./ads-credentials";
import { SHOPS } from "./shops";

// Auction (Ads Manager) ad-day cache, keyed to the Post ID so the Ads tab can
// line boosts up beside organic and Product GMV Max per creative.
// Source: report/integrated/get AUCTION_AD (ad_id x stat_time_day) + ad/get
// (tiktok_item_id; ad-name URL tail as fallback). Engagement/delivery only:
// GMV/orders/ROI are rejected by TikTok at this grain.
// Written by /api/cron/auction-ad-sync (hourly pinger); reads fail open pre-050.

const BASE = "https://business-api.tiktok.com/open_api/v1.3";
const sleep = (ms: number) => new Promise((r) => setTimeout(r, ms));

// Ad-grain verified set (skills/tiktok-api §2). follows/profile_visits are
// tried first and dropped together if TikTok rejects the set.
const BASE_METRICS = ["spend", "impressions", "clicks", "video_watched_6s", "likes", "shares"];
const FULL_METRICS = [...BASE_METRICS, "follows", "profile_visits"];

async function apiGet(token: string, path: string, params: Record<string, string>) {
  const res = await fetch(`${BASE}/${path}?${new URLSearchParams(params).toString()}`, {
    headers: { "Access-Token": token, "Content-Type": "application/json" },
  });
  const body = await res.json();
  if (body.code !== 0) throw new Error(`${path} code=${body.code}: ${body.message ?? ""}`);
  return body;
}

async function pullAdDay(
  token: string, adv: string, metrics: string[], start: string, end: string
) {
  const out: any[] = [];
  let page = 1;
  let total = 1;
  while (page <= total) {
    const body = await apiGet(token, "report/integrated/get/", {
      advertiser_id: adv,
      report_type: "BASIC",
      data_level: "AUCTION_AD",
      dimensions: JSON.stringify(["stat_time_day", "ad_id"]),
      metrics: JSON.stringify(metrics),
      start_date: start,
      end_date: end,
      page: String(page),
      page_size: "1000",
    });
    out.push(...(body.data?.list ?? []));
    total = body.data?.page_info?.total_page ?? 1;
    if (page < total) await sleep(400);
    page++;
  }
  return out;
}

// Post ID from an ad name when tiktok_item_id is null: TikTok URL tail
// (/video/<id>) or the Spark/duplicate suffix ("<caption> _<19 digits>").
function postFromName(name: string): string | null {
  const url = /\/video\/(\d{15,25})/.exec(name);
  if (url) return url[1];
  const tail = /(\d{19})\s*$/.exec(name);
  return tail ? tail[1] : null;
}

async function mapAds(token: string, adv: string, adIds: string[]) {
  const out = new Map<string, { item: string | null; name: string; campaign: string | null; adgroup: string | null }>();
  for (let i = 0; i < adIds.length; i += 100) {
    const chunk = adIds.slice(i, i + 100);
    let page = 1;
    let total = 1;
    while (page <= total) {
      const body = await apiGet(token, "ad/get/", {
        advertiser_id: adv,
        filtering: JSON.stringify({ ad_ids: chunk }),
        page: String(page),
        page_size: "100",
      });
      for (const a of body.data?.list ?? []) {
        const id = String(a.ad_id ?? "");
        if (!id) continue;
        const name = String(a.ad_name ?? "");
        out.set(id, {
          item: a.tiktok_item_id ? String(a.tiktok_item_id) : postFromName(name),
          name,
          campaign: a.campaign_id ? String(a.campaign_id) : null,
          adgroup: a.adgroup_id ? String(a.adgroup_id) : null,
        });
      }
      total = body.data?.page_info?.total_page ?? 1;
      page++;
    }
    if (i + 100 < adIds.length) await sleep(300);
  }
  return out;
}

export async function syncAuctionAdDay(shopNumber: string, startDate: string, endDate: string) {
  const shop = SHOPS[shopNumber];
  if (!shop) throw new Error(`invalid shopNumber: ${shopNumber}`);
  const creds = await getAdsCredentials(shop.advertiserId);
  if (!creds) throw new Error(`no access token for advertiser ${shop.advertiserId}`);
  const has = await query(`SELECT to_regclass('creative.auction_ad_day') AS t`);
  if (!has.rows[0]?.t) throw new Error("run migration 050_auction_ad_day.sql (dev + prod) first");

  let metrics = FULL_METRICS;
  let report: any[];
  try {
    report = await pullAdDay(creds.access_token, shop.advertiserId, metrics, startDate, endDate);
  } catch {
    metrics = BASE_METRICS;
    report = await pullAdDay(creds.access_token, shop.advertiserId, metrics, startDate, endDate);
  }

  const byDay = new Map<string, Map<string, Record<string, any>>>();
  for (const r of report) {
    const day = String(r.dimensions?.stat_time_day ?? "").slice(0, 10);
    const id = String(r.dimensions?.ad_id ?? "");
    if (!day || !id) continue;
    if (!byDay.has(day)) byDay.set(day, new Map());
    byDay.get(day)!.set(id, r.metrics ?? {});
  }
  const adIds = [...new Set(report.map((r) => String(r.dimensions?.ad_id ?? "")).filter(Boolean))];
  const meta = adIds.length ? await mapAds(creds.access_token, shop.advertiserId, adIds) : new Map();

  const cols = ["ad_id", "date", "item_id", "campaign_id", "adgroup_id", "ad_name", ...metrics];
  let stored = 0;
  for (const [day, list] of byDay) {
    // rewrite-on-revise: rows that vanished from the report for this day go
    const ids = [...list.keys()];
    await query(
      `DELETE FROM creative.auction_ad_day WHERE date = $1::date AND ad_id <> ALL($2::text[])`,
      [day, ids]
    );
    const entries = [...list.entries()];
    const BATCH = 400;
    for (let i = 0; i < entries.length; i += BATCH) {
      const chunk = entries.slice(i, i + BATCH);
      const vals: string[] = [];
      const params: unknown[] = [];
      chunk.forEach(([id, met], j) => {
        const o = j * cols.length;
        const m = meta.get(id);
        vals.push(
          `($${o + 1},$${o + 2}::date,$${o + 3},$${o + 4},$${o + 5},$${o + 6}` +
          metrics.map((_, k) => `,$${o + 7 + k}`).join("") + `)`
        );
        params.push(
          id, day, m?.item ?? null, m?.campaign ?? null, m?.adgroup ?? null, m?.name ?? null,
          ...metrics.map((k) => Number(met[k] ?? 0))
        );
      });
      await query(
        `INSERT INTO creative.auction_ad_day (${cols.join(", ")})
         VALUES ${vals.join(",")}
         ON CONFLICT (ad_id, date) DO UPDATE SET
           item_id = EXCLUDED.item_id, campaign_id = EXCLUDED.campaign_id,
           adgroup_id = EXCLUDED.adgroup_id, ad_name = EXCLUDED.ad_name,
           ${metrics.map((m) => `${m} = EXCLUDED.${m}`).join(", ")},
           synced_at = now()`,
        params
      );
      stored += chunk.length;
    }
  }

  let mapped = 0;
  let unmapped = 0;
  for (const id of adIds) (meta.get(id)?.item ? mapped++ : unmapped++);

  return {
    shop: shop.name, startDate, endDate,
    days: byDay.size, ads: adIds.length, reportRows: report.length,
    stored, mapped, unmapped, metrics,
    pulledAt: new Date().toISOString(),
  };
}
