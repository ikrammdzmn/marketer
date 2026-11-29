-- 041_account_adgroups_campaign_name.sql — campaign name per ad group row (040 table).
-- Owner runs on dev + prod. Never edit after apply; next = 042+.
ALTER TABLE creative.account_adgroups ADD COLUMN IF NOT EXISTS campaign_name TEXT NOT NULL DEFAULT '';
