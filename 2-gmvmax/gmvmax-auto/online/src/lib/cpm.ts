import { query } from "./db";
import { getAdsCredentials } from "./ads-credentials";
import { SHOPS } from "./shops";

// CPM measurement module (server-only). CPM = Spend / Impressions * 1000.
// Bands are calibrated from the account's own export quartiles (repo rule:
// never theory). Daily delivery is cached in ttam.cpm_daily (rewrite-on-
// revise) so calibration and history never need a full API re-pull.

const BASE_URL = "https://business-api.tiktok.com";
const API_VERSION = "v1.3";

export type CpmLevel = "campaign" | "adgroup" | "ad";

export const CPM_LEVELS: CpmLevel[] = ["campaign", "adgroup", "ad"];
export const CPM_LEVEL_LABEL: Record<CpmLevel, string> = {
  campaign: "Campaign",
  adgroup: "Ad group",
  ad: "Creative",
};

const ID_DIM: Record<CpmLevel, string> = { campaign: "campaign_id", adgroup: "adgroup_id", ad: "ad_id" };
const NAME_METRIC: Record<CpmLevel, string> = {
  campaign: "campaign_name",
  adgroup: "adgroup_name",
  ad: "ad_name",
};
const DATA_LEVEL: Record<CpmLevel, string> = {
  campaign: "AUCTION_CAMPAIGN",
  adgroup: "AUCTION_ADGROUP",
  ad: "AUCTION_AD",
};

// Calibration cohort floor (entities below this are CPM noise) and the
// lighter floor for the daily measure table.
export const BAND_MIN_IMPRESSIONS = 10000;
const MEASURE_MIN_IMPRESSIONS = 1000;

export const MIGRATION_HINT =
  "CPM tables missing - run migrations/048_ttam_cpm.sql (owner runs dev+prod)";

export function isCpmLevel(v: unknown): v is CpmLevel {
  return v === "campaign" || v === "adgroup" || v === "ad";
}

// ---- MYT date helpers (day buckets are MYT, never UTC) ----
export function todayMyt(date = new Date()): string {
  const myt = new Date(date.getTime() + 8 * 3600 * 1000);
  return myt.toISOString().slice(0, 10);
}
export function addDays(dateStr: string, delta: number): string {
  const t = Date.parse(dateStr + "T00:00:00Z") + delta * 86400000;
  return new Date(t).toISOString().slice(0, 10);
}
export function daysBetween(start: string, end: string): number {
  return Math.round((Date.parse(end + "T00:00:00Z") - Date.parse(start + "T00:00:00Z")) / 86400000) + 1;
}
// Last `days` complete days (yesterday backwards) - today is partial.
export function closedRange(days: number): { start: string; end: string } {
  const end = addDays(todayMyt(), -1);
  return { start: addDays(end, -(days - 1)), end };
}

function isDateStr(v: unknown): v is string {
  return typeof v === "string" && /^\d{4}-\d{2}-\d{2}$/.test(v);
}

// ---- Quartiles (linear interpolation, same method as the calibration pull) ----
export function quartiles(values: number[]): { n: number; p25: number; p50: number; p75: number } | null {
  if (!values.length) return null;
  const s = [...values].sort((a, b) => a - b);
  const q = (p: number) => {
    const i = (s.length - 1) * p;
    const lo = Math.floor(i);
    const hi = Math.ceil(i);
    return +(s[lo] + (s[hi] - s[lo]) * (i - lo)).toFixed(2);
  };
  return { n: s.length, p25: q(0.25), p50: q(0.5), p75: q(0.75) };
}

export type CpmStatus = "good" | "average" | "bad" | "none";
export function classifyCpm(cpm: number, band: { p25: number; p75: number } | null | undefined): CpmStatus {
  if (!band || !Number.isFinite(cpm)) return "none";
  if (cpm <= Number(band.p25)) return "good";
  if (cpm >= Number(band.p75)) return "bad";
  return "average";
}

