"use client";

import { useEffect, useState } from "react";
import { toast } from "../toast";

const LEVELS = [
  { id: "campaign", label: "Campaign" },
  { id: "adgroup", label: "Ad group" },
  { id: "ad", label: "Creative" },
] as const;
type Level = (typeof LEVELS)[number]["id"];

const cardCls = "bg-zinc-900 border border-zinc-800 rounded-xl p-3";
const thCls = "text-left text-xs uppercase tracking-wide text-zinc-400 font-medium px-2 py-2";
const tdCls = "px-2 py-2";
const numCls = "px-2 py-2 text-right tabular-nums";
const btnCls =
  "rounded-lg border border-zinc-700 px-3 py-1.5 text-sm hover:bg-zinc-800 disabled:opacity-40 disabled:cursor-not-allowed";
const btnPrimary =
  "rounded-lg bg-emerald-700 px-3 py-1.5 text-sm font-medium hover:bg-emerald-600 disabled:opacity-40 disabled:cursor-not-allowed";
const tabCls = (on: boolean) =>
  `rounded-lg px-3 py-1.5 text-sm border ${on ? "bg-zinc-100 text-zinc-900 border-zinc-100" : "border-zinc-700 text-zinc-300 hover:bg-zinc-800"}`;

const STATUS_PILL: Record<string, string> = {
  good: "bg-emerald-900/40 text-emerald-300 border-emerald-700",
  average: "bg-amber-900/40 text-amber-300 border-amber-700",
  bad: "bg-red-900/40 text-red-300 border-red-700",
  none: "bg-zinc-800 text-zinc-400 border-zinc-700",
};
const STATUS_LABEL: Record<string, string> = { good: "Good", average: "Average", bad: "Bad", none: "No band" };

function mytToday() {
  return new Date(Date.now() + 8 * 3600 * 1000).toISOString().slice(0, 10);
}
function addDays(dateStr: string, delta: number) {
  return new Date(Date.parse(dateStr + "T00:00:00Z") + delta * 86400000).toISOString().slice(0, 10);
}
function fmt(v: unknown) {
  const n = Number(v);
  return Number.isFinite(n) ? n.toFixed(2) : "—";
}
function objLabel(o: string) {
  return String(o || "UNKNOWN").replace(/_/g, " ");
}

