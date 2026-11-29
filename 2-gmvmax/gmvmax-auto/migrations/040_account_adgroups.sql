-- 040_account_adgroups.sql — ENABLE ad groups of one campaign, per TikTok identity.
-- Feeds the /accounts ad-group drill (budget + dayparting per account).
-- Grain: one row per ad group. Rewrite-on-revise (nightly + manual Sync).
-- Owner runs on dev + prod. Never edit after apply; next = 041+.
CREATE TABLE IF NOT EXISTS creative.account_adgroups (
  adgroup_id TEXT PRIMARY KEY,
  campaign_id TEXT NOT NULL,
  identity_id TEXT NOT NULL DEFAULT '',
  adgroup_name TEXT NOT NULL DEFAULT '',
  status TEXT NOT NULL DEFAULT '',
  budget NUMERIC,
  budget_mode TEXT NOT NULL DEFAULT '',
  dayparting_raw TEXT NOT NULL DEFAULT '',
  dayparting_label TEXT NOT NULL DEFAULT '',
  synced_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);
CREATE INDEX IF NOT EXISTS account_adgroups_identity_idx ON creative.account_adgroups (identity_id);
CREATE INDEX IF NOT EXISTS account_adgroups_campaign_idx ON creative.account_adgroups (campaign_id);
