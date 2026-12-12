import { NextResponse } from "next/server";
import { query } from "@/lib/db";
import { requireModule } from "@/lib/authz";
import { fetchOrganicImp, nextDay, shop1Guard, upsertVideoProducts } from "@/lib/seller-creative";

export const dynamic = "force-dynamic";
export const maxDuration = 60;

// POST /api/seller-creative/imp { shopNumber, date, limit, refresh? }
// Day mode: fills product imp/clicks for video-days missing them (imp IS NULL
// or no per-product rows yet, 045), rotating the backlog. refresh=true
// re-pulls rows older than 3 days (Shop keeps restating impressions) and
// prioritizes product-less rows, oldest sync first.
// POST /api/seller-creative/imp { shopNumber, videoId, startDate, endDate, limit? }
// Video mode: targeted refresh for ONE creative across its organic days in
// the range (newest first, ≤limit days per call). Used by the card's
// "Refresh produk" button so a low-view video is never starved by the
// day backlog. Small batches only (each Shop call ~3–10s).
export async function POST(request: Request) {
  const access = await requireModule("seller-creative");
  if (!access.ok) return access.response;
  let body: any = {};
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: "need JSON body" }, { status: 400 });
  }
  const shopNumber = String(body.shopNumber ?? "1");
  const g = shop1Guard(shopNumber);
  if (g) return NextResponse.json({ error: g }, { status: 400 });
  const limit = Math.min(Math.max(Number(body.limit ?? 5) || 5, 1), 8);
  try {
    const hasProd = !!(await query(`SELECT to_regclass('creative.video_product_day') AS t`)).rows[0]?.t;
    const errs: string[] = [];
    // One video-day: sums + per-product snapshot. Throws on API failure.
    const pullOne = async (videoId: string, date: string) => {
      const c = await fetchOrganicImp(videoId, date, nextDay(date));
      await query(
        `UPDATE creative.video_day_organic
         SET imp = COALESCE($2, imp), clicks = COALESCE($3, clicks), synced_at = NOW()
         WHERE video_id = $1 AND date = $4`,
        [videoId, c.imp, c.clicks, date]
      );
      let products = 0;
      if (hasProd && c.products.length) {
        try {
          products = await upsertVideoProducts(videoId, date, c.products);
        } catch (e) {
          errs.push(`${videoId} products: ${e instanceof Error ? e.message : "failed"}`);
        }
      }
      const empty = c.imp === null && c.clicks === null;
      return { filled: empty ? 0 : 1, empty: empty ? 1 : 0, products };
    };

    const videoId = String(body.videoId ?? "").trim();
    if (videoId) {
      if (!/^\d{10,25}$/.test(videoId))
        return NextResponse.json({ error: "videoId must be digits" }, { status: 400 });
      const startDate = String(body.startDate ?? "");
      const endDate = String(body.endDate ?? startDate);
      if (!/^\d{4}-\d{2}-\d{2}$/.test(startDate) || !/^\d{4}-\d{2}-\d{2}$/.test(endDate))
        return NextResponse.json({ error: "need startDate/endDate YYYY-MM-DD" }, { status: 400 });
      const dr = await query(
        `SELECT date::text AS date FROM creative.video_day_organic
         WHERE video_id = $1 AND date >= $2::date AND date <= $3::date
         ORDER BY date DESC LIMIT $4`,
        [videoId, startDate, endDate, limit]
      );
      let filled = 0, empty = 0, productRows = 0;
      for (const row of dr.rows) {
        try {
          const r = await pullOne(videoId, String(row.date));
          filled += r.filled; empty += r.empty; productRows += r.products;
        } catch (e) {
          errs.push(`${row.date}: ${e instanceof Error ? e.message : "failed"}`);
        }
      }
      const rem = await query(
        `SELECT COUNT(*)::int AS c FROM creative.video_day_organic
         WHERE video_id = $1 AND date >= $2::date AND date <= $3::date`,
        [videoId, startDate, endDate]
      );
      return NextResponse.json({
        mode: "video", videoId, filled, empty, products: productRows,
        remaining: Math.max(0, Number(rem.rows[0]?.c ?? 0) - dr.rows.length),
        errors: errs.slice(0, 3),
      });
    }

    const date = String(body.date ?? "");
    if (!/^\d{4}-\d{2}-\d{2}$/.test(date))
      return NextResponse.json({ error: "need date YYYY-MM-DD" }, { status: 400 });
    const refresh = body.refresh === true || body.refresh === "1";
    // Missing imp, or missing product rows → backfill products for days that
    // were filled before 045. refresh re-reads old rows instead.
    const cand = refresh
      ? `AND (imp IS NULL OR synced_at < NOW() - INTERVAL '3 days')`
      : hasProd
        ? `AND (imp IS NULL OR NOT EXISTS (
             SELECT 1 FROM creative.video_product_day p
             WHERE p.video_id = creative.video_day_organic.video_id AND p.date = $1))`
        : `AND imp IS NULL`;
    // Refresh rotates the backlog: product-less rows first, then oldest
    // synced_at. ORDER BY views would starve low-view videos forever.
    const orderBy = refresh
      ? hasProd
        ? `ORDER BY (NOT EXISTS (SELECT 1 FROM creative.video_product_day p
              WHERE p.video_id = creative.video_day_organic.video_id AND p.date = $1)) DESC,
           synced_at ASC`
        : `ORDER BY synced_at ASC`
      : `ORDER BY views DESC`;
    const r = await query(
      `SELECT video_id FROM creative.video_day_organic
       WHERE date = $1 AND (views >= 10000 OR COALESCE(gmv, 0) > 0) ${cand}
       ${orderBy} LIMIT $2`,
      [date, limit]
    );
    let filled = 0, empty = 0, productRows = 0;
    for (const row of r.rows) {
      try {
        const x = await pullOne(row.video_id, date);
        filled += x.filled; empty += x.empty; productRows += x.products;
      } catch (e) {
        errs.push(`${row.video_id}: ${e instanceof Error ? e.message : "failed"}`);
      }
    }
    const rem = await query(
      `SELECT COUNT(*)::int AS c FROM creative.video_day_organic
       WHERE date = $1 AND (views >= 10000 OR COALESCE(gmv, 0) > 0) ${cand}`,
      [date]
    );
    return NextResponse.json({
      date, refresh, filled, empty, products: productRows,
      remaining: rem.rows[0]?.c ?? 0, errors: errs.slice(0, 3),
    });
  } catch (e) {
    const msg = e instanceof Error ? e.message : "imp fill failed";
    const missing = /relation .* does not exist/i.test(msg);
    return NextResponse.json(
      { error: missing ? "run migration 038_creative_organic.sql (dev + prod) first" : msg },
      { status: missing ? 503 : 500 }
    );
  }
}