// ---- API pull + cache ----
type PullRow = {
  entity_id: string;
  campaign_id: string | null;
  name: string | null;
  date: string;
  spend: number;
  impressions: number;
  objective: string | null;
};

async function fetchReport(level: CpmLevel, start: string, end: string, token: string): Promise<PullRow[]> {
  const advertiserId = SHOPS["1"]?.advertiserId ?? "";
  if (!advertiserId) throw new Error("shop 1 advertiser id missing");
  const metrics = ["spend", "impressions", NAME_METRIC[level]];
  if (level === "campaign") metrics.push("objective_type");
  else metrics.push("campaign_id");
  const rows: PullRow[] = [];
  let page = 1;
  while (true) {
    const params = new URLSearchParams({
      advertiser_id: advertiserId,
      report_type: "BASIC",
      data_level: DATA_LEVEL[level],
      dimensions: JSON.stringify(["stat_time_day", ID_DIM[level]]),
      metrics: JSON.stringify(metrics),
      start_date: start,
      end_date: end,
      page: String(page),
      page_size: "1000",
    });
    const res = await fetch(
      `${BASE_URL}/open_api/${API_VERSION}/report/integrated/get/?${params.toString()}`,
      { headers: { "Access-Token": token, "Content-Type": "application/json" } }
    );
    const body = await res.json();
    if (body.code !== 0) throw new Error(`integrated/get code=${body.code}: ${body.message ?? ""}`);
    for (const item of body.data?.list ?? []) {
      const m = item.metrics ?? {};
      const entityId = String(item.dimensions?.[ID_DIM[level]] ?? "");
      if (!entityId) continue;
      rows.push({
        entity_id: entityId,
        campaign_id:
          level === "campaign"
            ? entityId
            : String(m.campaign_id ?? "") || null,
        name: m[NAME_METRIC[level]] != null ? String(m[NAME_METRIC[level]]) : null,
        date: String(item.dimensions?.stat_time_day ?? "").slice(0, 10),
        spend: parseFloat(m.spend ?? 0) || 0,
        impressions: parseFloat(m.impressions ?? 0) || 0,
        objective: level === "campaign" && m.objective_type ? String(m.objective_type) : null,
      });
    }
    const total = body.data?.page_info?.total_page ?? 1;
    if (page >= total) break;
    page++;
    await new Promise((r) => setTimeout(r, 400));
  }
  return rows;
}

async function upsertDaily(level: CpmLevel, rows: PullRow[], objectiveOf: (r: PullRow) => string | null) {
  const CHUNK = 500; // 9 params/row -> 4500 params, under the pg limit
  for (let i = 0; i < rows.length; i += CHUNK) {
    const chunk = rows.slice(i, i + CHUNK);
    const values: string[] = [];
    const params: unknown[] = [];
    chunk.forEach((r, j) => {
      const b = j * 8; // 8 params per row (updated_at is literal now())
      // Explicit casts: Postgres does not infer parameter types for rows
      // after the first in a multi-row VALUES (42P18 on $9).
      values.push(
        `($${b + 1}::text,$${b + 2}::text,$${b + 3}::text,$${b + 4}::text,$${b + 5}::text,$${b + 6}::date,$${b + 7}::numeric,$${b + 8}::bigint,now())`
      );
      params.push(level, r.entity_id, r.campaign_id, r.name, objectiveOf(r), r.date, r.spend, r.impressions);
    });
    await query(
      `INSERT INTO ttam.cpm_daily (level, entity_id, campaign_id, entity_name, objective, date, spend, impressions, updated_at)
       VALUES ${values.join(",")}
       ON CONFLICT (level, entity_id, date) DO UPDATE SET
         campaign_id = EXCLUDED.campaign_id,
         entity_name = EXCLUDED.entity_name,
         objective   = EXCLUDED.objective,
         spend       = EXCLUDED.spend,
         impressions = EXCLUDED.impressions,
         updated_at  = now()`,
      params
    );
  }
}

