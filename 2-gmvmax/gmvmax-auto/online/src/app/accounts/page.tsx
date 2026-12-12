"use client";

import { useState, useRef, useEffect, Fragment } from "react";
import Link from "next/link";
import { toast } from "../toast";
import { ModuleRedirect } from "../module-gate";
import { groupLiveAccounts } from "./liveBoard";

// /accounts — TikTok account allowlist + SOP targets. Split out of the
// /creative Manage modal so the team edits here directly.
const LIVE_NOTE_PRESETS = ["Internal Acc", "External Acc", "AI", "Relive"];
function getStoredLiveNotes(): string[] {
  try {
    const raw = JSON.parse(localStorage.getItem("creative-live-note-customs") ?? "[]");
    return Array.isArray(raw) ? raw.map((s) => String(s)).filter(Boolean) : [];
  } catch { return []; }
}
// Dr. Samhan's Ads identity: no boosters shown for this account (owner call).
const DR_SAMHAN_IDENTITY = "fcba7163-a432-51da-bb40-8aa784dee21a";
// Display-only "@" prefix toggles (one per view, independent). Default ON.
function readAtFlag(key: string): boolean {
  try { const v = localStorage.getItem(key); return v === null ? true : v === "1"; } catch { return true; }
}
function writeAtFlag(key: string, on: boolean) {
  try { localStorage.setItem(key, on ? "1" : "0"); } catch { /* private mode */ }
}

