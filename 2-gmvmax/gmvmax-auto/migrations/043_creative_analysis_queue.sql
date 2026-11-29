-- 043_creative_analysis_queue.sql — nightly top-5 creative-analysis queue + results.
-- Writer: local seller-queue.py (called at end of seller-backfill.py, or manual
-- `python seller-queue.py --days 30 --limit 5`). Reader/writer: Codex scheduled
-- task via seller-analysis-io.py (direct Neon, same .local_secrets.json path).
-- Queue rows are per nightly batch; results keyed by queue_id for resume
-- (reruns skip status=complete). IDs are TEXT (TikTok IDs exceed 2^53).
-- metrics JSONB carries ChatGPT contract fields; NULL = not yet available
-- (finish_rate_pct / used_in_ads come from Seller Center, never 0-filled).
-- Owner runs dev + prod. Never edit after apply; next = 044+.

CREATE TABLE IF NOT EXISTS creative.analysis_queue (
  queue_id TEXT NOT NULL PRIMARY KEY,
  batch_id TEXT NOT NULL,
  rank INT NOT NULL,
  shop_id TEXT NOT NULL DEFAULT '1',
  creator_handle TEXT,
  video_id TEXT NOT NULL,
  seller_center_url TEXT,
  period_start DATE NOT NULL,
  period_end DATE NOT NULL,
  timezone TEXT NOT NULL DEFAULT 'Asia/Kuala_Lumpur',
  metrics JSONB NOT NULL DEFAULT '{}'::jsonb,
  metrics_source TEXT NOT NULL DEFAULT 'neon:creative.video_day_organic 30d',
  synced_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  caption TEXT,
  posted_at TIMESTAMPTZ,
  duration_s INT,
  products TEXT,
  status TEXT NOT NULL DEFAULT 'pending',
  batch_ready BOOLEAN NOT NULL DEFAULT false,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);
CREATE INDEX IF NOT EXISTS analysis_queue_batch_idx
  ON creative.analysis_queue (batch_id);
CREATE INDEX IF NOT EXISTS analysis_queue_status_idx
  ON creative.analysis_queue (status);

CREATE TABLE IF NOT EXISTS creative.analysis_results (
  queue_id TEXT NOT NULL PRIMARY KEY REFERENCES creative.analysis_queue (queue_id),
  video_id TEXT NOT NULL,
  status TEXT NOT NULL DEFAULT 'complete',
  metrics JSONB NOT NULL DEFAULT '{}'::jsonb,
  segments JSONB NOT NULL DEFAULT '[]'::jsonb,
  analysis JSONB NOT NULL DEFAULT '{}'::jsonb,
  limitations TEXT,
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);
CREATE INDEX IF NOT EXISTS analysis_results_video_idx
  ON creative.analysis_results (video_id);