// Pull one slice (<= 30 days) from TikTok and cache it. Campaign-level rows
// carry the objective; lower levels inherit it from their campaign.
export async function syncCpmSlice(level: CpmLevel, start: string, end: string) {
  if (!isCpmLevel(level)) throw new Error("bad level");
  if (!isDateStr(start) || !isDateStr(end)) throw new Error("dates must be YYYY-MM-DD");
  if (start > end) throw new Error("start after end");
  if (daysBetween(start, end) > 30) throw new Error("max 30 days per sync slice");
  if (end > addDays(todayMyt(), -1)) throw new Error("only complete days (end <= yesterday MYT)");
  const advertiserId = SHOPS["1"]?.advertiserId ?? "";
  const cred = await getAdsCredentials(advertiserId);
  if (!cred) throw new Error(`no ads credentials for advertiser ${advertiserId}`);
  const objective = new Map<string, string>();
  // Campaign slice first: it carries objective_type for every level's rows.
  const campRows = await fetchReport("campaign", start, end, cred.access_token);
  for (const r of campRows) if (r.objective) objective.set(r.campaign_id ?? r.entity_id, r.objective);
  const rows = level === "campaign" ? campRows : await fetchReport(level, start, end, cred.access_token);
  await upsertDaily(level, rows, (r) => (r.objective ?? (r.campaign_id ? objective.get(r.campaign_id) ?? null : null)));
  return { level, start, end, rows: rows.length, campaigns: objective.size };
}

// ---- Measure ----
export type CpmBand = {
  objective: string; n: number; p25: number; p50: number; p75: number;
  window_start: string; window_end: string; calibrated_at: string;
};
export type CpmMeasureRow = {
  entityId: string; name: string; campaignId: string | null; objective: string | null;
  spend: number; impressions: number; cpm: number;
  status: CpmStatus;
};

export async function getCpmMeasure(level: CpmLevel, days: number) {
  const range = closedRange(Math.min(Math.max(days, 1), 90));
  try {
    const agg = await query(
      `SELECT entity_id,
              campaign_id,
              max(entity_name) AS entity_name,
              max(objective)   AS objective,
              sum(spend)::float8        AS spend,
              sum(impressions)::float8  AS impressions
         FROM ttam.cpm_daily
        WHERE level = $1 AND date BETWEEN $2 AND $3
        GROUP BY entity_id, campaign_id
       HAVING sum(impressions) > 0`,
      [level, range.start, range.end]
    );
    const bands = await query(
      `SELECT DISTINCT ON (objective)
              objective, n, p25::float8 AS p25, p50::float8 AS p50, p75::float8 AS p75,
              window_start::text AS window_start, window_end::text AS window_end,
              calibrated_at::text AS calibrated_at
         FROM ttam.cpm_bands
        WHERE level = $1 AND active
        ORDER BY objective, calibrated_at DESC`,
      [level]
    );
    const cov = await query(
      `SELECT min(date)::text AS first_day, max(date)::text AS last_day,
              count(DISTINCT date)::int AS day_count, max(updated_at)::text AS last_sync
         FROM ttam.cpm_daily WHERE level = $1`,
      [level]
    );
    const bandList = bands.rows as CpmBand[];
    const bandByObj = new Map(bandList.map((b) => [b.objective, b]));
    let totalSpend = 0, totalImp = 0;
    const rows: CpmMeasureRow[] = [];
    for (const r of agg.rows) {
      const spend = Number(r.spend) || 0;
      const imp = Number(r.impressions) || 0;
      totalSpend += spend; totalImp += imp;
      if (imp < MEASURE_MIN_IMPRESSIONS) continue;
      const cpm = +((spend / imp) * 1000).toFixed(2);
      const objective = r.objective ?? null;
      rows.push({
        entityId: r.entity_id,
        campaignId: r.campaign_id ?? null,
        name: r.entity_name ?? r.entity_id,
        objective,
        spend: +spend.toFixed(2),
        impressions: imp,
        cpm,
        status: classifyCpm(cpm, objective ? bandByObj.get(objective) : null),
      });
    }
    rows.sort((a, b) => b.spend - a.spend);
    return {
      needsMigration: false,
      level,
      range,
      accountAvgCpm: totalImp > 0 ? +((totalSpend / totalImp) * 1000).toFixed(2) : null,
      rows,
      bands: bandList,
      coverage: cov.rows[0] ?? null,
    };
  } catch (e) {
    if ((e as { code?: string }).code === "42P01") {
      return { needsMigration: true, hint: MIGRATION_HINT, level, range, accountAvgCpm: null, rows: [], bands: [], coverage: null };
    }
    throw e;
  }
}

