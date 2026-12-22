import { NextResponse } from "next/server";
import { syncAuctionAdDay } from "@/lib/auction-ad";
import { alertCronFailure } from "@/lib/cron-alert";

export const dynamic = "force-dynamic";

const cleanEnv = (v: string | undefined) =>
  (v ?? "").trim().replace(/^["']|["']$/g, "");

// GET /api/cron/auction-ad-sync?shopNumber=1&startDate=&endDate=
// Auction ad-day cache writer (Post ID attribution for the Ads tab).
// Default = last 2 days (today + yesterday, absorbs restatements); max 7d
// per run (Hobby 60s). Pinged hourly by .github/workflows/hourly-sync.yml.
export async function GET(request: Request) {
  const secret = cleanEnv(process.env.CRON_SECRET);
  if (!secret) return NextResponse.json({ error: "CRON_SECRET missing" }, { status: 500 });
  if (request.headers.get("authorization") !== `Bearer ${secret}`) {
    return NextResponse.json({ error: "unauthorized" }, { status: 401 });
  }
  const { searchParams } = new URL(request.url);
  const shopNumber = searchParams.get("shopNumber") ?? "1";
  const today = new Date().toLocaleDateString("en-CA", { timeZone: "Asia/Kuala_Lumpur" });
  const endDate = searchParams.get("endDate") ?? today;
  const startDate = searchParams.get("startDate") ??
    new Date(Date.parse(endDate) - 86400000).toISOString().slice(0, 10);
  const okDate = (d: string) => /^\d{4}-\d{2}-\d{2}$/.test(d);
  const days = Math.round((Date.parse(endDate) - Date.parse(startDate)) / 86400000) + 1;
  if (!okDate(startDate) || !okDate(endDate) || days < 1 || days > 7) {
    return NextResponse.json({ error: "range must be 1-7 days (YYYY-MM-DD)" }, { status: 400 });
  }
  try {
    return NextResponse.json({ ok: true, ...(await syncAuctionAdDay(shopNumber, startDate, endDate)) });
  } catch (e) {
    const message = e instanceof Error ? e.message : "auction-ad sync failed";
    console.error("[auction-ad-sync]", message);
    await alertCronFailure("auction-ad-sync", message);
    return NextResponse.json({ ok: false, error: message }, { status: 500 });
  }
}
