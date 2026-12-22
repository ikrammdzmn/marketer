-- 049_ttam_campaign_name.sql — campaign display name on the TTAM day cache.
-- Source: campaign/get (classic campaigns) via syncTtamDaily.
-- Nullable + fail-open: readers and writers tolerate pre-049 DBs.
-- Owner runs dev + prod in Neon SQL Editor. Never edit after apply; next = 050+.

ALTER TABLE gmv.ttam_hourly_campaign
  ADD COLUMN IF NOT EXISTS campaign_name TEXT;
