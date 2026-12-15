import { NextResponse } from "next/server";
import { query } from "@/lib/db";
import { requireModule } from "@/lib/authz";

export const dynamic = "force-dynamic";

// GET /api/seller-creative/overview?startDate=&endDate=&accountClass=&product=&sort=&limit=
// DB read over creative.video_day_organic joined to video_meta (+ GMV-Max
// join for the "Dalam GMV Max" column — same video ID both sides, never summed).
// accountClass: all|internal|top_affiliate|affiliate|inactive (B-taxonomy,
// DB-sourced from creative.accounts; unregistered → affiliate).
// product: exact product_id from creative.video_product_day (045) — a video
// appears under EVERY attached product; never sum two product views together.
// Phase 1: category breakdown, selling count, per-row status + order/1k,
// GMV-Max join, 60+40 split (60 by GMV + 40 by views, deduped).
type Row = {
  video_id: string;
  username: string | null;
  caption: string | null;
  account_class: string | null;
  posted_api: string | null;
  posted_from_id: string | null;
  views: string | number;
  gmv: string | number;
  orders: string | number;
  imp: string | number | null;
  clicks: string | number | null;
  days: number;
  gmvmax_gmv: string | number | null;
  gmvmax_orders: string | number | null;
};

function statusOf(r: Row, minOrders: number, avgSellerGmv: number): string {
  const orders = Number(r.orders ?? 0);
  const gmv = Number(r.gmv ?? 0);
  if (orders <= 0 && gmv <= 0) return "Tiada jualan";
  if (orders < minOrders) return "Sampel kecil";
  if (gmv >= avgSellerGmv && avgSellerGmv > 0) return "Winner";
  return "Baik";
}

// 047 lands the short label; cache the column check per server instance.
let shortCol: boolean | null = null;
async function hasCatalogShort(): Promise<boolean> {
  if (shortCol !== null) return shortCol;
  try {
    const r = await query(
      `SELECT 1 FROM information_schema.columns
       WHERE table_schema = 'creative' AND table_name = 'catalog_products'
         AND column_name = 'short_name' LIMIT 1`
    );
    shortCol = r.rows.length > 0;
  } catch {
    shortCol = false;
  }
  return shortCol;
}

