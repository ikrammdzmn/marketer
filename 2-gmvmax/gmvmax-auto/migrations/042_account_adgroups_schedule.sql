-- 042_account_adgroups_schedule.sql — booster schedule window per ad group (040/041 table).
-- Stored as TikTok returns them (UTC+0 text); the UI shows MYT. Booster rows only; base = ''.
-- Owner runs on dev + prod. Never edit after apply; next = 043+.
ALTER TABLE creative.account_adgroups ADD COLUMN IF NOT EXISTS schedule_start_utc TEXT NOT NULL DEFAULT '';
ALTER TABLE creative.account_adgroups ADD COLUMN IF NOT EXISTS schedule_end_utc TEXT NOT NULL DEFAULT '';