// ---- Calibration ----
export type CpmBandPreview = {
  objective: string; n: number; p25: number; p50: number; p75: number;
};

export async function previewCpmBands(level: CpmLevel, start: string, end: string) {
  if (!isDateStr(start) || !isDateStr(end) || start > end) throw new Error("bad range");
  if (daysBetween(start, end) > 366) throw new Error("range too long (max 366 days)");
  const r = await query(
    `SELECT entity_id, campaign_id, max(objective) AS objective,
            sum(spend)::float8 AS spend, sum(impressions)::float8 AS impressions
       FROM ttam.cpm_daily
      WHERE level = $1 AND date BETWEEN $2 AND $3
      GROUP BY entity_id, campaign_id
     HAVING sum(impressions) >= $4`,
    [level, start, end, BAND_MIN_IMPRESSIONS]
  );
  const byObj = new Map<string, number[]>();
  for (const row of r.rows) {
    const imp = Number(row.impressions) || 0;
    if (imp <= 0) continue;
    const cpm = (Number(row.spend) / imp) * 1000;
    const objective = row.objective ?? "UNKNOWN";
    const list = byObj.get(objective) ?? [];
    list.push(cpm);
    byObj.set(objective, list);
  }
  const preview: CpmBandPreview[] = [];
  for (const [objective, vals] of byObj) {
    const q = quartiles(vals);
    if (q) preview.push({ objective, ...q });
  }
  preview.sort((a, b) => a.objective.localeCompare(b.objective));
  return { level, start, end, minImpressions: BAND_MIN_IMPRESSIONS, bands: preview };
}

export async function saveCpmBands(level: CpmLevel, start: string, end: string) {
  const preview = await previewCpmBands(level, start, end);
  const saved: CpmBandPreview[] = [];
  const skipped: CpmBandPreview[] = [];
  const runAt = new Date().toISOString(); // shared stamp: one history run per save
  for (const b of preview.bands) {
    if (b.n < 3) { skipped.push(b); continue; } // n<3 quartiles are noise
    const ins = await query(
      `INSERT INTO ttam.cpm_bands (level, objective, n, p25, p50, p75, window_start, window_end, calibrated_at, active)
       VALUES ($1::text,$2::text,$3::int,$4::numeric,$5::numeric,$6::numeric,$7::date,$8::date,$9::timestamptz,true) RETURNING id`,
      [level, b.objective, b.n, b.p25, b.p50, b.p75, start, end, runAt]
    );
    await query(
      `UPDATE ttam.cpm_bands SET active = false
        WHERE level = $1 AND objective = $2 AND active AND id <> $3`,
      [level, b.objective, ins.rows[0].id]
    );
    saved.push(b);
  }
  return { level, start, end, saved, skipped };
}

export async function getCpmBandHistory(level: CpmLevel, limit = 60) {
  const r = await query(
    `SELECT id, level, objective, n, p25::float8 AS p25, p50::float8 AS p50, p75::float8 AS p75,
            window_start::text AS window_start, window_end::text AS window_end,
            calibrated_at::text AS calibrated_at, active
       FROM ttam.cpm_bands
      WHERE level = $1
      ORDER BY calibrated_at DESC, objective
      LIMIT $2`,
    [level, Math.min(Math.max(limit, 1), 200)]
  );
  return r.rows;
}