export default function CpmPage() {
  const [level, setLevel] = useState<Level>("campaign");
  const [days, setDays] = useState(7);
  const [data, setData] = useState<any>(null);
  const [loading, setLoading] = useState(true);
  const [msg, setMsg] = useState<string | null>(null);

  const [busy, setBusy] = useState(false);
  const [syncInfo, setSyncInfo] = useState<string | null>(null);
  const [preview, setPreview] = useState<any[] | null>(null);
  const [previewRange, setPreviewRange] = useState<{ start: string; end: string } | null>(null);
  const [confirmSave, setConfirmSave] = useState(false);
  const [history, setHistory] = useState<any[]>([]);

  async function loadMeasure(lv: Level = level, d: number = days) {
    setLoading(true);
    try {
      const r = await fetch(`/api/cpm?level=${lv}&days=${d}`, { cache: "no-store" });
      const body = await r.json();
      if (!r.ok) throw new Error(body.error ?? "load failed");
      setData(body);
    } catch (e) {
      setData(null);
      setMsg(e instanceof Error ? e.message : "load failed");
    } finally {
      setLoading(false);
    }
  }

  async function loadHistory(lv: Level = level) {
    try {
      const r = await fetch(`/api/cpm/bands?level=${lv}`, { cache: "no-store" });
      const body = await r.json();
      setHistory(r.ok ? body.history ?? [] : []);
    } catch {
      setHistory([]);
    }
  }

  useEffect(() => {
    setPreview(null);
    setPreviewRange(null);
    setConfirmSave(false);
    loadMeasure();
    loadHistory();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [level, days]);

  // 90 complete days = three 30-day slices, sequential (Hobby 60s cap).
  async function sync90() {
    setBusy(true);
    setMsg(null);
    setSyncInfo(null);
    try {
      const end = addDays(mytToday(), -1);
      let start = addDays(end, -89);
      let i = 0;
      let total = 0;
      while (start <= end) {
        const sliceEnd = addDays(start, 29) > end ? end : addDays(start, 29);
        i += 1;
        setSyncInfo(`Syncing slice ${i}/3: ${start} → ${sliceEnd} …`);
        const r = await fetch("/api/cpm", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ action: "sync", level, start, end: sliceEnd }),
        });
        const body = await r.json();
        if (!r.ok) throw new Error(body.error ?? "sync failed");
        total += body.rows ?? 0;
        start = addDays(sliceEnd, 1);
      }
      setSyncInfo(`Synced ${total} daily rows (90 days, ${level}).`);
      toast("90-day sync done");
      await loadMeasure();
    } catch (e) {
      const m = e instanceof Error ? e.message : "sync failed";
      setMsg(m);
      toast(m, "err");
    } finally {
      setBusy(false);
    }
  }

  async function previewBands() {
    setBusy(true);
    setMsg(null);
    setConfirmSave(false);
    try {
      const end = addDays(mytToday(), -1);
      const start = addDays(end, -89);
      const r = await fetch("/api/cpm/bands", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ level, start, end, confirm: false }),
      });
      const body = await r.json();
      if (!r.ok) throw new Error(body.error ?? "preview failed");
      setPreview(body.bands ?? []);
      setPreviewRange({ start, end });
      if (!(body.bands ?? []).length) setMsg("No qualified entities in the last 90 days — sync first.");
    } catch (e) {
      const m = e instanceof Error ? e.message : "preview failed";
      setMsg(m);
      toast(m, "err");
    } finally {
      setBusy(false);
    }
  }

  async function saveBands() {
    if (!previewRange) return;
    setBusy(true);
    try {
      const r = await fetch("/api/cpm/bands", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ level, start: previewRange.start, end: previewRange.end, confirm: true }),
      });
      const body = await r.json();
      if (!r.ok) throw new Error(body.error ?? "save failed");
      const skipped = (body.skipped ?? []).length;
      toast(`Bands saved: ${(body.saved ?? []).length} objectives${skipped ? `, ${skipped} skipped (n<3)` : ""}`);
      setPreview(null);
      setPreviewRange(null);
      setConfirmSave(false);
      await loadMeasure();
      await loadHistory();
    } catch (e) {
      const m = e instanceof Error ? e.message : "save failed";
      toast(m, "err");
    } finally {
      setBusy(false);
    }
  }

  // Group history rows into calibration runs (shared calibrated_at per save).
  const runs: Array<{ at: string; rows: any[] }> = [];
  for (const h of history) {
    const at = String(h.calibrated_at);
    const last = runs[runs.length - 1];
    if (last && last.at === at) last.rows.push(h);
    else runs.push({ at, rows: [h] });
  }

  const rows: any[] = data?.rows ?? [];
  const accountsAvg = data?.accountAvgCpm;

  return (
    <main className="min-h-screen bg-zinc-950 text-zinc-100">
      <div className="mx-auto max-w-6xl px-4 py-6 space-y-4">
        <div>
          <h1 className="text-2xl font-semibold">CPM</h1>
          <p className="mt-1 text-sm text-zinc-400">
            Spend per 1,000 impressions. Bands (Good / Average / Bad) come from your own account quartiles, per objective and level.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          {LEVELS.map((l) => (
            <button key={l.id} type="button" className={tabCls(level === l.id)} onClick={() => setLevel(l.id)}>
              {l.label}
            </button>
          ))}
          <span className="mx-2 text-zinc-600">|</span>
          <span className="text-sm text-zinc-400">Measure window:</span>
          {[7, 14, 30].map((d) => (
            <button key={d} type="button" className={tabCls(days === d)} onClick={() => setDays(d)}>
              {d}d
            </button>
          ))}
        </div>

        {msg && (
          <div className="rounded-lg border border-red-800 bg-red-950/40 px-3 py-2 text-sm text-red-300">{msg}</div>
        )}

        <section className={cardCls}>
          <div className="flex flex-wrap items-baseline justify-between gap-2 px-2 pb-2">
            <div className="text-sm text-zinc-400">
              Account average CPM:{" "}
              <span className="text-lg font-semibold text-zinc-100">{accountsAvg != null ? `RM${fmt(accountsAvg)}` : "—"}</span>
            </div>
            <div className="text-xs text-zinc-500">
              {data?.coverage?.last_day
                ? `cached ${data.coverage.first_day} → ${data.coverage.last_day} (${data.coverage.day_count} days)`
                : "no cached rows yet"}
              {data?.range ? ` · showing ${data.range.start} → ${data.range.end}` : ""}
            </div>
          </div>

          {data?.needsMigration ? (
            <p className="px-2 py-4 text-sm text-amber-300">{data.hint}</p>
          ) : loading ? (
            <p className="px-2 py-4 text-sm text-zinc-400">Loading…</p>
          ) : rows.length === 0 ? (
            <p className="px-2 py-4 text-sm text-zinc-400">
              No cached delivery for this window. Use <b>Sync 90 days</b> below, then reload.
            </p>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-sm">
                <thead>
                  <tr className="border-b border-zinc-800">
                    <th className={thCls}>Entity</th>
                    <th className={thCls}>Objective</th>
                    <th className={thCls + " text-right"}>Spend</th>
                    <th className={thCls + " text-right"}>Impressions</th>
                    <th className={thCls + " text-right"}>CPM</th>
                    <th className={thCls}>Band</th>
                  </tr>
                </thead>
                <tbody>
                  {rows.slice(0, 25).map((r) => (
                    <tr key={r.entityId} className="border-b border-zinc-900/70">
                      <td className={tdCls + " max-w-[26rem] truncate"} title={r.name}>{r.name}</td>
                      <td className={tdCls + " text-zinc-400"}>{objLabel(r.objective)}</td>
                      <td className={numCls}>{fmt(r.spend)}</td>
                      <td className={numCls}>{Number(r.impressions).toLocaleString()}</td>
                      <td className={numCls}>{fmt(r.cpm)}</td>
                      <td className={tdCls}>
                        <span className={`inline-block rounded-full border px-2 py-0.5 text-xs ${STATUS_PILL[r.status] ?? STATUS_PILL.none}`}>
                          {STATUS_LABEL[r.status] ?? r.status}
                        </span>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
              {rows.length > 25 && (
                <p className="px-2 py-2 text-xs text-zinc-500">+{rows.length - 25} more rows (top 25 by spend shown)</p>
              )}
            </div>
          )}
        </section>

        <section className={cardCls}>
          <h2 className="px-2 text-base font-semibold">Calibrate bands</h2>
          <p className="px-2 pt-1 text-sm text-zinc-400">
            Uses the last 90 complete days (MYT). Sync → preview → confirm to save. Entities need ≥ 10,000 impressions in the window.
          </p>
          <div className="flex flex-wrap items-center gap-2 px-2 py-3">
            <button type="button" className={btnCls} disabled={busy} onClick={sync90}>
              {busy ? "Working…" : "Sync 90 days"}
            </button>
            <button type="button" className={btnCls} disabled={busy} onClick={previewBands}>
              Preview bands
            </button>
            {preview && preview.length > 0 && (
              <button type="button" className={btnPrimary} disabled={busy} onClick={() => (confirmSave ? saveBands() : setConfirmSave(true))}>
                {confirmSave ? "Confirm save" : "Save bands"}
              </button>
            )}
            {syncInfo && <span className="text-xs text-zinc-400">{syncInfo}</span>}
          </div>

          {preview && preview.length > 0 && (
            <div className="overflow-x-auto">
              <table className="w-full text-sm">
                <thead>
                  <tr className="border-b border-zinc-800">
                    <th className={thCls}>Objective</th>
                    <th className={thCls + " text-right"}>n</th>
                    <th className={thCls + " text-right"}>Good ≤ p25</th>
                    <th className={thCls + " text-right"}>Median</th>
                    <th className={thCls + " text-right"}>Bad ≥ p75</th>
                  </tr>
                </thead>
                <tbody>
                  {preview.map((b) => (
                    <tr key={b.objective} className="border-b border-zinc-900/70">
                      <td className={tdCls}>{objLabel(b.objective)}</td>
                      <td className={numCls}>{b.n}</td>
                      <td className={numCls}>{fmt(b.p25)}</td>
                      <td className={numCls}>{fmt(b.p50)}</td>
                      <td className={numCls}>{fmt(b.p75)}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </section>

        <section className={cardCls}>
          <h2 className="px-2 text-base font-semibold">Band history</h2>
          {runs.length === 0 ? (
            <p className="px-2 py-3 text-sm text-zinc-400">No calibration saved yet for this level.</p>
          ) : (
            <div className="divide-y divide-zinc-800">
              {runs.slice(0, 6).map((run) => (
                <div key={run.at} className="px-2 py-2 text-sm">
                  <div className="text-xs text-zinc-500">
                    {new Date(run.at).toLocaleString("en-MY", { timeZone: "Asia/Kuala_Lumpur" })} · window{" "}
                    {run.rows[0]?.window_start} → {run.rows[0]?.window_end}
                    {run.rows.some((r) => r.active) && (
                      <span className="ml-2 rounded-full border border-emerald-700 bg-emerald-900/40 px-2 py-0.5 text-emerald-300">active</span>
                    )}
                  </div>
                  <div className="mt-1 flex flex-wrap gap-x-4 gap-y-1">
                    {run.rows.map((r) => (
                      <span key={r.id} className="tabular-nums">
                        <span className="text-zinc-400">{objLabel(r.objective)}</span>{" "}
                        n={r.n} · {fmt(r.p25)} / {fmt(r.p50)} / {fmt(r.p75)}
                      </span>
                    ))}
                  </div>
                </div>
              ))}
            </div>
          )}
        </section>
      </div>
    </main>
  );
}
