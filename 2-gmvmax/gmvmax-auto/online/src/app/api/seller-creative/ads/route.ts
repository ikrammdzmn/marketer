import { NextResponse } from "next/server";
import { query } from "@/lib/db";
import { requireModule } from "@/lib/authz";
import { SHOPS } from "@/lib/shops";

export const dynamic = "force-dynamic";

// GET /api/seller-creative/ads?startDate=&endDate=&accountClass=&limit=
// Per-creative organic vs ads comparison. Organic = creative.video_day_organic
// (Shop Seller Center); ads = creative.daily_rows (Product GMV Max creative
// report). FULL JOIN on video_id = item_id so ads-only creatives show too.
// Two lenses on overlapping sales (the ad system reads ~13% higher on the same
// video) — the UI shows them side by side and NEVER adds them.
// accountClass: all|internal|top_affiliate|affiliate|inactive (Affiliate
// includes Top Affiliate; Inactive separate). Totals are server-side over the
// whole filtered set, never summed from display rows (B117).
export async function GET(request: Request) {
  const access = await requireModule("seller-creative");
  if (!access.ok) return access.response;
  const { searchParams } = new URL(request.url);
  const startDate = searchParams.get("startDate") ?? "";
  const endDate = searchParams.get("endDate") ?? startDate;
  const accountClass = (searchParams.get("accountClass") ?? "all").toLowerCase();
  const limit = Math.min(Math.max(Number(searchParams.get("limit") ?? 500) || 500, 1), 500);
  if (!/^\d{4}-\d{2}-\d{2}$/.test(startDate) || !/^\d{4}-\d{2}-\d{2}$/.test(endDate))
    return NextResponse.json({ error: "need startDate/endDate YYYY-MM-DD" }, { status: 400 });
  const cls = ["internal", "top_affiliate", "affiliate", "inactive"].includes(accountClass) ? accountClass : "all";
  // $1 start, $2 end; class filter at $3 (both queries share the CTEs, and
  // limit is a clamped integer inlined below so the numbering never shifts).
  const clsSql = cls === "all" ? "" : `AND COALESCE(m.account_class,'affiliate') = ANY($3::text[])`;
  const clsArgs = cls === "all" ? [] : [cls === "affiliate" ? ["affiliate", "top_affiliate"] : [cls]];
  // Auction ad-day cache (050) is optional: pre-migration the comparison
  // still renders, just without the boost columns.
  const hasBoost = (await query(`SELECT to_regclass('creative.auction_ad_day') AS t`)).rows[0]?.t != null;
  const boostCte = hasBoost ? `, boost AS (
      SELECT item_id AS video_id,
             SUM(spend) AS boost_spend,
             SUM(impressions)::bigint AS boost_imp,
             SUM(clicks)::bigint AS boost_clicks,
             SUM(video_watched_6s)::bigint AS boost_6s,
             SUM(likes)::bigint AS boost_likes,
             SUM(follows)::bigint AS boost_follows,
             COUNT(DISTINCT ad_id)::int AS boost_ads
      FROM creative.auction_ad_day
      WHERE date >= $1::date AND date <= $2::date AND item_id IS NOT NULL
      GROUP BY item_id
    )` : "";
  const boostJoin = hasBoost
    ? `LEFT JOIN boost b ON b.video_id = COALESCE(g.video_id, a.video_id)`
    : "";
  const boostSel = hasBoost
    ? `b.boost_spend, b.boost_imp, b.boost_clicks, b.boost_6s, b.boost_likes, b.boost_follows, b.boost_ads`
    : `NULL::numeric AS boost_spend, NULL::bigint AS boost_imp, NULL::bigint AS boost_clicks,
       NULL::bigint AS boost_6s, NULL::bigint AS boost_likes, NULL::bigint AS boost_follows,
       NULL::int AS boost_ads`;

  // daily_rows.date is TEXT, organic date is DATE — cast each use (B143).
  const ctes = `
    WITH org AS (
      SELECT o.video_id,
             SUM(o.views)::bigint AS views,
             SUM(COALESCE(o.gmv,0)) AS gmv,
             SUM(COALESCE(o.sku_orders,0))::bigint AS orders,
             SUM(o.imp)::bigint AS imp,
             SUM(o.clicks)::bigint AS clicks,
             COUNT(*)::int AS days
      FROM creative.video_day_organic o
      WHERE o.date >= $1::date AND o.date <= $2::date
      GROUP BY o.video_id
    ), ads AS (
      SELECT item_id AS video_id,
             SUM(COALESCE(cost,0)) AS spend,
             SUM(COALESCE(gmv,0)) AS gmv,
             SUM(COALESCE(orders,0))::bigint AS orders,
             SUM(impressions)::bigint AS imp,
             SUM(clicks)::bigint AS clicks,
             COUNT(DISTINCT date)::int AS days
      FROM creative.daily_rows
      WHERE date >= $1::text AND date <= $2::text AND item_id ~ '^[0-9]+$'
      GROUP BY item_id
    )${boostCte}, j AS (
      SELECT COALESCE(g.video_id, a.video_id) AS video_id,
             m.username, COALESCE(m.account_class,'affiliate') AS account_class,
             m.caption,
             g.views, g.gmv AS organic_gmv, g.orders AS organic_orders,
             g.imp AS organic_imp, g.clicks AS organic_clicks, g.days AS organic_days,
             a.spend AS ad_spend, a.gmv AS ad_gmv, a.orders AS ad_orders,
             a.imp AS ad_imp, a.clicks AS ad_clicks, a.days AS ad_days,
             ${boostSel}
      FROM org g
      FULL JOIN ads a ON a.video_id = g.video_id
      LEFT JOIN creative.video_meta m ON m.video_id = COALESCE(g.video_id, a.video_id)
      ${boostJoin}
      WHERE TRUE ${clsSql}
    )`;

  try {
    const rowsQ = await query(
      `${ctes}
       SELECT * FROM j
       ORDER BY ad_spend DESC NULLS LAST, COALESCE(organic_gmv,0) DESC
       LIMIT ${limit}`,
      [startDate, endDate, ...clsArgs]
    );
    const totQ = await query(
      `${ctes}
       SELECT COUNT(*)::int AS videos,
              COUNT(*) FILTER (WHERE organic_gmv IS NOT NULL)::int AS organic_videos,
              COUNT(*) FILTER (WHERE ad_spend IS NOT NULL)::int AS ad_videos,
              SUM(COALESCE(views,0))::bigint AS organic_views,
              SUM(COALESCE(organic_gmv,0)) AS organic_gmv,
              SUM(COALESCE(organic_orders,0))::bigint AS organic_orders,
              SUM(COALESCE(ad_spend,0)) AS ad_spend,
              SUM(COALESCE(ad_gmv,0)) AS ad_gmv,
              SUM(COALESCE(ad_orders,0))::bigint AS ad_orders,
              SUM(COALESCE(ad_imp,0))::bigint AS ad_imp,
              SUM(COALESCE(ad_clicks,0))::bigint AS ad_clicks,
              SUM(COALESCE(boost_spend,0)) AS boost_spend,
              SUM(COALESCE(boost_imp,0))::bigint AS boost_imp,
              SUM(COALESCE(boost_6s,0))::bigint AS boost_6s,
              SUM(COALESCE(boost_likes,0))::bigint AS boost_likes,
              SUM(COALESCE(boost_follows,0))::bigint AS boost_follows
       FROM j`,
      [startDate, endDate, ...clsArgs]
    );
    // Boost rows with no Post ID: shown as a separate number, never guessed
    // onto a creative.
    let boostUnattributed = { spend: null, ads: null };
    if (hasBoost) {
      const u = await query(
        `SELECT SUM(spend) AS spend, COUNT(DISTINCT ad_id)::int AS ads
         FROM creative.auction_ad_day
         WHERE date >= $1::date AND date <= $2::date AND item_id IS NULL`,
        [startDate, endDate]
      );
      boostUnattributed = u.rows[0] ?? boostUnattributed;
    }
    // Freshness of the ads source itself (daily_rows can lag the Shop side).
    const adsLatestQ = await query(`SELECT MAX(date) AS latest FROM creative.daily_rows`);
    // Per-campaign boost leg for the returned creatives (row expand).
    const campByVideo: Record<string, any[]> = {};
    const ids = rowsQ.rows.filter((r: any) => r.ad_spend !== null).map((r: any) => String(r.video_id));
    if (ids.length) {
      const cq = await query(
        `SELECT d.item_id AS video_id, d.campaign_id,
                MAX(cc.label) AS campaign_label,
                SUM(COALESCE(d.cost,0)) AS spend,
                SUM(COALESCE(d.gmv,0)) AS gmv,
                SUM(COALESCE(d.orders,0))::int AS orders,
                COUNT(DISTINCT d.date)::int AS days
         FROM creative.daily_rows d
         LEFT JOIN creative.catalog_campaigns cc ON cc.campaign_id = d.campaign_id
         WHERE d.date >= $1::text AND d.date <= $2::text AND d.item_id = ANY($3)
         GROUP BY d.item_id, d.campaign_id
         ORDER BY d.item_id, SUM(COALESCE(d.cost,0)) DESC`,
        [startDate, endDate, ids]
      );
      for (const c of cq.rows) (campByVideo[String(c.video_id)] ??= []).push(c);
    }
    // Daily ad series for the returned creatives (row-expand sparkline).
    const seriesByVideo: Record<string, any[]> = {};
    if (ids.length) {
      const sq = await query(
        `SELECT item_id AS video_id, date,
                SUM(COALESCE(cost,0)) AS spend, SUM(COALESCE(gmv,0)) AS gmv
         FROM creative.daily_rows
         WHERE date >= $1::text AND date <= $2::text AND item_id = ANY($3)
         GROUP BY item_id, date
         ORDER BY item_id, date`,
        [startDate, endDate, ids]
      );
      for (const s of sq.rows) (seriesByVideo[String(s.video_id)] ??= []).push({ d: s.date, spend: s.spend, gmv: s.gmv });
    }
    // Campaign-grain summary for the Kempen view (ads side only: organic has
    // no campaign). Aggregates the whole range, not just returned videos.
    const campQ = await query(
      `SELECT d.campaign_id, MAX(cc.label) AS campaign_label,
              SUM(COALESCE(d.cost,0)) AS spend,
              SUM(COALESCE(d.gmv,0)) AS gmv,
              SUM(COALESCE(d.orders,0))::bigint AS orders,
              SUM(d.impressions)::bigint AS imp,
              SUM(d.clicks)::bigint AS clicks,
              COUNT(DISTINCT d.item_id)::int AS videos,
              COUNT(DISTINCT d.date)::int AS days
       FROM creative.daily_rows d
       LEFT JOIN creative.catalog_campaigns cc ON cc.campaign_id = d.campaign_id
       WHERE d.date >= $1::text AND d.date <= $2::text AND d.item_id ~ '^[0-9]+$'
       GROUP BY d.campaign_id
       ORDER BY SUM(COALESCE(d.cost,0)) DESC`,
      [startDate, endDate]
    );
    // Auction (non-GMV-Max) campaign-day rows: already cached hourly by
    // cron/ttam-sync in gmv.ttam_hourly_campaign (033) from the same
    // AUCTION_CAMPAIGN integrated report the 16 Dec probe verified. No new
    // writer/table: ads_manager_day would only duplicate this. Fail-open.
    let auction: any = { campaigns: [], totals: null, latest: null, pulledAt: null };
    try {
      const args = [startDate, endDate, SHOPS["1"].shopId];
      // campaign_name exists only after migration 049 (fail-open reads).
      const hasName = (await query(
        `SELECT 1 FROM information_schema.columns
         WHERE table_schema = 'gmv' AND table_name = 'ttam_hourly_campaign'
           AND column_name = 'campaign_name' LIMIT 1`
      )).rows.length > 0;
      // Name lookup spans ALL dates: old rows keep NULL until a post-049
      // sync touches that campaign, and a past-only range must still label.
      const nameJoin = hasName
        ? `LEFT JOIN (SELECT campaign_id, MAX(campaign_name) AS campaign_name
                     FROM gmv.ttam_hourly_campaign
                     WHERE campaign_name IS NOT NULL
                     GROUP BY campaign_id) nm ON nm.campaign_id = d.campaign_id`
        : "";
      const nameSel = hasName ? "MAX(nm.campaign_name) AS campaign_name," : "NULL::text AS campaign_name,";
      const aq = await query(
        `SELECT d.campaign_id, MAX(cc.label) AS campaign_label, ${nameSel}
                SUM(d.spend) AS spend,
                SUM(d.impressions)::bigint AS imp,
                SUM(d.clicks)::bigint AS clicks,
                SUM(d.likes)::bigint AS likes,
                SUM(d.shares)::bigint AS shares,
                SUM(d.follows)::bigint AS follows,
                SUM(d.profile_visits)::bigint AS profile_visits,
                SUM(d.video_watched_6s)::bigint AS watched6s,
                SUM(d.reach)::bigint AS reach,
                COUNT(DISTINCT d.date)::int AS days,
                BOOL_AND(d.full_metrics) AS full_metrics
         FROM gmv.ttam_hourly_campaign d
         LEFT JOIN creative.catalog_campaigns cc ON cc.campaign_id = d.campaign_id
         ${nameJoin}
         WHERE d.shop_id = $3 AND d.date >= $1::date AND d.date <= $2::date
         GROUP BY d.campaign_id
         ORDER BY SUM(d.spend) DESC`,
        args
      );
      const at = await query(
        `SELECT SUM(spend) AS spend, SUM(impressions)::bigint AS imp,
                SUM(clicks)::bigint AS clicks, SUM(likes)::bigint AS likes,
                SUM(shares)::bigint AS shares, SUM(follows)::bigint AS follows,
                SUM(profile_visits)::bigint AS profile_visits,
                COUNT(DISTINCT campaign_id)::int AS campaigns
         FROM gmv.ttam_hourly_campaign
         WHERE shop_id = $3 AND date >= $1::date AND date <= $2::date`,
        args
      );
      const al = await query(
        `SELECT MAX(date) AS latest, MAX(pulled_at) AS pulled_at
         FROM gmv.ttam_hourly_campaign WHERE shop_id = $1`,
        [SHOPS["1"].shopId]
      );
      auction = {
        campaigns: aq.rows,
        totals: at.rows[0] ?? null,
        latest: al.rows[0]?.latest ?? null,
        pulledAt: al.rows[0]?.pulled_at ?? null,
      };
    } catch (e) {
      console.error("[seller-creative/ads] auction cache unavailable", e instanceof Error ? e.message : e);
    }
    return NextResponse.json({
      rows: rowsQ.rows.map((r: any) => ({
        ...r,
        campaigns: campByVideo[String(r.video_id)] ?? [],
        series: seriesByVideo[String(r.video_id)] ?? [],
      })),
      campaigns: campQ.rows,
      auction,
      boostUnattributed,
      totals: totQ.rows[0] ?? null,
      adsLatest: adsLatestQ.rows[0]?.latest ?? null,
      accountClass: cls,
      note: "Organic (Seller Center) vs ads (Product GMV Max) are two lenses on overlapping sales — compare, never add. The '-1' unattributed/product-card ads rows are excluded.",
    });
  } catch (e) {
    const msg = e instanceof Error ? e.message : "ads comparison failed";
    const missing = /relation .* does not exist/i.test(msg);
    return NextResponse.json(
      {
        error: missing
          ? "run migration 018_creative_daily.sql + 038_creative_organic.sql (dev + prod) first"
          : msg,
      },
      { status: missing ? 503 : 500 }
    );
  }
}
