-- 044_account_past_names.sql — manual past-name/username record per account.
-- Free text, format "old name (@olduser); ..." (format A). Display-only; totals
-- never read this column. Owner runs on dev + prod. Never edit after apply; next = 045+.
ALTER TABLE creative.accounts ADD COLUMN IF NOT EXISTS past_names TEXT NOT NULL DEFAULT '';
