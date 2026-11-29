import { NextResponse } from "next/server";
import { query } from "@/lib/db";
import { requireModule } from "@/lib/authz";

export const dynamic = "force-dynamic";

// GET /api/seller-creative/analysis
// Newest ready batch (superseded excluded) with each video's queue metrics and
// Codex analysis result. Read-only. Needs migration 043 (fails 503 without it).
export async function GET() {
  const access = await requireModule("seller-creative");
  if (!access.ok) return access.response;
  try {
    const b = await query(
      `SELECT batch_id FROM creative.analysis_queue
       WHERE batch_ready = true AND status <> 'superseded'
       GROUP BY batch_id ORDER BY MAX(created_at) DESC LIMIT 1`
    );
    const batchId: string | null = b.rows[0]?.batch_id ?? null;
    if (!batchId) return NextResponse.json({ batchId: null, items: [] });
    const r = await query(
      `SELECT q.queue_id, q.rank, q.video_id, q.creator_handle, q.seller_center_url,
              q.period_start::text AS period_start, q.period_end::text AS period_end,
              q.metrics AS queue_metrics, q.caption, q.posted_at::text AS posted_at,
              q.duration_s, q.products, q.status AS queue_status,
              r.status AS result_status, r.metrics AS result_metrics,
              r.segments, r.analysis, r.limitations, r.updated_at::text AS updated_at
       FROM creative.analysis_queue q
       LEFT JOIN creative.analysis_results r ON r.queue_id = q.queue_id
       WHERE q.batch_id = $1
       ORDER BY q.rank`,
      [batchId]
    );
    return NextResponse.json({ batchId, items: r.rows });
  } catch (e) {
    const msg = e instanceof Error ? e.message : "analysis failed";
    const missing = /relation .* does not exist/i.test(msg);
    return NextResponse.json(
      { error: missing ? "run migration 043_creative_analysis_queue.sql (dev + prod) first" : msg },
      { status: missing ? 503 : 500 }
    );
  }
}
