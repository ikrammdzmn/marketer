-- 048: CPM measurement module.
-- ttam.cpm_daily = cached daily delivery rows per level (spend/impressions),
--                  rewrite-on-revise upsert (TikTok restates days).
-- ttam.cpm_bands = calibration runs (quartiles per level+objective).
--                  History kept forever; one active run per level+objective.
-- Owner runs dev+prod. All identifiers schema-qualified.

CREATE TABLE IF NOT EXISTS ttam.cpm_daily (
  level         TEXT         NOT NULL,              -- campaign | adgroup | ad
  entity_id     TEXT         NOT NULL,
  campaign_id   TEXT,
  entity_name   TEXT,
  objective     TEXT,
  date          DATE         NOT NULL,
  spend         NUMERIC(18,4) NOT NULL DEFAULT 0,
  impressions   BIGINT       NOT NULL DEFAULT 0,
  updated_at    TIMESTAMPTZ  NOT NULL DEFAULT now(),
  PRIMARY KEY (level, entity_id, date)
);

CREATE INDEX IF NOT EXISTS cpm_daily_date_idx ON ttam.cpm_daily (date);
CREATE INDEX IF NOT EXISTS cpm_daily_campaign_idx ON ttam.cpm_daily (campaign_id);

CREATE TABLE IF NOT EXISTS ttam.cpm_bands (
  id            BIGSERIAL    PRIMARY KEY,
  level         TEXT         NOT NULL,              -- campaign | adgroup | ad
  objective     TEXT         NOT NULL,              -- BRAND_CONSIDERATION | VIDEO_VIEWS | REACH | ENGAGEMENT | UNKNOWN
  n             INTEGER      NOT NULL,              -- qualified entities in the calibration cohort
  p25           NUMERIC(18,4) NOT NULL,             -- good line
  p50           NUMERIC(18,4) NOT NULL,             -- median
  p75           NUMERIC(18,4) NOT NULL,             -- bad line
  window_start  DATE         NOT NULL,
  window_end    DATE         NOT NULL,
  calibrated_at TIMESTAMPTZ  NOT NULL DEFAULT now(),
  active        BOOLEAN      NOT NULL DEFAULT true
);

CREATE INDEX IF NOT EXISTS cpm_bands_lookup_idx
  ON ttam.cpm_bands (level, objective, active, calibrated_at DESC);
