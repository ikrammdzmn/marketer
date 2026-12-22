import { query } from "./db";
import { getAdsCredentials } from "./ads-credentials";
import { SHOPS } from "./shops";
import { fetchManualSpend, getManualCampaigns, TTAM_METRICS } from "./gmv";

// TTAM campaign cache writer (shop 1 only). Day grain, refreshed hourly:
// each fetch rewrites the date's rows (rewrite-on-revise). Raw metrics only;
// scores stay computed on read via ttam-scores.ts (pure, client-safe).
// Adgroup/ad grains stay on-demand live, never cron.
export async function syncTtamDaily(shopNumber: string, date: string) {
  const shop = SHOPS[shopNumber];
  if (!shop) throw new Error(`invalid shopNumber: ${shopNumber}`);
  if (shopNumber !== "1") throw new Error("ttam sync is shop-1-only");
  const creds = await getAdsCredentials(shop.advertiserId);
  if (!creds) throw new Error(`no access token for advertiser ${shop.advertiserId}`);

  // Single-day pull: per-campaign sums for this date (GMV campaigns excluded).
  const r = await fetchManualSpend(creds.access_token, shop.advertiserId, date, date);
  const full = r.rows.every((row) => row.metrics !== null);
  const pending = r.rows.map((row) => {
    const m = row.metrics ?? Object.fromEntries(
      TTAM_METRICS.map((k) => [k, k === "spend" ? row.spend : 0])
    );
    return { id: row.campaign_id, m };
  });

  // Campaign display names for the cache (campaign/get via
  // getManualCampaigns, fail-open): the Ads tab labels auction rows with
  // them. 049 column; pre-049 DBs skip it (hasName false).
  let names = new Map<string, string>();
  try {
    const meta = await getManualCampaigns(creds.access_token, shop.advertiserId);
    names = new Map([...meta].map(([id, m]) => [id, m.name]));
  } catch {
    // names stay empty; rows still sync
  }
  const hasName = (await query(
    `SELECT 1 FROM information_schema.columns
     WHERE table_schema = 'gmv' AND table_name = 'ttam_hourly_campaign'
       AND column_name = 'campaign_name' LIMIT 1`
  )).rows.length > 0;

  // Batched multi-row upsert (Hobby 60s cap: hundreds of sequential
  // queries time out; chunks of 500 run in seconds).
  let stored = 0;
  const BATCH = 500;
  const cols = ["shop_id", "campaign_id", "date",
    ...(hasName ? ["campaign_name"] : []), ...TTAM_METRICS, "full_metrics"];
  for (let i = 0; i < pending.length; i += BATCH) {
    const chunk = pending.slice(i, i + BATCH);
    const vals: string[] = [];
    const params: unknown[] = [];
    chunk.forEach((e, j) => {
      const o = j * cols.length;
      const mOff = o + 4 + (hasName ? 1 : 0);
      vals.push(
        `($${o + 1},$${o + 2},$${o + 3}::date` +
        (hasName ? `,$${o + 4}` : "") +
        TTAM_METRICS.map((_, k) => `,$${mOff + k}`).join("") +
        `,$${mOff + TTAM_METRICS.length})`
      );
      params.push(
        shop.shopId, e.id, date,
        ...(hasName ? [names.get(e.id) ?? null] : []),
        ...TTAM_METRICS.map((k) => Number(e.m[k] ?? 0)),
        full
      );
    });
    await query(
      `INSERT INTO gmv.ttam_hourly_campaign (${cols.join(", ")})
       VALUES ${vals.join(",")}
       ON CONFLICT (shop_id, campaign_id, date) DO UPDATE SET
         ${hasName ? "campaign_name = EXCLUDED.campaign_name," : ""}
         spend = EXCLUDED.spend, impressions = EXCLUDED.impressions,
         clicks = EXCLUDED.clicks, reach = EXCLUDED.reach,
         engaged_view = EXCLUDED.engaged_view,
         video_watched_6s = EXCLUDED.video_watched_6s,
         average_video_play = EXCLUDED.average_video_play,
         likes = EXCLUDED.likes, comments = EXCLUDED.comments,
         shares = EXCLUDED.shares, follows = EXCLUDED.follows,
         profile_visits = EXCLUDED.profile_visits,
         live_views = EXCLUDED.live_views,
         live_effective_views = EXCLUDED.live_effective_views,
         full_metrics = EXCLUDED.full_metrics, pulled_at = now()`,
      params
    );
    stored += chunk.length;
  }

  // Backfill names across history: the hourly sync only rewrites TODAY's row,
  // so past rows would stay unlabeled forever (owner: auction table showed
  // IDs for past ranges). One bulk UPDATE per run; no-op pre-049.
  let named = 0;
  if (hasName && names.size) {
    const pairs = [...names];
    const vals = pairs.map((_, i) => `($${i * 2 + 1},$${i * 2 + 2})`).join(",");
    const params: unknown[] = [];
    for (const [id, n] of pairs) params.push(id, n);
    const u = await query(
      `UPDATE gmv.ttam_hourly_campaign d SET campaign_name = v.name
       FROM (VALUES ${vals}) AS v(campaign_id, name)
       WHERE d.campaign_id = v.campaign_id
         AND d.campaign_name IS DISTINCT FROM v.name`,
      params
    );
    named = u.rowCount ?? 0;
  }

  return {
    shop: shop.name, date,
    campaigns: r.rows.length, full, stored, named,
    pulledAt: new Date().toISOString(),
  };
}