export async function GET(request: Request) {
  const access = await requireModule("seller-creative");
  if (!access.ok) return access.response;
  const { searchParams } = new URL(request.url);
  const startDate = searchParams.get("startDate") ?? "";
  const endDate = searchParams.get("endDate") ?? startDate;
  const accountClass = (searchParams.get("accountClass") ?? "all").toLowerCase();
  const product = (searchParams.get("product") ?? "").trim();
  const rawIds = (searchParams.get("videoIds") ?? searchParams.get("videoId") ?? "").trim();
  // Paste-friendly: one per line, or comma/space separated. Prefix match per
  // token; capped so a giant paste cannot blow the query.
  const videoIds = rawIds
    .split(/[\s,;]+/)
    .map((s) => s.trim())
    .filter((s) => /^\d{3,25}$/.test(s))
    .slice(0, 50);
  const sort = (searchParams.get("sort") ?? "gmv").toLowerCase();
  const limit = Math.min(Math.max(Number(searchParams.get("limit") ?? 100) || 100, 1), 500);
  if (!/^\d{4}-\d{2}-\d{2}$/.test(startDate) || !/^\d{4}-\d{2}-\d{2}$/.test(endDate))
    return NextResponse.json({ error: "need startDate/endDate YYYY-MM-DD" }, { status: 400 });
  const nDays = Math.max(
    1,
    Math.round((Date.parse(endDate) - Date.parse(startDate)) / 86400000) + 1
  );
  // Doc 04 order threshold scaled by period: 10 orders for >=30d.
  const minOrders = Math.max(1, Math.ceil(10 * Math.min(1, nDays / 30)));
  const orderExpr =
    sort === "views" ? "SUM(o.views) DESC" :
    sort === "orders" ? "SUM(COALESCE(o.sku_orders,0)) DESC" : "SUM(COALESCE(o.gmv,0)) DESC";
  const cls = ["internal", "top_affiliate", "affiliate", "inactive"].includes(accountClass) ? accountClass : "all";
  // Row queries reserve $1 start, $2 end, $3 limit; filters start at $4.
  const extra: string[] = [];
  const extraArgs: any[] = [];
  let ph = 4;
  if (cls !== "all") {
    // Affiliate includes Top Affiliate (top is a subset); Inactive separate.
    extra.push(`AND COALESCE(m.account_class,'affiliate') = ANY($${ph}::text[])`);
    extraArgs.push(cls === "affiliate" ? ["affiliate", "top_affiliate"] : [cls]);
    ph++;
  }
  if (product) {
    extra.push(`AND EXISTS (SELECT 1 FROM creative.video_product_day pd
         WHERE pd.video_id = o.video_id AND pd.product_id = $${ph}
           AND pd.date >= $1::date AND pd.date <= $2::date)`);
    extraArgs.push(product);
    ph++;
  }
  if (videoIds.length) {
    extra.push(`AND EXISTS (SELECT 1 FROM unnest($${ph}::text[]) AS q(id)
         WHERE o.video_id LIKE q.id || '%')`);
    extraArgs.push(videoIds);
    ph++;
  }
  const extraSql = extra.join("\n       ");
  // Totals/breakdown reserve $1 start, $2 end; filters start at $3.
  const tExtra: string[] = [];
  const tArgs: any[] = [];
  let tph = 3;
  if (cls !== "all") {
    tExtra.push(`AND COALESCE(m.account_class,'affiliate') = ANY($${tph}::text[])`);
    tArgs.push(cls === "affiliate" ? ["affiliate", "top_affiliate"] : [cls]);
    tph++;
  }
  if (product) {
    tExtra.push(`AND EXISTS (SELECT 1 FROM creative.video_product_day pd
           WHERE pd.video_id = o.video_id AND pd.product_id = $${tph}
             AND pd.date >= $1::date AND pd.date <= $2::date)`);
    tArgs.push(product);
    tph++;
  }
  if (videoIds.length) {
    tExtra.push(`AND EXISTS (SELECT 1 FROM unnest($${tph}::text[]) AS q(id)
           WHERE o.video_id LIKE q.id || '%')`);
    tArgs.push(videoIds);
    tph++;
  }
  const tExtraSql = tExtra.join("\n         ");
  // daily_rows.date is TEXT YYYY-MM-DD, organic date is DATE — cast each
  // use explicitly (B143: shared $1 across DATE/TEXT contexts errors
  // "operator does not exist: date >= text").
  const gmvJoin = `LEFT JOIN (
    SELECT item_id, SUM(gmv) AS gmvmax_gmv, SUM(orders) AS gmvmax_orders,
           SUM(COALESCE(cost,0)) AS gmvmax_cost
    FROM creative.daily_rows
    WHERE date >= $1::text AND date <= $2::text
    GROUP BY item_id
  ) g ON g.item_id = o.video_id`;
  const baseSelect = `SELECT o.video_id,
              MAX(m.username) AS username,
              MAX(m.caption) AS caption,
              MAX(m.account_class) AS account_class,
              MAX(m.posted_api) AS posted_api,
              MAX(m.posted_from_id) AS posted_from_id,
              MAX(m.cover_url) AS cover_url,
              SUM(o.views)::bigint AS views,
              SUM(COALESCE(o.gmv,0)) AS gmv,
              SUM(COALESCE(o.sku_orders,0))::bigint AS orders,
              SUM(o.imp)::bigint AS imp,
              SUM(o.clicks)::bigint AS clicks,
              COUNT(*)::int AS days,
              MAX(g.gmvmax_gmv) AS gmvmax_gmv,
              MAX(g.gmvmax_orders) AS gmvmax_orders
       FROM creative.video_day_organic o
       LEFT JOIN creative.video_meta m ON m.video_id = o.video_id
       ${gmvJoin}
       WHERE o.date >= $1::date AND o.date <= $2::date ${extraSql}
       GROUP BY o.video_id`;
  try {
    let rows: Row[];
    let split: { sellers: number; discovery: number } | null = null;
    if (sort === "gmv" && limit >= 100) {
      // 60+40: top 60 sellers by GMV, then top 40 by views not already shown.
      const nSell = 60;
      const nDisc = Math.min(40, limit - nSell);
      const sellQ = `${baseSelect} ORDER BY SUM(COALESCE(o.gmv,0)) DESC LIMIT $3`;
      const sellR = await query(sellQ, [startDate, endDate, nSell, ...extraArgs]);
      const seen = new Set(sellR.rows.map((r: Row) => String(r.video_id)));
      const discQ = `${baseSelect} ORDER BY SUM(o.views) DESC LIMIT $3`;
      // Over-fetch discovery then dedupe in JS (NOT IN with 60 ids is noisy).
      const discR = await query(discQ, [startDate, endDate, nSell + nDisc + 20, ...extraArgs]);
      const disc = discR.rows
        .filter((r: Row) => !seen.has(String(r.video_id)))
        .slice(0, nDisc);
      rows = [...sellR.rows, ...discR.rows.length > 0 ? disc : []];
      split = { sellers: sellR.rows.length, discovery: disc.length };
    } else {
      const r = await query(
        `${baseSelect} ORDER BY ${orderExpr} LIMIT $3`,
        [startDate, endDate, limit, ...extraArgs]
      );
      rows = r.rows;
    }
    // Status needs the seller-mean GMV over THIS result set.
    const sellerGmvs = rows.map((r) => Number(r.gmv ?? 0)).filter((v) => v > 0);
    const avgSellerGmv = sellerGmvs.length
      ? sellerGmvs.reduce((a, b) => a + b, 0) / sellerGmvs.length
      : 0;
    // Profit leg (docs/04: untung = GMV×0.35 − kos ads, breakeven ROI 2.86).
    // GMV = organic seller GMV (this tab), cost = GMV Max spend on the same
    // video. Zero-cost videos keep full-margin untung; ROI undefined → null.
    const MARGIN = 0.35;
    const out = rows.map((r) => {
      const views = Number(r.views ?? 0);
      const orders = Number(r.orders ?? 0);
      const gmv = Number(r.gmv ?? 0);
      const cost = Number((r as any).gmvmax_cost ?? 0);
      return {
        ...r,
        in_gmvmax: r.gmvmax_gmv !== null && Number(r.gmvmax_gmv ?? 0) > 0,
        order_per_1k: views > 0 ? (orders / views) * 1000 : 0,
        untung: gmv * MARGIN - cost,
        roi: cost > 0 ? gmv / cost : null,
        status: statusOf(r, minOrders, avgSellerGmv),
      };
    });
    // Per-product rows for the visible videos (045). Fail-open pre-migration:
    // the page keeps working with an empty chip list.
    const prodByVideo: Record<string, any[]> = {};
    try {
      const ids = rows.map((r) => String(r.video_id));
      if (ids.length) {
        const withShort = await hasCatalogShort();
        const pr = await query(
          `SELECT p.video_id, p.product_id AS id, MAX(p.product_name) AS name,
                  MAX(NULLIF(cp.name,'')) AS catalog_name,
                  ${withShort ? "MAX(NULLIF(cp.short_name,'')) AS short_name," : "NULL AS short_name,"}
                  MAX(p.image_url) AS image_url,
                  SUM(p.imp)::bigint AS imp, SUM(p.clicks)::bigint AS clicks,
                  SUM(COALESCE(p.gmv,0)) AS gmv, SUM(COALESCE(p.units,0))::int AS units
           FROM creative.video_product_day p
           LEFT JOIN creative.catalog_products cp ON cp.product_id = p.product_id
           WHERE p.video_id = ANY($1) AND p.date >= $2::date AND p.date <= $3::date
           GROUP BY p.video_id, p.product_id
           ORDER BY p.video_id, SUM(COALESCE(p.gmv,0)) DESC`,
          [ids, startDate, endDate]
        );
        for (const p of pr.rows) (prodByVideo[String(p.video_id)] ??= []).push(p);
      }
    } catch {
      /* pre-045: no product rows yet */
    }
    const withProducts = out.map((r) => ({
      ...r,
      products: prodByVideo[String(r.video_id)] ?? [],
    }));
    const t = await query(
      `SELECT COUNT(DISTINCT o.video_id)::int AS videos,
              SUM(o.views)::bigint AS views,
              SUM(COALESCE(o.gmv,0)) AS gmv,
              SUM(COALESCE(o.sku_orders,0))::int AS orders,
              COUNT(DISTINCT CASE WHEN COALESCE(o.gmv,0) > 0 THEN o.video_id END)::int AS selling
       FROM creative.video_day_organic o
       LEFT JOIN creative.video_meta m ON m.video_id = o.video_id
       WHERE o.date >= $1 AND o.date <= $2
         ${tExtraSql}`,
      [startDate, endDate, ...tArgs]
    );
    const b = await query(
      `SELECT COALESCE(m.account_class,'affiliate') AS cls,
              COUNT(DISTINCT o.video_id)::int AS videos,
              SUM(o.views)::bigint AS views,
              SUM(COALESCE(o.gmv,0)) AS gmv,
              SUM(COALESCE(o.sku_orders,0))::int AS orders,
              COUNT(DISTINCT CASE WHEN COALESCE(o.gmv,0) > 0 THEN o.video_id END)::int AS selling
       FROM creative.video_day_organic o
       LEFT JOIN creative.video_meta m ON m.video_id = o.video_id
       WHERE o.date >= $1 AND o.date <= $2
         ${tExtraSql}
       GROUP BY 1`,
      [startDate, endDate, ...tArgs]
    );
    // Top account per class by views (usernames fill in once metadata lands).
    const topAcc: Record<string, { username: string | null; views: number; gmv: number }> = {};
    for (const c of ["internal", "top_affiliate", "affiliate", "inactive"]) {
      try {
        const tr = await query(
          `SELECT m.username AS username, SUM(o.views)::bigint AS views,
                  SUM(COALESCE(o.gmv,0)) AS gmv
           FROM creative.video_day_organic o
           LEFT JOIN creative.video_meta m ON m.video_id = o.video_id
           WHERE o.date >= $1 AND o.date <= $2
             AND COALESCE(m.account_class,'affiliate') = $3
             AND m.username IS NOT NULL
           GROUP BY m.username
           ORDER BY SUM(o.views) DESC
           LIMIT 1`,
          [startDate, endDate, c]
        );
        if (tr.rows[0]) topAcc[c] = tr.rows[0];
      } catch {
        /* pre-038 or no names yet — breakdown still renders without tops */
      }
    }
    return NextResponse.json({
      rows: withProducts,
      totals: t.rows[0] ?? null,
      breakdown: b.rows,
      topAccounts: topAcc,
      accountClass: cls,
      product: product || null,
      videoIds: videoIds.length ? videoIds : null,
      sort,
      split,
      rule: {
        minOrders,
        nDays,
        note: `Winner = ≥${minOrders} orders & GMV ≥ seller-mean; Baik = ≥${minOrders} orders below mean; Sampel kecil = below ${minOrders} orders; Tiada jualan = 0 orders & RM0`,
      },
    });
  } catch (e) {
    const msg = e instanceof Error ? e.message : "overview failed";
    const missing = /relation .* does not exist/i.test(msg);
    const missing45 = /video_product_day/.test(msg);
    return NextResponse.json(
      {
        error: missing45
          ? "run migration 045_creative_video_product.sql (dev + prod) first"
          : missing
            ? "run migration 038_creative_organic.sql (dev + prod) first"
            : msg,
      },
      { status: missing ? 503 : 500 }
    );
  }
}
