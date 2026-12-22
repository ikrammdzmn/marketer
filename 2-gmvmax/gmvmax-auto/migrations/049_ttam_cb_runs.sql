-- 049: creative boost calculator history.
-- One row per saved calculation: inputs (3-day table), params, outputs and
-- the boost-session snapshot at save time. Read-only vs TikTok; this table
-- only records what the calculator showed.
-- Owner runs dev+prod. All identifiers schema-qualified.

CREATE TABLE IF NOT EXISTS ttam.cb_runs (
  id             BIGSERIAL   PRIMARY KEY,
  campaign_id    TEXT        NOT NULL,
  campaign_name  TEXT,
  inputs         JSONB       NOT NULL,   -- [{date, revenue, baseCost, boostCost}]
  params         JSONB       NOT NULL,   -- {targetRoi, budgetPerCreative, currentActive, currentBoostBudget}
  outputs        JSONB       NOT NULL,   -- computeBoost() result (incl. guidance)
  boost_snapshot JSONB,                 -- live boost sessions at save time
  created_by     TEXT,
  created_at     TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS cb_runs_campaign_idx
  ON ttam.cb_runs (campaign_id, created_at DESC);