export default function AccountsPage() {
  const [accounts, setAccounts] = useState<any[]>([]);
  const [adgroups, setAdgroups] = useState<any[]>([]);
  const [adgSyncedAt, setAdgSyncedAt] = useState<string | null>(null);
  const [adgSyncing, setAdgSyncing] = useState(false);
  const [openIds, setOpenIds] = useState<Record<string, boolean>>({});
  const [acctsMsg, setAcctsMsg] = useState("");
  const [targets, setTargets] = useState({ topN: "20", minImpr: "", maxCpm: "" });
  const [dragUid, setDragUid] = useState<number | null>(null);
  const [editing, setEditing] = useState(false);
  const [saving, setSaving] = useState(false);
  const [showExport, setShowExport] = useState(false);
  const [showAt, setShowAt] = useState<boolean>(() => readAtFlag("creative-acct-at-prefix"));
  const [showAtPreview, setShowAtPreview] = useState<boolean>(() => readAtFlag("creative-live-preview-at-prefix"));
  const [acctCols, setAcctCols] = useState<Record<string, boolean>>(() => {
    try { return { name: true, username: true, account_id: false, identity_id: false, note: true, active: true, live: true, live_note: true, past_names: false, top_affiliate: true, updated_at: true, row_num: true, adgroups: true, booster: true, ...JSON.parse(localStorage.getItem("creative-acct-cols-v2") ?? "{}") }; }
    catch { return { name: true, username: true, account_id: false, identity_id: false, note: true, active: true, live: true, live_note: true, past_names: false, top_affiliate: true, updated_at: true, row_num: true, adgroups: true, booster: true }; }
  });

  const authHeader = { "Authorization": `Bearer ${process.env.NEXT_PUBLIC_PRESET_WRITE_KEY ?? ""}` };
  const loadedRef = useRef(false);
  // Row identity must survive re-renders: a plain `let` counter resets on
  // every render, stamping every added row with the same _uid so editing one
  // edits all twins. A ref persists, so every row stays unique.
  const uidRef = useRef(1000);
  useEffect(() => {
    if (loadedRef.current) return;
    loadedRef.current = true;
    loadAll();
  }, []);

  function toggleAcctCol(k: string) {
    setAcctCols((p) => {
      const n = { ...p, [k]: !p[k] };
      try { localStorage.setItem("creative-acct-cols-v2", JSON.stringify(n)); } catch { /* private mode */ }
      return n;
    });
  }
  function withUid(rows: any[]) {
    return rows.map((r: any) => ({ ...r, _uid: uidRef.current++ }));
  }
  function patch(uid: number, p: any) {
    setAccounts(accounts.map((x) => (x._uid === uid ? { ...x, ...p } : x)));
  }
  function groupOf(a: any): "internal" | "top" | "inactive" {
    if (a.active === false) return "inactive";
    if (a.top_affiliate === true) return "top";
    return "internal";
  }
  function orderedGroups(): { key: string; title: string; rows: any[] }[] {
    const g = {
      internal: [] as any[], top: [] as any[], inactive: [] as any[],
    };
    accounts.forEach((a) => { g[groupOf(a)].push(a); });
    return [
      { key: "internal", title: "Internal Account", rows: g.internal },
      { key: "top", title: "Top Affiliate", rows: g.top },
      { key: "inactive", title: "Inactive", rows: g.inactive },
    ];
  }
  // Dropdown suggestions for Live note: 4 presets + values already used in
  // other rows + customs stashed in localStorage on previous saves. Typing a
  // brand-new value and saving promotes it to a suggestion next load.
  function liveNoteOptions(): string[] {
    const seen = new Set<string>(LIVE_NOTE_PRESETS);
    for (const a of accounts) {
      const v = String(a.live_note ?? "").trim();
      if (v) seen.add(v);
    }
    for (const v of getStoredLiveNotes()) seen.add(v.trim());
    return [...seen].filter(Boolean);
  }
  function moveRow(srcUid: number, dstUid: number, after: boolean) {
    if (srcUid === dstUid) return;
    const flat: any[] = [];
    orderedGroups().forEach((g) => { g.rows.forEach((r) => { flat.push(r); }); });
    const from = flat.findIndex((r) => r._uid === srcUid);
    const to = flat.findIndex((r) => r._uid === dstUid);
    if (from < 0 || to < 0) return;
    const [moving] = flat.splice(from, 1);
    let at = flat.findIndex((r) => r._uid === dstUid);
    if (after) at += 1;
    flat.splice(at, 0, moving);
    setAccounts(flat);
  }
  function fmtStamp(iso: any): string {
    if (!iso) return "–";
    const ms = Date.now() - new Date(String(iso)).getTime();
    if (!Number.isFinite(ms) || ms < 0) return "–";
    const m = Math.floor(ms / 60000);
    if (m < 1) return "just now";
    if (m < 60) return `${m}m ago`;
    const h = Math.floor(m / 60);
    if (h < 24) return `${h}h ago`;
    return `${Math.floor(h / 24)}d ago`;
  }
  function fmtNum(n: number): string {
    return Number.isFinite(n) ? n.toLocaleString("en-MY", { maximumFractionDigits: 2 }) : "–";
  }
  function fmtRM(n: number): string {
    return Number.isFinite(n) ? `RM ${fmtNum(n)}` : "–";
  }
  function budgetModeLabel(m: any): string {
    const v = String(m ?? "").toUpperCase();
    if (v === "BUDGET_MODE_DAY") return "Daily";
    if (v === "BUDGET_MODE_DYNAMIC_DAILY_BUDGET") return "Daily dynamic";
    if (v === "BUDGET_MODE_TOTAL") return "Lifetime";
    return v ? v : "—";
  }
  function budgetSums(list: any[]): { daily: number; lifetime: number } {
    let daily = 0, lifetime = 0;
    for (const g of list) {
      const b = Number(g.budget);
      if (!Number.isFinite(b)) continue;
      if (String(g.budget_mode ?? "").toUpperCase() === "BUDGET_MODE_TOTAL") lifetime += b;
      else daily += b;
    }
    return { daily, lifetime };
  }
  function adgroupsOf(identity: any, kind: "base" | "booster" = "base"): any[] {
    const id = String(identity ?? "").trim();
    if (!id) return [];
    return adgroups.filter((g) => String(g.identity_id ?? "") === id && (g.kind ?? "base") === kind);
  }
  // Booster schedule is stored UTC+0; show MYT (UTC+8). Ended = end time already passed.
  function parseUtc(utc: any): Date | null {
    const s = String(utc ?? "").trim();
    if (!s) return null;
    const d = new Date(s.replace(" ", "T") + "Z");
    return Number.isFinite(d.getTime()) ? d : null;
  }
  function fmtMyt(utc: any): string {
    const d = parseUtc(utc);
    if (!d) return "—";
    return d.toLocaleString("en-GB", { timeZone: "Asia/Kuala_Lumpur", day: "2-digit", month: "2-digit", hour: "2-digit", minute: "2-digit", hour12: false });
  }
  function scheduleLabel(g: any): string {
    const s = parseUtc(g.schedule_start_utc), e = parseUtc(g.schedule_end_utc);
    if (!s || !e) return "—";
    const mins = Math.round((e.getTime() - s.getTime()) / 60000);
    const dur = mins >= 60 ? `${Math.floor(mins / 60)}h ${mins % 60}m` : `${mins}m`;
    return `${fmtMyt(g.schedule_start_utc)} → ${fmtMyt(g.schedule_end_utc)} (${dur})`;
  }
  function isEnded(g: any): boolean {
    const e = parseUtc(g.schedule_end_utc);
    return !!e && e.getTime() < Date.now();
  }
  // Booster name points to a different account: an "affiliate" label, or an @handle
  // that isn't this account's username. Display-only flag; totals stay identity-based.
  function mislabelFlag(g: any, username: any): boolean {
    const name = String(g.adgroup_name ?? "");
    if (/affiliate/i.test(name)) return true;
    const own = String(username ?? "").trim().replace(/^@+/, "").toLowerCase();
    const handles = [...name.matchAll(/@([A-Za-z0-9_.]+)/g)].map((m) => m[1].toLowerCase());
    return handles.some((h) => h !== own);
  }
  function toggleOpen(key: string) {
    setOpenIds((p) => ({ ...p, [key]: !p[key] }));
  }
  function collectRows(): { rows: any[]; bad: number } {
    const flat: any[] = [];
    orderedGroups().forEach((g) => { g.rows.forEach((r) => { flat.push(r); }); });
    const rows: any[] = [];
    let bad = -1;
    flat.forEach((a, i) => {
      const name = String(a.name ?? "").trim();
      const username = String(a.username ?? "").trim().replace(/^@+/, "");
      const account_id = String(a.account_id ?? "").trim();
      const identity_id = String(a.identity_id ?? "").trim();
      const note = String(a.note ?? "").trim();
      const live_note = String(a.live_note ?? "");
      const past_names = String(a.past_names ?? "");
      if (!name && !username && !account_id && !identity_id && !note && !live_note.trim() && !past_names.trim()) return; // skip blank rows
      if (!name) { bad = i + 1; return; }
      rows.push({ name, username, account_id, identity_id, note, active: a.active !== false, live: a.live === true, live_note, past_names, top_affiliate: a.top_affiliate === true });
    });
    return { rows, bad };
  }

  async function loadAll() {
    setAcctsMsg("");
    try {
      const a = await fetch("/api/creative-accounts").then((r) => r.json());
      if (a.accounts) setAccounts(withUid(a.accounts));
      else { setAcctsMsg(a.error ?? "accounts failed"); toast(a.error ?? "accounts failed", "err"); }
      try {
        const g = await fetch("/api/account-adgroups").then((r) => r.json());
        if (Array.isArray(g.adgroups)) {
          setAdgroups(g.adgroups);
          setAdgSyncedAt(g.syncedAt ?? null);
        }
      } catch { /* drill stays empty pre-migration */ }
      const t = await fetch("/api/creative-targets").then((r) => r.json());
      if (!t.error) {
        setTargets({
          topN: String(t.topN ?? 20),
          minImpr: t.minImpr === null || t.minImpr === undefined ? "" : String(t.minImpr),
          maxCpm: t.maxCpm === null || t.maxCpm === undefined ? "" : String(t.maxCpm),
        });
      }
    } catch (e) {
      const m = e instanceof Error ? e.message : "load failed";
      setAcctsMsg(m);
      toast(m, "err");
    }
  }

  async function saveAll() {
    const { rows, bad } = collectRows();
    if (bad > 0) { const m = `Row ${bad} has details but no name — name is required.`; setAcctsMsg(m); toast(m, "err"); return; }
    setSaving(true);
    setAcctsMsg("Saving…");
    try {
      const r = await fetch("/api/creative-accounts", {
        method: "POST", headers: { "Content-Type": "application/json", ...authHeader },
        body: JSON.stringify({ accounts: rows }),
      });
      const body = await r.json();
      if (!r.ok) { const m = body.error ?? `HTTP ${r.status}`; setAcctsMsg(m); toast(m, "err"); return; }
      const t = await fetch("/api/creative-targets", {
        method: "POST", headers: { "Content-Type": "application/json", ...authHeader },
        body: JSON.stringify({
          topN: Number(targets.topN),
          minImpr: targets.minImpr.trim() === "" ? null : Number(targets.minImpr),
          maxCpm: targets.maxCpm.trim() === "" ? null : Number(targets.maxCpm),
        }),
      });
      const tbody = await t.json();
      if (!t.ok) { const m = `Accounts saved (${body.count}); targets failed: ${tbody.error ?? t.status}`; setAcctsMsg(m); toast(m, "err"); return; }
      const okMsg = `Saved ${body.count} accounts + targets.`;
      setAcctsMsg(okMsg);
      toast(okMsg);
      try {
        const customs = new Set<string>(getStoredLiveNotes());
        for (const r of rows) {
          const v = String(r.live_note ?? "").trim();
          if (v && !LIVE_NOTE_PRESETS.includes(v)) customs.add(v);
        }
        localStorage.setItem("creative-live-note-customs", JSON.stringify([...customs].slice(0, 50)));
      } catch { /* private mode */ }
      setEditing(false);
      loadAll();
    } finally {
      setSaving(false);
    }
  }

  async function syncAdgroups() {
    setAdgSyncing(true);
    try {
      const r = await fetch("/api/account-adgroups/sync", {
        method: "POST", headers: { ...authHeader },
      });
      const body = await r.json();
      if (!r.ok) { toast(body.error ?? `HTTP ${r.status}`, "err"); return; }
      toast(`Synced ${body.count} ad groups (${body.removed ?? 0} removed).`);
      loadAll();
    } catch (e) {
      toast(e instanceof Error ? e.message : "sync failed", "err");
    } finally {
      setAdgSyncing(false);
    }
  }

  function downloadJSON() {
    const { rows } = collectRows();
    const blob = new Blob([JSON.stringify(rows.map((a) => ({ ...a, accountId: a.account_id, identityId: a.identity_id, liveNote: a.live_note, topAffiliate: a.top_affiliate })), null, 2)], { type: "application/json" });
    const u = URL.createObjectURL(blob);
    const el = document.createElement("a");
    el.href = u; el.download = "accounts.json"; el.click();
    URL.revokeObjectURL(u);
  }

  function downloadCSV() {
    const { rows } = collectRows();
    const byName = new Map(accounts.map((a: any) => [String(a.name ?? "").trim(), a.updated_at ?? ""]));
    const q = (s: any) => `"${String(s ?? "").replace(/"/g, '""')}"`;
    const lines = ["Account name,Username,Past names,Account ID,Ads Identity ID,Note,Active,Live,Live note,Top affiliate,Last updated"];
    rows.forEach((a) => {
      lines.push([q(a.name), q(a.username), q(a.past_names ?? ""), q(a.account_id), q(a.identity_id), q(a.note),
        a.active ? "TRUE" : "FALSE", a.live ? "TRUE" : "FALSE", q(a.live_note ?? ""),
        a.top_affiliate ? "TRUE" : "FALSE",
        q(byName.get(a.name) ?? "")].join(","));
    });
    const blob = new Blob([lines.join("\n")], { type: "text/csv" });
    const u = URL.createObjectURL(blob);
    const el = document.createElement("a");
    el.href = u; el.download = "accounts.csv"; el.click();
    URL.revokeObjectURL(u);
  }

  return (
    <main className="mx-auto max-w-[1600px] px-4 py-4 text-sm">
      <ModuleRedirect module="accounts" />
      <div className="mb-3 flex flex-wrap items-center gap-2">
        <h2 className="text-lg font-semibold">Accounts</h2>
        <span className="flex-1" />
        {editing && <button onClick={() => { uidRef.current += 1; setAccounts([...accounts, { _uid: uidRef.current, name: "", username: "", account_id: "", identity_id: "", note: "", active: true, live: false, live_note: "", top_affiliate: false }]); }} className="rounded-lg border border-zinc-700 px-3 py-1.5 text-[13px] hover:bg-zinc-800">＋ Add account</button>}
        <button onClick={saveAll} disabled={saving} className="rounded-lg bg-emerald-700 px-3 py-1.5 text-[13px] hover:bg-emerald-600 disabled:opacity-50">{saving ? "Saving…" : "Save"}</button>
        <button onClick={syncAdgroups} disabled={adgSyncing} title="Pull ENABLE ad groups (base + booster) from TikTok into Neon" className="rounded-lg border border-zinc-700 px-3 py-1.5 text-[13px] hover:bg-zinc-800 disabled:opacity-50">{adgSyncing ? "Syncing…" : "Sync ad groups"}</button>
        <div className="relative">
          <button onClick={() => setShowExport((v) => !v)} className="rounded-lg border border-zinc-700 px-3 py-1.5 text-[13px] hover:bg-zinc-800">Export ▾</button>
          {showExport && (
            <div className="absolute right-0 z-10 mt-1 w-40 overflow-hidden rounded-lg border border-zinc-700 bg-zinc-900 shadow-lg">
              <button onClick={() => { setShowExport(false); downloadJSON(); }} className="block w-full px-3 py-2 text-left text-[13px] hover:bg-zinc-800">Download JSON</button>
              <button onClick={() => { setShowExport(false); downloadCSV(); }} className="block w-full px-3 py-2 text-left text-[13px] hover:bg-zinc-800">Download CSV</button>
            </div>
          )}
        </div>
        {editing
          ? <button onClick={() => { setEditing(false); loadAll(); }} disabled={saving} className="rounded-lg bg-amber-800 px-3 py-1.5 text-[13px] hover:bg-amber-700 disabled:opacity-50">Cancel</button>
          : <button onClick={() => setEditing(true)} disabled={saving} className="rounded-lg border border-zinc-700 px-3 py-1.5 text-[13px] hover:bg-zinc-800 disabled:opacity-50">Edit</button>}
      </div>
      <p className="mb-2 text-[12px] text-zinc-400">Names must match the Excel file exactly (username, account ID, identity ID and notes are display-only). Ticking Top/Active moves rows between groups live; drag ⠿ to reorder — Save keeps the shown order.</p>
      <datalist id="live-note-presets">
        {liveNoteOptions().map((v) => <option key={v} value={v} />)}
      </datalist>
      {acctsMsg && <p className="mb-1 text-[12px] text-zinc-400">{acctsMsg}</p>}
      {adgSyncedAt && <p className="mb-1 text-[12px] text-zinc-500">Ad groups synced {fmtStamp(adgSyncedAt)}.</p>}
      {(() => {
        const board = groupLiveAccounts(accounts);
        const preview = 6;
        return (
          <div className="mb-3 rounded-lg border border-zinc-800 px-3 py-2">
            <div className="mb-2 flex flex-wrap items-baseline gap-2">
              <span className="text-[13px] font-semibold">Live board ({board.total})</span>
              <span className="flex-1" />
              <button onClick={() => { const n = !showAtPreview; setShowAtPreview(n); writeAtFlag("creative-live-preview-at-prefix", n); }} title="Show @ before usernames in this preview" className={`rounded-full border px-2 py-0.5 text-[11px] ${showAtPreview ? "border-zinc-600 text-zinc-200" : "border-zinc-800 text-zinc-600 line-through"}`}>@</button>
              <Link href="/accounts/live" className="text-[12px] text-emerald-300 hover:underline">View full board →</Link>
            </div>
            <div className="grid grid-cols-2 gap-2 xl:grid-cols-4">
              {board.cols.map((c) => (
                <div key={c.key} className="overflow-hidden rounded-lg border border-zinc-800">
                  <div className="border-b border-zinc-800 bg-zinc-900/60 px-2 py-1 text-center text-[11px] font-semibold uppercase tracking-wide text-zinc-200">{c.title} ({c.rows.length})</div>
                  <ul className="divide-y divide-zinc-800/60">
                    {c.rows.length === 0 && <li className="px-2 py-1.5 text-[12px] text-zinc-600">—</li>}
                    {c.rows.slice(0, preview).map((a: any) => {
                      const dispUser = String(a.username ?? "").trim().replace(/^@+/, "");
                      return (
                      <li key={String(a.name)} title={dispUser ? `${a.name} (@${dispUser})` : String(a.name)} className="px-2 py-1.5">
                        <div className="truncate text-[12px] font-medium text-zinc-100">{a.name}</div>
                        {dispUser && <div className="truncate text-[11px] text-zinc-500">{showAtPreview ? `@${dispUser}` : dispUser}</div>}
                      </li>
                      );
                    })}
                    {c.rows.length > preview && (
                      <li className="px-2 py-1.5 text-[11px] text-zinc-500">
                        <Link href="/accounts/live" className="hover:underline">+{c.rows.length - preview} more →</Link>
                      </li>
                    )}
                  </ul>
                </div>
              ))}
            </div>
          </div>
        );
      })()}
      <div className="mb-2 rounded-lg border border-zinc-800 px-3 py-2 text-[12px]">
        <div className="mb-1 text-zinc-400">SOP targets (blank = auto from the loaded file)</div>
        {editing ? (
          <div className="flex flex-wrap gap-2">
            <label className="flex flex-col gap-1">Top-N
              <input type="number" min={5} max={50} step={1} value={targets.topN} onChange={(e) => setTargets({ ...targets, topN: e.target.value })} className="w-24 rounded bg-zinc-900 px-2 py-1" />
            </label>
            <label className="flex flex-col gap-1">Min impressions
              <input type="number" min={0} step={1} placeholder="auto" value={targets.minImpr} onChange={(e) => setTargets({ ...targets, minImpr: e.target.value })} className="w-28 rounded bg-zinc-900 px-2 py-1" />
            </label>
            <label className="flex flex-col gap-1">Max CPM (MYR)
              <input type="number" min={0} step={0.01} placeholder="auto" value={targets.maxCpm} onChange={(e) => setTargets({ ...targets, maxCpm: e.target.value })} className="w-28 rounded bg-zinc-900 px-2 py-1" />
            </label>
          </div>
        ) : (
          <div className="text-zinc-300">Top-N {targets.topN} · Min impressions {targets.minImpr === "" ? "auto" : targets.minImpr} · Max CPM {targets.maxCpm === "" ? "auto" : `MYR ${targets.maxCpm}`}</div>
        )}
      </div>
      <div className="mb-2 flex flex-wrap gap-1 text-[11px]">
        {[["row_num", "No."], ["name", "Name"], ["username", "@username"], ["past_names", "Past names"], ["account_id", "ID"], ["identity_id", "Ads Identity ID"], ["note", "Note"], ["active", "Active"], ["live", "Live"], ["live_note", "Live note"], ["top_affiliate", "Top"], ["updated_at", "Updated"], ["adgroups", "Ad groups"], ["booster", "Booster"]].map(([k, label]) => (
          <Fragment key={k}>
            <button onClick={() => toggleAcctCol(k)} className={`rounded-full border px-2 py-0.5 ${acctCols[k] ? "border-zinc-600 text-zinc-200" : "border-zinc-800 text-zinc-600 line-through"}`}>{label}</button>
            {k === "username" && <button onClick={() => { const n = !showAt; setShowAt(n); writeAtFlag("creative-acct-at-prefix", n); }} title="Show @ before usernames in the username column" className={`rounded-full border px-2 py-0.5 ${showAt ? "border-zinc-600 text-zinc-200" : "border-zinc-800 text-zinc-600 line-through"}`}>@</button>}
          </Fragment>
        ))}
      </div>
      {(() => {
        let n = 0;
        return orderedGroups().map((g) => (
          <div key={g.key} className="mb-2">
            <div className="mb-1 text-[13px] font-semibold">{g.title} ({g.rows.length})</div>
            <div className="overflow-x-auto rounded-lg border border-zinc-800">
              <table className="w-full text-[12px]">
                <thead><tr className="text-left text-[11px] text-zinc-500">
                  {acctCols.row_num && <th className="px-1 py-1 text-right" title="Row order — Save keeps the shown order">No.</th>}
                  {editing && <th className="px-1 py-1" />}
                  {acctCols.name && <th className="px-1 py-1" title="Must match the Excel file exactly">Name</th>}
                  {acctCols.username && <th className="px-1 py-1" title="Display-only">Username</th>}
                  {acctCols.past_names && <th className="px-1 py-1" title="Manual past name/username record, e.g. 'old name (@olduser); ...' — display-only, editable in Edit mode">Past names</th>}
                  {acctCols.account_id && <th className="px-1 py-1" title="TikTok account ID — display-only">Account ID</th>}
                  {acctCols.identity_id && <th className="px-1 py-1" title="Ads identity ID — display-only">Ads Identity ID</th>}
                  {acctCols.note && <th className="px-1 py-1" title="Display-only">Note</th>}
                  {acctCols.active && <th className="px-2 py-1" title="Unticked rows group under Inactive">Active</th>}
                  {acctCols.live && <th className="px-2 py-1" title="Shows 🔴 LIVE marker">Live</th>}
                  {acctCols.live_note && <th className="px-1 py-1" title="Only for Live accounts — hidden but preserved when Live is unticked">Live note</th>}
                  {acctCols.top_affiliate && <th className="px-2 py-1" title="Ticked rows group under Top Affiliate">Top</th>}
                  {acctCols.updated_at && <th className="px-2 py-1" title="Last save that changed this row">Updated</th>}
                  {acctCols.adgroups && <th className="px-2 py-1" title="ENABLE base ad groups under this account's identity (CI - LIVE - BASE + LIVE BOOSTER RT). Daily budgets summed; lifetime shown separately.">Ad groups · budget</th>}
                  {acctCols.booster && <th className="px-2 py-1" title="ENABLE boosters (CI - LIVE BOOSTER) under this account's identity, including ended ones (greyed). Dr. Samhan excluded.">Booster · budget</th>}
                  {editing && <th className="px-1 py-1" />}
                </tr></thead>
                <tbody>
                  {g.rows.map((a: any) => {
                    n += 1;
                    return (
                      <Fragment key={a._uid}>
                      <tr className="border-t border-zinc-800"
                        onDragOver={editing ? (e) => e.preventDefault() : undefined}
                        onDrop={editing ? (e) => { e.preventDefault(); if (dragUid !== null) moveRow(dragUid, a._uid, true); setDragUid(null); } : undefined}>
                        {acctCols.row_num && <td className="w-8 px-1 py-1 text-right text-zinc-500">{n}.</td>}
                        {editing && <td className="w-8 px-1 py-1"><span draggable title="Drag to reorder" onDragStart={() => setDragUid(a._uid)} onDragEnd={() => setDragUid(null)} className="cursor-move text-zinc-500">⠿</span></td>}
                        {acctCols.name && <td className="px-1 py-1">{editing ? <input value={a.name ?? ""} title={a.name ?? ""} onChange={(e) => patch(a._uid, { name: e.target.value })} placeholder="Exact account name" className="w-56 rounded bg-zinc-900 px-1 py-0.5" /> : <span title={a.name ?? ""} className="font-medium">{a.name}</span>}</td>}
                        {acctCols.username && <td className="px-1 py-1">{editing ? <input value={a.username ?? ""} title={String(a.username ?? "").trim().replace(/^@+/, "")} onChange={(e) => patch(a._uid, { username: e.target.value })} placeholder="username or @username" className="w-44 rounded bg-zinc-900 px-1 py-0.5" /> : (() => { const dispUser = String(a.username ?? "").trim().replace(/^@+/, ""); return <span title={dispUser} className="text-zinc-400">{dispUser ? (showAt ? `@${dispUser}` : dispUser) : "—"}</span>; })()}</td>}
                        {acctCols.past_names && <td className="min-w-64 px-1 py-1">{editing ? <input value={a.past_names ?? ""} onChange={(e) => patch(a._uid, { past_names: e.target.value })} placeholder="e.g. Old Name (@olduser); Another (@user2)" className="w-64 rounded bg-zinc-900 px-1 py-0.5" /> : (a.past_names ? <span title={a.past_names ?? ""} className="block max-w-64 break-words text-zinc-500">{a.past_names}</span> : <span className="text-zinc-600">—</span>)}</td>}
                        {acctCols.account_id && <td className="px-1 py-1">{editing ? <input value={a.account_id ?? ""} title={a.account_id ?? ""} onChange={(e) => patch(a._uid, { account_id: e.target.value })} placeholder="ID (optional)" className="w-48 rounded bg-zinc-900 px-1 py-0.5 focus:w-64" /> : <span title={a.account_id ?? ""} className="break-all text-zinc-500">{a.account_id || "—"}</span>}</td>}
                        {acctCols.identity_id && <td className="px-1 py-1">{editing ? <input value={a.identity_id ?? ""} title={a.identity_id ?? ""} onChange={(e) => patch(a._uid, { identity_id: e.target.value })} placeholder="Identity ID (optional)" className="w-72 rounded bg-zinc-900 px-1 py-0.5 focus:w-96" /> : <span title={a.identity_id ?? ""} className="break-all text-zinc-500">{a.identity_id || "—"}</span>}</td>}
                        {acctCols.note && <td className="px-1 py-1">{editing ? <input value={a.note ?? ""} title={a.note ?? ""} onChange={(e) => patch(a._uid, { note: e.target.value })} placeholder="note (optional)" className="w-48 rounded bg-zinc-900 px-1 py-0.5" /> : <span title={a.note ?? ""} className="text-zinc-400">{a.note || "—"}</span>}</td>}
                        {acctCols.active && <td className="px-2 py-1 text-center">{editing ? <input type="checkbox" checked={a.active !== false} onChange={(e) => patch(a._uid, { active: e.target.checked })} /> : (a.active !== false ? <span className="text-emerald-400">✓</span> : <span className="text-zinc-600">—</span>)}</td>}
                        {acctCols.live && <td className="px-2 py-1 text-center">{editing ? <input type="checkbox" checked={a.live === true} onChange={(e) => patch(a._uid, { live: e.target.checked })} /> : (a.live === true ? <span>🔴</span> : <span className="text-zinc-600">—</span>)}</td>}
                        {acctCols.live_note && <td className="min-w-64 px-1 py-1">{editing ? <input value={a.live_note ?? ""} list="live-note-presets" disabled={a.live !== true} onChange={(e) => patch(a._uid, { live_note: e.target.value })} placeholder={a.live === true ? "pick or type live type" : "tick Live first"} title={a.live === true ? (a.live_note || "Pick Internal / External / AI / Relive, or type a new value") : "Tick Live to edit"} className="w-64 rounded bg-zinc-900 px-1 py-0.5 disabled:opacity-40" /> : (a.live === true ? <span title={a.live_note ?? ""} className="block max-w-64 break-words text-zinc-400">{a.live_note || "—"}</span> : <span className="text-zinc-600">—</span>)}</td>}
                        {acctCols.top_affiliate && <td className="px-2 py-1 text-center">{editing ? <input type="checkbox" checked={a.top_affiliate === true} onChange={(e) => patch(a._uid, { top_affiliate: e.target.checked })} /> : (a.top_affiliate === true ? <span className="text-amber-300">★</span> : <span className="text-zinc-600">—</span>)}</td>}
                        {acctCols.updated_at && <td className="whitespace-nowrap px-2 py-1 text-zinc-500">{fmtStamp(a.updated_at)}</td>}
                        {acctCols.adgroups && <td className="whitespace-nowrap px-2 py-1 text-[12px]">{(() => {
                          const id = String(a.identity_id ?? "").trim();
                          if (!id) return <span className="text-zinc-600">—</span>;
                          const list = adgroupsOf(id, "base");
                          if (!list.length) return <span className="text-zinc-600">—</span>;
                          const s = budgetSums(list);
                          const key = `a:${id}`;
                          return (
                            <button onClick={() => toggleOpen(key)} className="text-left hover:underline">
                              <span className="text-zinc-200">{list.length} ad group{list.length > 1 ? "s" : ""}</span>
                              <span className="text-zinc-500"> · </span>
                              <span className="text-amber-300">daily {fmtRM(s.daily)}</span>
                              {s.lifetime > 0 && <span className="text-zinc-500"> · lifetime {fmtRM(s.lifetime)}</span>}
                              <span className="text-zinc-500"> {openIds[key] ? "▾" : "▸"}</span>
                            </button>
                          );
                        })()}</td>}
                        {acctCols.booster && <td className="whitespace-nowrap px-2 py-1 text-[12px]">{(() => {
                          const id = String(a.identity_id ?? "").trim();
                          if (!id || id === DR_SAMHAN_IDENTITY) return <span className="text-zinc-600">—</span>;
                          const list = adgroupsOf(id, "booster");
                          if (!list.length) return <span className="text-zinc-600">—</span>;
                          const s = budgetSums(list);
                          const key = `b:${id}`;
                          return (
                            <button onClick={() => toggleOpen(key)} className="text-left hover:underline">
                              <span className="text-zinc-200">{list.length} booster{list.length > 1 ? "s" : ""}</span>
                              <span className="text-zinc-500"> · </span>
                              <span className="text-amber-300">daily {fmtRM(s.daily)}</span>
                              <span className="text-zinc-500"> {openIds[key] ? "▾" : "▸"}</span>
                            </button>
                          );
                        })()}</td>}
                        {editing && <td className="px-1 py-1"><button onClick={() => setAccounts(accounts.filter((x) => x._uid !== a._uid))} title="Remove" className="text-red-400 hover:text-red-300">✕</button></td>}
                      </tr>
                      {(() => {
                        const id = String(a.identity_id ?? "").trim();
                        const key = `a:${id}`;
                        if (!id || !openIds[key]) return null;
                        const list = adgroupsOf(id, "base");
                        if (!list.length) return null;
                        return (
                          <tr className="bg-zinc-900/40">
                            <td colSpan={20} className="px-3 py-2">
                              <table className="w-full text-[12px]">
                                <thead><tr className="text-left text-[11px] text-zinc-500">
                                  <th className="px-1 py-1">Campaign</th>
                                  <th className="px-1 py-1">Ad group name</th>
                                  <th className="px-1 py-1">Ad group ID</th>
                                  <th className="px-1 py-1 text-right">Budget</th>
                                  <th className="px-1 py-1">Budget type</th>
                                  <th className="px-1 py-1">Dayparting</th>
                                </tr></thead>
                                <tbody>
                                  {list.map((g: any) => (
                                    <tr key={g.adgroup_id} className="border-t border-zinc-800/60">
                                      <td className="px-1 py-1 text-zinc-400" title={g.campaign_id}>{g.campaign_name || g.campaign_id}</td>
                                      <td className="px-1 py-1" title={g.adgroup_name}>{g.adgroup_name}</td>
                                      <td className="px-1 py-1 text-zinc-500">{g.adgroup_id}</td>
                                      <td className="px-1 py-1 text-right">{g.budget === null || g.budget === undefined ? "—" : fmtRM(Number(g.budget))}</td>
                                      <td className="px-1 py-1 text-zinc-400">{budgetModeLabel(g.budget_mode)}</td>
                                      <td className="px-1 py-1 text-zinc-300">{g.dayparting_label || "—"}</td>
                                    </tr>
                                  ))}
                                </tbody>
                              </table>
                            </td>
                          </tr>
                        );
                      })()}
                      {(() => {
                        const id = String(a.identity_id ?? "").trim();
                        const key = `b:${id}`;
                        if (!id || id === DR_SAMHAN_IDENTITY || !openIds[key]) return null;
                        const list = adgroupsOf(id, "booster");
                        if (!list.length) return null;
                        return (
                          <tr className="bg-zinc-900/40">
                            <td colSpan={20} className="px-3 py-2">
                              <table className="w-full text-[12px]">
                                <thead><tr className="text-left text-[11px] text-zinc-500">
                                  <th className="px-1 py-1">Campaign</th>
                                  <th className="px-1 py-1">Ad group name</th>
                                  <th className="px-1 py-1">Ad group ID</th>
                                  <th className="px-1 py-1 text-right">Budget</th>
                                  <th className="px-1 py-1">Budget type</th>
                                  <th className="px-1 py-1">Schedule (MYT)</th>
                                </tr></thead>
                                <tbody>
                                  {list.map((g: any) => {
                                    const ended = isEnded(g);
                                    return (
                                      <tr key={g.adgroup_id} className={`border-t border-zinc-800/60 ${ended ? "text-zinc-600" : ""}`}>
                                        <td className="px-1 py-1 text-zinc-400" title={g.campaign_id}>{g.campaign_name || g.campaign_id}</td>
                                        <td className="px-1 py-1" title={g.adgroup_name}>{g.adgroup_name}{ended && <span className="ml-2 rounded bg-zinc-800 px-1 text-[10px] text-zinc-500">ended</span>}{mislabelFlag(g, a.username) && <span title="Name points to a different account" className="ml-2 rounded bg-amber-900/50 px-1 text-[10px] text-amber-300">⚠ name</span>}</td>
                                        <td className="px-1 py-1 text-zinc-500">{g.adgroup_id}</td>
                                        <td className="px-1 py-1 text-right">{g.budget === null || g.budget === undefined ? "—" : fmtRM(Number(g.budget))}</td>
                                        <td className="px-1 py-1 text-zinc-400">{budgetModeLabel(g.budget_mode)}</td>
                                        <td className="px-1 py-1 text-zinc-300">{scheduleLabel(g)}</td>
                                      </tr>
                                    );
                                  })}
                                </tbody>
                              </table>
                            </td>
                          </tr>
                        );
                      })()}
                      </Fragment>
                    );
                  })}
                </tbody>
              </table>
            </div>
          </div>
        ));
      })()}
    </main>
  );
}
