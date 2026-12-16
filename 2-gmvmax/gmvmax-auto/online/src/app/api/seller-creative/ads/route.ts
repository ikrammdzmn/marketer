import { NextResponse } from "next/server";
import { query } from "@/lib/db";
import { requireModule } from "@/lib/authz";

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
    ), j AS (
      SELECT COALESCE(g.video_id, a.video_id) AS video_id,
             m.username, COALESCE(m.account_class,'affiliate') AS account_class,
             m.caption,
             g.views, g.gmv AS organic_gmv, g.orders AS organic_orders,
             g.imp AS organic_imp, g.clicks AS organic_clicks, g.days AS organic_days,
             a.spend AS ad_spend, a.gmv AS ad_gmv, a.orders AS ad_orders,
             a.imp AS ad_imp, a.clicks AS ad_clicks, a.days AS ad_days
      FROM org g
      FULL JOIN ads a ON a.video_id = g.video_id
      LEFT JOIN creative.video_meta m ON m.video_id = COALESCE(g.video_id, a.video_id)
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
              SUM(COALESCE(ad_clicks,0))::bigint AS ad_clicks
       FROM j`,
      [startDate, endDate, ...clsArgs]
    );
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
    return NextResponse.json({
      rows: rowsQ.rows.map((r: any) => ({
        ...r,
        campaigns: campByVideo[String(r.video_id)] ?? [],
        series: seriesByVideo[String(r.video_id)] ?? [],
      })),
      campaigns: campQ.rows,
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
