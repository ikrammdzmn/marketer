-- 050_auction_ad_day.sql — auction (Ads Manager) ad-day rows keyed to Post ID.
-- Source: report/integrated/get AUCTION_AD (ad_id x stat_time_day) + ad/get
-- (tiktok_item_id; ad-name URL tail as fallback). Grain = (ad_id, date),
-- rewrite-on-revise. Engagement/delivery only: TikTok rejects GMV/orders/ROI
-- at this grain. The Ads tab joins this by item_id to line boosts up beside
-- organic and Product GMV Max per creative; rows without a Post ID stay
-- unattributed (never guessed onto a creative).
-- Owner runs dev + prod. Never edit after apply; next = 051+.

CREATE TABLE IF NOT EXISTS creative.auction_ad_day (
  ad_id TEXT NOT NULL,
  date DATE NOT NULL,
  item_id TEXT,
  campaign_id TEXT,
  adgroup_id TEXT,
  ad_name TEXT,
  spend NUMERIC(14,2) NOT NULL DEFAULT 0,
  impressions BIGINT NOT NULL DEFAULT 0,
  clicks BIGINT NOT NULL DEFAULT 0,
  video_watched_6s BIGINT NOT NULL DEFAULT 0,
  likes BIGINT NOT NULL DEFAULT 0,
  shares BIGINT NOT NULL DEFAULT 0,
  follows BIGINT NOT NULL DEFAULT 0,
  profile_visits BIGINT NOT NULL DEFAULT 0,
  synced_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  PRIMARY KEY (ad_id, date)
);
CREATE INDEX IF NOT EXISTS auction_ad_day_item_idx
  ON creative.auction_ad_day (item_id, date);
CREATE INDEX IF NOT EXISTS auction_ad_day_date_idx
  ON creative.auction_ad_day (date);
