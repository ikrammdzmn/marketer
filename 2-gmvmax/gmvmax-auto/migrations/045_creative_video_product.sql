-- 045_creative_video_product.sql — per-product rows per video-day.
-- Source: GET /analytics/202509/shop_videos/{id}/products/performance
-- (products[] carries id/name/product_impressions/product_clicks/gmv/units_sold).
-- The listing's products[] is incomplete (primary product only), so THIS table
-- is the authority for "which products are attached to a creative".
-- Grain = (video_id, date, product_id); full snapshot per video-day (writers
-- upsert the returned set, then delete rows that disappeared).
-- Owner runs dev + prod. Never edit after apply; next = 046+.

CREATE TABLE IF NOT EXISTS creative.video_product_day (
  video_id TEXT NOT NULL,
  date DATE NOT NULL,
  product_id TEXT NOT NULL,
  product_name TEXT,
  imp BIGINT,
  clicks BIGINT,
  gmv NUMERIC(14,2),
  units INT,
  synced_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  PRIMARY KEY (video_id, date, product_id)
);
CREATE INDEX IF NOT EXISTS video_product_day_product_idx
  ON creative.video_product_day (product_id, date);
