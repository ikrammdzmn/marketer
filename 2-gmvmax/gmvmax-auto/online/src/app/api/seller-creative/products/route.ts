import { NextResponse } from "next/server";
import { query } from "@/lib/db";
import { requireModule } from "@/lib/authz";

export const dynamic = "force-dynamic";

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

// 046 lands the thumbnail; same cached check so a pre-046 DB still answers.
let imgCol: boolean | null = null;
async function hasProductImage(): Promise<boolean> {
  if (imgCol !== null) return imgCol;
  try {
    const r = await query(
      `SELECT 1 FROM information_schema.columns
       WHERE table_schema = 'creative' AND table_name = 'video_product_day'
         AND column_name = 'image_url' LIMIT 1`
    );
    imgCol = r.rows.length > 0;
  } catch {
    imgCol = false;
  }
  return imgCol;
}

// GET /api/seller-creative/products?startDate=&endDate=&accountClass=
// Picker options for the Seller tab: distinct products attached to creatives
// in the range, with video count + GMV of those videos (045). Fail-open:
// pre-migration returns an empty list, never blocks the page.
export async function GET(request: Request) {
  const access = await requireModule("seller-creative");
  if (!access.ok) return access.response;
  const { searchParams } = new URL(request.url);
  const startDate = searchParams.get("startDate") ?? "";
  const endDate = searchParams.get("endDate") ?? startDate;
  const accountClass = (searchParams.get("accountClass") ?? "all").toLowerCase();
  if (!/^\d{4}-\d{2}-\d{2}$/.test(startDate) || !/^\d{4}-\d{2}-\d{2}$/.test(endDate))
    return NextResponse.json({ error: "need startDate/endDate YYYY-MM-DD" }, { status: 400 });
  const cls = ["internal", "top_affiliate", "affiliate", "inactive"].includes(accountClass) ? accountClass : "all";
  try {
    const withShort = await hasCatalogShort();
    const withImg = await hasProductImage();
    const r = await query(
      `SELECT p.product_id AS id, MAX(p.product_name) AS name,
              MAX(NULLIF(cp.name,'')) AS catalog_name,
              ${withShort ? "MAX(NULLIF(cp.short_name,'')) AS short_name," : "NULL AS short_name,"}
              ${withImg ? "MAX(p.image_url) AS image_url," : "NULL AS image_url,"}
              COUNT(DISTINCT p.video_id)::int AS videos,
              SUM(p.imp) AS imp, SUM(p.clicks) AS clicks,
              SUM(COALESCE(p.gmv,0)) AS gmv, SUM(p.units) AS units
       FROM creative.video_product_day p
       LEFT JOIN creative.video_meta m ON m.video_id = p.video_id
       LEFT JOIN creative.catalog_products cp ON cp.product_id = p.product_id
       WHERE p.date >= $1::date AND p.date <= $2::date
         ${cls === "all" ? "" : "AND COALESCE(m.account_class,'affiliate') = $3"}
       GROUP BY p.product_id
       ORDER BY SUM(COALESCE(p.gmv,0)) DESC, COUNT(DISTINCT p.video_id) DESC`,
      cls === "all" ? [startDate, endDate] : [startDate, endDate, cls]
    );
    return NextResponse.json({ products: r.rows });
  } catch (e) {
    const msg = e instanceof Error ? e.message : "products failed";
    const missing = /relation .* does not exist/i.test(msg);
    return NextResponse.json({
      products: [],
      note: missing ? "run migration 045_creative_video_product.sql (dev + prod)" : msg,
    });
  }
}
