-- 046_creative_video_product_image.sql — product thumbnail for the Seller tab.
-- products/performance returns product_image.thumb_uri per product; store it
-- so row pills can show the real product picture (falls back to initials on
-- a dead/expired URL). Owner runs dev + prod. Never edit after apply; next = 047+.

ALTER TABLE creative.video_product_day
  ADD COLUMN IF NOT EXISTS image_url TEXT;
