"use client";

import { Fragment, useEffect, useRef, useState } from "react";
import Link from "next/link";
import { toast } from "../toast";
import { ModuleRedirect } from "../module-gate";
import DateRangePicker from "../DateRangePicker";
import { Hint } from "../hint";
import { rangeLabel } from "@/lib/ttam-scores";
import { AnalysisBadge, AnalysisBlock, analysisIndex } from "./analysis-block";

// /seller-creative — Creative Seller Center (port of the claude-system
// Creative Analisis dashboard). 5 tabs:
//   Seller = Shop Open API organic (NEW tables, this module pulls it).
//   Product = GMV Max video ads (served by /creative, same video IDs).
//   Live = live rooms (served by /shop-live).
//   Ads = Ads Manager boost rows (pending integrated-API pull).
//   Evergreen = month-bucket Top-5 by Untung (3 full months, Kuat auto).
// Rule: GMV Max reads ~13% higher than Seller Center for the same
// video/day — compare side-by-side, never sum.

type Tab = "seller" | "product" | "live" | "ads" | "evergreen";
const TAB_IDS: Tab[] = ["seller", "product", "live", "ads", "evergreen"];
// Deep link: /seller-creative#ads opens the Ads tab (unknown hash = seller).
function tabFromHash(): Tab {
  if (typeof window === "undefined") return "seller";
  const h = window.location.hash.replace(/^#/, "").toLowerCase();
  return (TAB_IDS as string[]).includes(h) ? (h as Tab) : "seller";
}

function Spin({ className = "h-3 w-3" }: { className?: string }) {
  return (
    <span className={`inline-block animate-spin rounded-full border border-zinc-500 border-t-transparent align-middle ${className}`} />
  );
}

function postedAge(v: unknown): string {
  if (!v) return "—";
  const d = new Date(String(v));
  if (Number.isNaN(d.getTime())) return "—";
  const today = new Date().toLocaleDateString("en-CA", { timeZone: "Asia/Kuala_Lumpur" });
  const p = d.toLocaleDateString("en-CA", { timeZone: "Asia/Kuala_Lumpur" });
  const n = Math.round((Date.parse(today) - Date.parse(p)) / 86400000);
  if (!n || n <= 0) return "—";
  return `${n - 1}d`;
}

// Catalog short label wins over the long TikTok name (047): short_name →
// catalog name → TikTok product_name → id.
function pShort(p: any): string {
  return String(p?.short_name || p?.catalog_name || p?.name || p?.id || "")
    .replace(/^NEW!!\s*/i, "")
    .trim();
}
function pFull(p: any): string {
  return String(p?.name || p?.id || "");
}

// Compact product badge: real thumbnail when the Shop CDN URL is alive,
// else an initial in a hashed colour (URLs are signed and can expire).
function ProductDot({ p }: { p: any }) {
  const [imgOk, setImgOk] = useState(true);
  const label = pShort(p);
  const ini = (label || "?").slice(0, 2).toUpperCase();
  const hue = [...String(p.id ?? label)].reduce((a, c) => a + c.charCodeAt(0), 0) % 360;
  const src = p.image_url ? String(p.image_url) : "";
  return (
    <span title={pFull(p) || label || String(p.id)} className="inline-block shrink-0">
      {src && imgOk ? (
        /* eslint-disable-next-line @next/next/no-img-element */
        <img
          src={src}
          alt=""
          onError={() => setImgOk(false)}
          loading="lazy"
          className="h-5 w-5 rounded-full object-cover ring-1 ring-zinc-900"
        />
      ) : (
        <span
          className="flex h-5 w-5 items-center justify-center rounded-full text-[8px] font-bold text-zinc-900 ring-1 ring-zinc-900"
          style={{ background: `hsl(${hue} 65% 70%)` }}
        >
          {ini}
        </span>
      )}
    </span>
  );
}

// Small dismissible filter chip (client-side filters).
function FilterChip({ label, onClear }: { label: string; onClear: () => void }) {
  return (
    <span className="inline-flex items-center gap-1 rounded-full border border-zinc-700 bg-zinc-900 px-2 py-0.5 text-zinc-300">
      {label}
      <button onClick={onClear} title="Clear filter" className="text-zinc-500 hover:text-zinc-200">×</button>
    </span>
  );
}

// Dependency-free sparkline (SVG polyline) for the ads row expand.
function Spark({ vals, w = 90, h = 16 }: { vals: number[]; w?: number; h?: number }) {
  if (vals.length < 2) return null;
  const max = Math.max(...vals), min = Math.min(...vals, 0), span = max - min || 1;
  const pts = vals.map((v, i) => `${(i / (vals.length - 1)) * w},${h - ((v - min) / span) * h}`).join(" ");
  return (
    <svg width={w} height={h} className="inline-block align-middle">
      <polyline points={pts} fill="none" stroke="currentColor" strokeWidth="1" />
    </svg>
  );
}

export default function SellerCreativePage() {
  const todayMYT = () => new Date().toLocaleDateString("en-CA", { timeZone: "Asia/Kuala_Lumpur" });
  const shiftMYT = (iso: string, k: number) =>
    new Date(Date.UTC(+iso.slice(0, 4), +iso.slice(5, 7) - 1, +iso.slice(8, 10)) + k * 86400000)
      .toISOString().slice(0, 10);
  const [tab, setTab] = useState<Tab>("seller");
  // Default = "Past 7 days" preset (today-7 → yesterday, 7 closed dates) —
  // Shop organic lags ~2d so today is usually empty.
  const [start, setStart] = useState(() => shiftMYT(todayMYT(), -7));
  const [end, setEnd] = useState(() => shiftMYT(todayMYT(), -1));
  const [rows, setRows] = useState<any[]>([]);
  const [totals, setTotals] = useState<any>(null);
  const [breakdown, setBreakdown] = useState<any[]>([]);
  const [topAccounts, setTopAccounts] = useState<Record<string, any>>({});
  const [ruleNote, setRuleNote] = useState("");
  const [split, setSplit] = useState<any>(null);
  const [statusF, setStatusF] = useState("all");
  const [msg, setMsg] = useState("");
  const [fetching, setFetching] = useState(false);
  const [syncing, setSyncing] = useState(false);
  const [probing, setProbing] = useState(false);
  const [probeOut, setProbeOut] = useState<any>(null);
  const [cls, setCls] = useState("all");
  const [product, setProduct] = useState("all");
  const [productOpts, setProductOpts] = useState<any[]>([]);
  const [search, setSearch] = useState("");
  const [searchOpen, setSearchOpen] = useState(false);
  const [moreOpen, setMoreOpen] = useState(false);
  const [prodOpen, setProdOpen] = useState(false);
  const [prodAll, setProdAll] = useState(false);
  const [adsData, setAdsData] = useState<any>(null);
  const [prevAds, setPrevAds] = useState<any>(null);
  const [adsView, setAdsView] = useState<"video" | "campaign">("video");
  const [adsLoading, setAdsLoading] = useState(false);
  const [adsKey, setAdsKey] = useState("");
  const [adsTick, setAdsTick] = useState(0);
  const [adsSort, setAdsSort] = useState("spend");
  const [adsChips, setAdsChips] = useState<string[]>([]);
  const [adsOpen, setAdsOpen] = useState<string | null>(null);
  const [adsTableOpen, setAdsTableOpen] = useState(true);
  const [auctionOpen, setAuctionOpen] = useState(true);
  const [auctionExpand, setAuctionExpand] = useState<string | null>(null);
  const [auctionAg, setAuctionAg] = useState<Record<string, any>>({});
  const [auctionAgLoading, setAuctionAgLoading] = useState<string | null>(null);
  const [sort, setSort] = useState("gmv");
  const [calOpen, setCalOpen] = useState(false);
  const [calPos, setCalPos] = useState<{ top: number; left: number } | null>(null);
  const rangeBtnRef = useRef<HTMLButtonElement | null>(null);
  // Fetch progress popup (same pattern as gmv-max: elapsed/ETA/10s stay/Cancel).
  const [fetchProg, setFetchProg] = useState<{ total: number; done: number; label: string; failed: string[]; startedAt: number; finishedAt?: number } | null>(null);
  const fetchCancelRef = useRef(false);
  const fetchCloseTimer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const clearProgClose = () => {
    if (fetchCloseTimer.current) { clearTimeout(fetchCloseTimer.current); fetchCloseTimer.current = null; }
  };
  const [fetchNow, setFetchNow] = useState(0);
  useEffect(() => {
    if (!fetchProg) return;
    setFetchNow(Date.now());
    const id = setInterval(() => setFetchNow(Date.now()), 500);
    return () => clearInterval(id);
  }, [fetchProg !== null]);
  useEffect(() => () => clearProgClose(), []);
  // DB-first auto-load on open (cheap Neon read, same as Fetch; TikTok
  // pull stays manual via Sync). Runs once with the default past-7d range.
  // Load once on open. Class/Product are applied to the loaded rows
  // client-side (like the status filter) so changing them never refetches;
  // Fetch rows is the explicit way to re-query with server filters.
  useEffect(() => {
    load();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);
  // Product picker options follow the range only (class is a client-side
  // filter on the loaded rows, so changing it must not trigger any fetch).
  useEffect(() => {
    fetch(`/api/seller-creative/products?startDate=${start}&endDate=${end}&accountClass=all`)
      .then((x) => x.json())
      .then((d) => {
        const list = Array.isArray(d.products) ? d.products : [];
        setProductOpts(list);
        setProduct((cur) => (cur === "all" || list.some((p: any) => p.id === cur) ? cur : "all"));
      })
      .catch(() => setProductOpts([]));
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [start, end]);
  // Organic-vs-ads comparison: load on tab open / range change, cache per
  // range. Class filter stays client-side (no refetch), like the Seller tab.
  useEffect(() => {
    if (tab !== "ads") return;
    const k = `${start}..${end}`;
    if (adsKey === k) return;
    let alive = true;
    setAdsLoading(true);
    // Previous equal-length range for deltas (best-effort, never blocks).
    const n = Math.max(1, Math.round((Date.parse(end) - Date.parse(start)) / 86400000) + 1);
    const pStart = shiftMYT(start, -n), pEnd = shiftMYT(end, -n);
    Promise.all([
      fetch(`/api/seller-creative/ads?startDate=${start}&endDate=${end}&limit=500`).then((x) => x.json()),
      fetch(`/api/seller-creative/ads?startDate=${pStart}&endDate=${pEnd}&limit=500`).then((x) => x.json()).catch(() => null),
    ])
      .then(([d, p]) => {
        if (!alive) return;
        setAdsData(d);
        setPrevAds(p && !p.error ? p : null);
        if (!d.error) setAdsKey(k);
      })
      .catch(() => {
        if (alive) setAdsData({ error: "ads comparison failed" });
      })
      .finally(() => {
        if (alive) setAdsLoading(false);
      });
    return () => {
      alive = false;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [tab, start, end, adsTick]);
  // Deep link #tab: read the hash after hydration (the SSR HTML is always the
  // seller tab, so reading it in useState would be a hydration mismatch) and
  // follow hashchange (pasted links, back/forward).
  useEffect(() => {
    const apply = () => setTab(tabFromHash());
    apply();
    window.addEventListener("hashchange", apply);
    return () => window.removeEventListener("hashchange", apply);
  }, []);
  // Keep the hash in step with the open tab so the URL is always shareable.
  // Skips its first run (mount), which would otherwise overwrite a deep link
  // with #seller before the mount effect applies it.
  const hashSynced = useRef(false);
  useEffect(() => {
    if (!hashSynced.current) { hashSynced.current = true; return; }
    if (window.location.hash.replace(/^#/, "") === tab) return;
    history.replaceState(null, "", `${window.location.pathname}${window.location.search}#${tab}`);
  }, [tab]);
  async function copyText(t: string) {
    try {
      await navigator.clipboard.writeText(t);
      toast("Post ID copied", "ok");
    } catch {
      try {
        const ta = document.createElement("textarea");
        ta.value = t;
        document.body.appendChild(ta);
        ta.select();
        document.execCommand("copy");
        ta.remove();
        toast("Post ID copied", "ok");
      } catch {
        toast("Copy failed", "err");
      }
    }
  }

  function finishProg(t0: number, total: number, okCount: number, failed: string[]) {
    const doneCount = okCount + failed.length;
    const elapsedDone = Math.max(0, Math.round((Date.now() - t0) / 1000));
    setFetchProg({ total, done: doneCount, label: `Done in ${elapsedDone}s`, failed: [...failed], startedAt: t0, finishedAt: Date.now() });
    clearProgClose();
    fetchCloseTimer.current = setTimeout(() => { setFetchProg(null); fetchCloseTimer.current = null; }, 10000);
  }

  async function load(ov?: { search?: string }) {
    if (fetching) return;
    const q = ov?.search ?? search;
    const ids = q.split(/[\s,;]+/).map((s) => s.trim()).filter(Boolean);
    setFetching(true);
    setMsg("");
    const t0 = Date.now();
    fetchCancelRef.current = false;
    clearProgClose();
    setFetchProg({ total: 1, done: 0, label: rangeLabel(start, end), failed: [], startedAt: t0 });
    try {
      const r = await fetch(
        `/api/seller-creative/overview?startDate=${start}&endDate=${end}&accountClass=${cls}&product=${encodeURIComponent(product === "all" ? "" : product)}&videoIds=${encodeURIComponent(ids.join(","))}&sort=${sort}&limit=100`
      ).then((x) => x.json());
      if (r.error) {
        setMsg(r.error);
        toast(r.error, "err");
        return;
      }
      setRows(r.rows ?? []);
      setTotals(r.totals ?? null);
      setBreakdown(r.breakdown ?? []);
      setTopAccounts(r.topAccounts ?? {});
      setRuleNote(r.rule?.note ?? "");
      setSplit(r.split ?? null);
      if ((r.rows ?? []).length === 0) setMsg(
        ids.length
          ? `No video matches ${ids.length > 1 ? `${ids.length} pasted post IDs` : `post ID ${ids[0]}`} in this range.`
          : product !== "all" || cls !== "all"
            ? "No video matches the current Class/Product filter in this range."
            : "No organic rows cached for this range yet — press Sync from Shop."
      );
      else setMsg(`${r.rows.length} videos.`);
      finishProg(t0, 1, 1, []);
    } catch (e) {
      const m = e instanceof Error ? e.message : "fetch failed";
      setMsg(m);
      toast(m, "err");
      finishProg(t0, 1, 0, [m.slice(0, 120)]);
    } finally {
      setFetching(false);
    }
  }

  async function postJSON(url: string, body: unknown): Promise<any> {
    const res = await fetch(url, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(body),
    });
    // Timeouts/proxies answer HTML — surface that instead of a parse error.
    const txt = await res.text();
    try {
      return JSON.parse(txt);
    } catch {
      throw new Error(`server answer not JSON (HTTP ${res.status}): ${txt.slice(0, 120)}`);
    }
  }

  async function sync() {
    if (syncing || fetching) return;
    setSyncing(true);
    try {
      const ma = /^(\d{4})-(\d{2})-(\d{2})/.exec(start);
      const mb = /^(\d{4})-(\d{2})-(\d{2})/.exec(end);
      if (!ma || !mb) {
        setMsg("Pick a valid date range first.");
        return;
      }
      const n = Math.round((Date.UTC(+mb[1], +mb[2] - 1, +mb[3]) - Date.UTC(+ma[1], +ma[2] - 1, +ma[3])) / 86400000) + 1;
      if (n <= 0 || n > 31) {
        setMsg("Range must be 1–31 days.");
        return;
      }
      // Server caps one POST at 7d (Hobby 60s). Organic days are heavy,
      // so chunk SINGLE days, listing only (imp fills separately below) —
      // newest-first so recent data lands even if aborted.
      const chunks: { s: string; e: string }[] = [];
      let ce = end;
      const addDays = (iso: string, k: number) =>
        new Date(Date.UTC(+iso.slice(0, 4), +iso.slice(5, 7) - 1, +iso.slice(8, 10)) + k * 86400000)
          .toISOString().slice(0, 10);
      while (ce >= start) {
        chunks.push({ s: ce, e: ce });
        ce = addDays(ce, -1);
        if (chunks.length > 31) break;
      }
      let vids = 0, dys = 0, okChunks = 0;
      const errs: string[] = [];
      const failed: string[] = [];
      const t0 = Date.now();
      fetchCancelRef.current = false;
      clearProgClose();
      setFetchProg({ total: chunks.length, done: 0, label: rangeLabel(chunks[0].s, chunks[0].e), failed: [], startedAt: t0 });
      for (let i = 0; i < chunks.length; i++) {
        if (fetchCancelRef.current) break;
        const ch = chunks[i];
        setMsg(chunks.length > 1 ? `Syncing from Shop… chunk ${i + 1}/${chunks.length} (${ch.s}–${ch.e})` : "Syncing from Shop…");
        setFetchProg({ total: chunks.length, done: i, label: rangeLabel(ch.s, ch.e), failed: [...failed], startedAt: t0 });
        try {
          const r = await postJSON("/api/seller-creative/sync", {
            shopNumber: "1", startDate: ch.s, endDate: ch.e, withImp: false,
          });
          if (r.error) {
            errs.push(`${ch.s}–${ch.e}: ${r.error}`);
            failed.push(ch.s);
            setFetchProg({ total: chunks.length, done: i + 1, label: rangeLabel(ch.s, ch.e), failed: [...failed], startedAt: t0 });
            continue;
          }
          vids += r.videos ?? 0;
          dys += r.days ?? 0;
          okChunks += 1;
        } catch (e) {
          errs.push(`${ch.s}–${ch.e}: ${e instanceof Error ? e.message : "failed"}`);
          failed.push(ch.s);
        }
        setFetchProg({ total: chunks.length, done: i + 1, label: rangeLabel(ch.s, ch.e), failed: [...failed], startedAt: t0 });
      }
      const okMsg = `Synced ${vids} video-days over ${dys}d${errs.length ? ` · ${errs.length} chunk(s) failed` : ""}.`;
      const firstErr = errs.length ? ` First error: ${errs[0].slice(0, 220)}` : "";
      const cancelled = fetchCancelRef.current;
      setMsg((cancelled ? "Cancelled: " : "") + okMsg + (errs.length ? firstErr : ""));
      toast((cancelled ? "Cancelled: " : "") + (errs.length ? `${okMsg}${firstErr}` : okMsg), errs.length || cancelled ? "err" : "ok");
      finishProg(t0, chunks.length, okChunks, failed);
      if (!errs.length && !cancelled) await load();
    } finally {
      setSyncing(false);
    }
  }

  async function fillImp(refresh = false) {
    if (syncing || fetching) return;
    const verb = refresh ? "Refreshing" : "Filling";
    setSyncing(true);
    try {
      const ma = /^(\d{4})-(\d{2})-(\d{2})/.exec(start);
      const mb = /^(\d{4})-(\d{2})-(\d{2})/.exec(end);
      if (!ma || !mb) {
        setMsg("Pick a valid date range first.");
        return;
      }
      const n = Math.round((Date.UTC(+mb[1], +mb[2] - 1, +mb[3]) - Date.UTC(+ma[1], +ma[2] - 1, +ma[3])) / 86400000) + 1;
      if (n <= 0 || n > 31) {
        setMsg("Range must be 1–31 days.");
        return;
      }
      const addDays = (iso: string, k: number) =>
        new Date(Date.UTC(+iso.slice(0, 4), +iso.slice(5, 7) - 1, +iso.slice(8, 10)) + k * 86400000)
          .toISOString().slice(0, 10);
      let total = 0;
      let okDays = 0;
      const failed: string[] = [];
      const t0 = Date.now();
      fetchCancelRef.current = false;
      clearProgClose();
      setFetchProg({ total: n, done: 0, label: `${verb} product views… ${n}d`, failed: [], startedAt: t0 });
      for (let i = n - 1; i >= 0; i--) {
        if (fetchCancelRef.current) break;
        const d = addDays(start, i);
        const doneDays = n - 1 - i;
        setFetchProg({ total: n, done: doneDays, label: `${verb} product views… ${d}`, failed: [...failed], startedAt: t0 });
        for (let round = 0; round < 8; round++) {
          if (fetchCancelRef.current) break;
          setMsg(`${verb} product views… ${d} (batch ${round + 1}, +${total} filled)`);
          try {
            const r = await postJSON("/api/seller-creative/imp", { shopNumber: "1", date: d, limit: 5, refresh });
            if (r.error) {
              setMsg(`Imp fill stopped: ${r.error}`);
              toast(r.error, "err");
              failed.push(d);
              finishProg(t0, n, okDays, failed);
              return;
            }
            total += r.filled ?? 0;
            if ((r.empty ?? 0) > 0 && (r.filled ?? 0) === 0) {
              setMsg(`Imp fill: ${r.empty} calls returned no values — field names unverified. Press Probe and paste impKeys/impSample.`);
              toast("Imp calls empty — paste probe impSample for mapping.", "err");
              failed.push(d);
              finishProg(t0, n, okDays, failed);
              return;
            }
            if ((r.remaining ?? 0) <= 0) break;
          } catch (e) {
            setMsg(`Imp fill stopped: ${e instanceof Error ? e.message : "failed"}`);
            toast("Imp fill stopped — retry to continue.", "err");
            failed.push(d);
            finishProg(t0, n, okDays, failed);
            return;
          }
        }
        if (fetchCancelRef.current) break;
        okDays += 1;
        setFetchProg({ total: n, done: doneDays + 1, label: `${verb} product views… ${d}`, failed: [...failed], startedAt: t0 });
      }
      const cancelled = fetchCancelRef.current;
      const okMsg = `${cancelled ? "Cancelled: " : ""}${refresh ? "Refreshed" : "Filled"} product views for ${total} video-days.`;
      setMsg(okMsg + (failed.length ? ` · ${failed.length} day(s) failed: ${failed.join(", ")}` : ""));
      toast(okMsg, failed.length || cancelled ? "err" : "ok");
      finishProg(t0, n, okDays, failed);
      if (!failed.length && !cancelled) await load();
    } finally {
      setSyncing(false);
    }
  }

  // Targeted per-video refresh: pulls that creative's organic days in the
  // current range, newest first, in server batches (never starved by the
  // day backlog). Same popup + cancel as Fill.
  async function refreshVideo(videoId: string) {
    if (syncing || fetching) return;
    setSyncing(true);
    const t0 = Date.now();
    fetchCancelRef.current = false;
    clearProgClose();
    setFetchProg({ total: 1, done: 0, label: `Refresh produk ${videoId}`, failed: [], startedAt: t0 });
    let done = 0, products = 0;
    const failed: string[] = [];
    try {
      for (let round = 0; round < 12; round++) {
        if (fetchCancelRef.current) break;
        try {
          const r = await postJSON("/api/seller-creative/imp", {
            shopNumber: "1", videoId, startDate: start, endDate: end, limit: 5,
          });
          if (r.error) { failed.push(r.error); break; }
          done += (r.filled ?? 0) + (r.empty ?? 0);
          products += r.products ?? 0;
          const remaining = Number(r.remaining ?? 0);
          setFetchProg({ total: done + remaining, done, label: `Refresh produk ${videoId} · +${products} produk`, failed: [...failed], startedAt: t0 });
          if (remaining <= 0) break;
        } catch (e) {
          failed.push(e instanceof Error ? e.message : "failed");
          break;
        }
      }
      const okMsg = `${fetchCancelRef.current ? "Cancelled: " : ""}Refreshed ${done} hari, ${products} baris produk.`;
      setMsg(okMsg + (failed.length ? ` · ${failed.length} gagal` : ""));
      toast(okMsg, failed.length ? "err" : "ok");
      finishProg(t0, Math.max(1, done), done, failed);
      if (!failed.length) await load();
    } finally {
      setSyncing(false);
    }
  }

  async function probe() {
    setProbing(true);
    setProbeOut(null);
    try {
      const r = await fetch(`/api/seller-creative/probe?shopNumber=1&date=${start}`).then((x) => x.json());
      setProbeOut(r);
      if (r.error) toast(r.error, "err");
    } catch (e) {
      setProbeOut({ error: e instanceof Error ? e.message : "probe failed" });
    } finally {
      setProbing(false);
    }
  }

  const f2 = (v: number) => (Number.isFinite(v) ? v.toFixed(2) : "—");
  const f0 = (v: number) => (Number.isFinite(v) ? Math.round(v).toLocaleString("en-MY") : "—");
  const [openId, setOpenId] = useState<string | null>(null);
  const [evData, setEvData] = useState<any>(null);
  const [evLoading, setEvLoading] = useState(false);
  useEffect(() => {
    if (tab !== "evergreen" || evData || evLoading) return;
    setEvLoading(true);
    fetch("/api/seller-creative/evergreen").then((x) => x.json()).then((d) => { setEvData(d); setEvLoading(false); }).catch(() => setEvLoading(false));
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [tab]);
  const tabs: [Tab, string][] = [
    ["seller", "Seller Center"],
    ["product", "Product GMV Max"],
    ["live", "Live"],
    ["ads", "Ads Manager"],
    ["evergreen", "Evergreen"],
  ];
  const [anData, setAnData] = useState<any>(null);
  const [top30, setTop30] = useState<any>(null);
  const anIndex = analysisIndex(anData);
  useEffect(() => {
    fetch("/api/seller-creative/analysis").then((x) => x.json()).then((d) => setAnData(d)).catch(() => setAnData({ items: [] }));
  }, []);
  useEffect(() => {
    const it = anData?.items?.[0];
    if (!it?.period_start || !it?.period_end) return;
    fetch(`/api/seller-creative/overview?startDate=${it.period_start}&endDate=${it.period_end}&accountClass=all&sort=gmv&limit=5`)
      .then((x) => x.json()).then((d) => { if (!d.error) setTop30(d); }).catch(() => {});
  }, [anData]);

  // Class/Product filter the loaded rows instantly (UI-only, no refetch) —
  // same feel as the status filter. The server params still ride along on the
  // next explicit Fetch rows, so totals there are exact.
  // Class filter is hierarchical: Affiliate includes Top Affiliate (a top is
  // still an affiliate); Inactive stays its own group. Exact class badges on
  // rows are unchanged.
  const rowCls = (r: any) => String(r.account_class ?? "affiliate");
  const clsMatch = (c: string) =>
    cls === "all" || (cls === "affiliate" ? c === "affiliate" || c === "top_affiliate" : c === cls);
  const uiRows: any[] = rows.filter((r: any) =>
    clsMatch(rowCls(r)) &&
    (product === "all" || (r.products ?? []).some((p: any) => String(p.id) === product))
  );
  const hasUiFilter = !!search.trim() || cls !== "all" || product !== "all";
  const topBase: any[] = statusF === "all" ? uiRows : uiRows.filter((r: any) => r.status === statusF);
  const num = (v: unknown) => Number(v ?? 0);
  const byGmv = [...topBase].filter((r: any) => num(r.gmv) > 0).sort((a: any, b: any) => num(b.gmv) - num(a.gmv));
  const curList = !hasUiFilter && top30 ? (top30.rows ?? []).slice(0, 5) : byGmv.slice(0, 5);
  const shownList = curList;
  const metricLabel = "Gross Revenue";
  const topGmvSum = curList.reduce((s: number, r: any) => s + num(r.gmv), 0);
  const totGmv = !search && top30 ? num(top30.totals?.gmv) : num(totals?.gmv);
  const sharePct = totGmv > 0 ? (topGmvSum / totGmv) * 100 : NaN;
  // Group benchmarks for Kenapa kuat (same filtered set as the list).
  const sOrd1kAvg = (() => { const v = topBase.filter((r: any) => Number(r.views) > 0).map((r: any) => Number(r.order_per_1k ?? NaN)).filter((x) => Number.isFinite(x)); return v.length ? v.reduce((a, b) => a + b, 0) / v.length : NaN; })();
  const sCtrAvg = (() => { const v = topBase.filter((r: any) => Number(r.views) > 0 && r.clicks !== null && r.clicks !== undefined).map((r: any) => (Number(r.clicks) / Number(r.views)) * 100).filter((x) => Number.isFinite(x)); return v.length ? v.reduce((a, b) => a + b, 0) / v.length : NaN; })();
  const ageD = (v: unknown): number | null => {
    if (!v) return null;
    const d = new Date(String(v));
    if (Number.isNaN(d.getTime())) return null;
    const today = new Date().toLocaleDateString("en-CA", { timeZone: "Asia/Kuala_Lumpur" });
    const p = d.toLocaleDateString("en-CA", { timeZone: "Asia/Kuala_Lumpur" });
    const n = Math.round((Date.parse(today) - Date.parse(p)) / 86400000);
    if (!n || n <= 0) return null;
    return n - 1;
  };
  // Doc-08 cutoffs: hook tiers from reference P25/P75 (loaded rows, ≥500 imp
  // where retention exists); ROI floor 8 ("jauh melepasi"); completion
  // setanding ±15%; endurance tinggalkan ≤28 / 29–37 / ≥38. Fixed win-signal
  // order: reply format, authority, ROI≥8, evergreen. Subtitle-only bullets
  // (voice start, beg-kuning timing, script density) stay absent by design.
  const linkTags = (cap: string) => {
    const parts = String(cap ?? "").split(/(#[\p{L}\p{N}_]+)/u);
    return parts.map((p, i) => /^#[\p{L}\p{N}_]+$/u.test(p)
      ? <a key={i} href={`https://www.tiktok.com/tag/${encodeURIComponent(p.slice(1))}`} target="_blank" rel="noreferrer" className="text-sky-300 hover:underline">{p}</a>
      : <span key={i}>{p}</span>);
  };

  return (
    <main className="mx-auto max-w-6xl px-4 py-4 text-sm">
      <ModuleRedirect module="seller-creative" />
      <h2 className="mb-1 text-lg font-semibold">Creative Seller Center</h2>
      <p className="mb-3 text-[12px] text-zinc-400">
        Organic video performance from TikTok Shop (views, GMV, orders per video per day).
        GMV Max reads ~13% higher for the same video/day — compare side-by-side, never summed.
      </p>
      <div className="mb-3 flex flex-wrap gap-1 rounded-xl border border-zinc-800 bg-zinc-900 p-1">
        {tabs.map(([t, label]) => (
          <button
            key={t}
            onClick={() => setTab(t)}
            className={`rounded-lg px-3 py-1.5 text-xs font-medium ${tab === t ? "bg-zinc-100 text-zinc-900" : "text-zinc-300 hover:bg-zinc-800"}`}
          >
            {label}
          </button>
        ))}
      </div>
      {/* Shared range picker: Seller, Ads and Evergreen all read start/end,
          so the control lives above the tab content instead of inside one. */}
      <div className="mb-2 flex flex-wrap items-center gap-2 text-[12px]">
        <button ref={rangeBtnRef} onClick={() => {
          if (!calOpen && rangeBtnRef.current) {
            const r = rangeBtnRef.current.getBoundingClientRect();
            setCalPos({ top: r.bottom + 8, left: r.left });
          }
          setCalOpen((v) => !v);
        }} className="rounded bg-zinc-900 px-2 py-1">{rangeLabel(start, end)} 📅</button>
        <span className="text-[11px] text-zinc-500">Julat dikongsi semua tab · Shop organic lags ~2d</span>
      </div>
      {calOpen && (
        <DateRangePicker
          from={start} to={end} pos={calPos}
          onApply={(f, t) => { setStart(f); setEnd(t); setCalOpen(false); }}
          onClose={() => setCalOpen(false)}
        />
      )}

      {tab === "seller" && (
        <>
          <div className="mb-2 grid grid-cols-2 gap-2 sm:grid-cols-5">
            {[["Views", f0(Number(totals?.views ?? NaN))], ["GMV", `MYR ${f2(Number(totals?.gmv ?? NaN))}`], ["Orders", f0(Number(totals?.orders ?? NaN))], ["Videos", f0(Number(totals?.videos ?? NaN))], ["Video menjual", f0(Number(totals?.selling ?? NaN))]].map(([k, v]) => (
              <div key={k} className="rounded-lg border border-zinc-800 bg-zinc-900 px-2 py-1.5">
                <div className="text-[10px] text-zinc-500">{k}</div>
                <div className="text-sm font-medium tabular-nums">{v}</div>
              </div>
            ))}
          </div>
          {breakdown.length > 0 && (
            <div className="mb-2 grid grid-cols-1 gap-2 sm:grid-cols-2 lg:grid-cols-4">
              {["internal", "top_affiliate", "affiliate", "inactive"].map((c) => {
                const b = breakdown.find((x: any) => x.cls === c);
                const top = topAccounts[c];
                return (
                  <div key={c} className="rounded-lg border border-zinc-800 bg-zinc-900/60 px-2 py-1.5 text-[12px]">
                    <div className="font-medium capitalize text-zinc-200">{c === "top_affiliate" ? "Top Affiliate" : c} · {f0(Number(b?.videos ?? 0))} videos · {f0(Number(b?.selling ?? 0))} menjual</div>
                    <div className="text-zinc-400 tabular-nums">{f0(Number(b?.views ?? 0))} views · MYR {f2(Number(b?.gmv ?? 0))} · {f0(Number(b?.orders ?? 0))} orders</div>
                    <div className="text-[11px] text-zinc-500">Top: {top?.username ?? "— (nama belum ada — tunggu metadata)"}</div>
                  </div>
                );
              })}
            </div>
          )}
          {/* Product-level census (045/046): aggregated server-side by
              /api/seller-creative/products, never summed from display rows
              (B117). Collapsed by default so the toolbar stays put. */}
          {productOpts.length > 0 && (
            <div className="mb-2 rounded-lg border border-zinc-800 bg-zinc-900/60 px-2 py-1.5 text-[12px]">
              <button onClick={() => setProdOpen((v) => !v)} aria-expanded={prodOpen} className="font-medium text-zinc-200">
                Per produk ({productOpts.length}) {prodOpen ? "▴" : "▾"}
                <span className="ml-2 font-normal text-zinc-500">GMV/imp setiap produk, bukan GMV video</span>
              </button>
              {prodOpen && (
                <div className="mt-1 grid grid-cols-1 gap-2 sm:grid-cols-2 lg:grid-cols-4">
                  {(prodAll ? productOpts : productOpts.slice(0, 8)).map((p: any) => (
                    <div key={p.id} className="rounded-lg border border-zinc-800 bg-zinc-900 px-2 py-1.5">
                      <div className="flex items-center gap-1">
                        <ProductDot p={p} />
                        <span className="truncate font-medium text-zinc-200" title={pFull(p)}>{pShort(p)}</span>
                      </div>
                      <div className="text-zinc-400 tabular-nums">{f0(num(p.videos))} videos · imp {p.imp === null || p.imp === undefined ? "—" : f0(num(p.imp))} · klik {p.clicks === null || p.clicks === undefined ? "—" : f0(num(p.clicks))}</div>
                      <div className="text-zinc-400 tabular-nums">MYR {f2(num(p.gmv))} · {p.units === null || p.units === undefined ? "—" : f0(num(p.units))} unit</div>
                    </div>
                  ))}
                  {!prodAll && productOpts.length > 8 && (
                    <button onClick={() => setProdAll(true)} className="rounded-lg border border-dashed border-zinc-700 px-2 py-1.5 text-zinc-400 hover:bg-zinc-800">
                      +{productOpts.length - 8} lagi ▾
                    </button>
                  )}
                </div>
              )}
            </div>
          )}
          <div className="mb-2 flex flex-wrap items-center gap-2 text-[12px]">
            <button onClick={sync} disabled={syncing || fetching} className="inline-flex items-center gap-2 rounded bg-emerald-700 px-3 py-1 hover:bg-emerald-600 disabled:opacity-50">
              {syncing ? (<><Spin className="h-3 w-3 border-white/60 border-t-transparent" />Syncing…</>) : "Sync from Shop"}
            </button>
            <button onClick={() => load()} disabled={fetching || syncing} title="Reload rows from DB" className="inline-flex items-center rounded border border-zinc-700 px-2.5 py-1 hover:bg-zinc-800 disabled:opacity-50">
              {fetching ? <Spin /> : "↻"}
            </button>
            <select value={product} onChange={(e) => setProduct(e.target.value)} title="Attached product (from products/performance; a video can carry several)" className="max-w-64 rounded bg-zinc-900 px-2 py-1">
              <option value="all">Product: All</option>
              {productOpts.map((p: any) => (
                <option key={p.id} value={p.id}>
                  {pShort(p).slice(0, 54)}{p.videos ? ` (${p.videos})` : ""}
                </option>
              ))}
            </select>
            {/* Post ID search: collapsed trigger; the multiline editor floats
                above the row so the toolbar never changes height. */}
            <div className="relative">
              <button
                onClick={() => setSearchOpen((v) => !v)}
                title="Search by post ID(s) — one per line, prefix ok"
                aria-expanded={searchOpen}
                className={`flex w-44 items-center gap-1 rounded bg-zinc-900 px-2 py-1 text-left font-mono text-[11px] ${search ? "text-zinc-200" : "text-zinc-500"}`}
              >
                <span className="truncate">{search ? search.split(/[\s,;]+/).filter(Boolean)[0] : "Post IDs…"}</span>
                {search.trim() && (
                  <span className="ml-auto shrink-0 text-[10px] text-zinc-500">{search.split(/[\s,;]+/).filter(Boolean).length} id</span>
                )}
              </button>
              {searchOpen && (
                <>
                  <div className="fixed inset-0 z-20" onClick={() => setSearchOpen(false)} />
                  <div className="absolute left-0 top-full z-30 mt-1 w-80 rounded-xl border border-zinc-700 bg-zinc-950 p-2 shadow-xl">
                    <textarea
                      autoFocus
                      value={search}
                      onChange={(e) => setSearch(e.target.value)}
                      onKeyDown={(e) => {
                        if (e.key === "Escape") setSearchOpen(false);
                        if (e.key === "Enter" && !e.shiftKey) { e.preventDefault(); setSearchOpen(false); load(); }
                      }}
                      rows={5}
                      placeholder={"Post IDs…\none per line (prefix ok)"}
                      className="w-full resize-y rounded bg-zinc-900 px-2 py-1 font-mono text-[11px]"
                    />
                    <div className="mt-1 flex items-center gap-2 text-[11px] text-zinc-500">
                      <span>{search.split(/[\s,;]+/).filter(Boolean).length} id</span>
                      <span className="flex-1" />
                      <button onClick={() => setSearch("")} className="rounded border border-zinc-700 px-2 py-0.5 hover:bg-zinc-800">Clear</button>
                      <button onClick={() => { setSearchOpen(false); load(); }} className="rounded bg-emerald-700 px-2 py-0.5 hover:bg-emerald-600">Search</button>
                    </div>
                  </div>
                </>
              )}
            </div>
            <select value={statusF} onChange={(e) => setStatusF(e.target.value)} title="Status verdict (phase 1 rule)" className="max-w-48 rounded bg-zinc-900 px-2 py-1">
              <option value="all">Status: Semua</option>
              <option value="Winner">Winner</option>
              <option value="Baik">Baik</option>
              <option value="Sampel kecil">Sampel kecil</option>
              <option value="Tiada jualan">Tiada jualan</option>
            </select>
            <button onClick={() => setMoreOpen((v) => !v)} aria-expanded={moreOpen} title="Data ops + debug" className={`rounded border px-3 py-1 hover:bg-zinc-800 ${moreOpen || cls !== "all" || sort !== "gmv" ? "border-zinc-500 text-zinc-200" : "border-zinc-700"}`}>
              More {moreOpen ? "▴" : "▾"}{(cls !== "all" || sort !== "gmv") ? " •" : ""}
            </button>
            <span className="text-zinc-500">{msg}</span>
            {moreOpen && (
              <div className="flex w-full flex-wrap items-center gap-2 border-t border-zinc-800 pt-2">
                <select value={cls} onChange={(e) => setCls(e.target.value)} title="Account class (from /accounts mapping)" className="max-w-48 rounded bg-zinc-900 px-2 py-1">
                  <option value="all">Class: All</option>
                  <option value="internal">Internal</option>
                  <option value="top_affiliate">Top Affiliate</option>
                  <option value="affiliate">Affiliate</option>
                  <option value="inactive">Inactive</option>
                </select>
                <select value={sort} onChange={(e) => setSort(e.target.value)} className="max-w-48 rounded bg-zinc-900 px-2 py-1">
                  <option value="gmv">Sort: GMV</option>
                  <option value="views">Sort: Views</option>
                  <option value="orders">Sort: Orders</option>
                </select>
                <button onClick={() => fillImp(false)} disabled={syncing || fetching} title="Fill product views/clicks + per-product rows for big and selling videos (slow TikTok leg, runs in small batches)" className="inline-flex items-center gap-2 rounded border border-zinc-700 px-3 py-1 hover:bg-zinc-800 disabled:opacity-50">
                  Fill product views
                </button>
                <button onClick={() => fillImp(true)} disabled={syncing || fetching} title="Re-pull product views older than 3 days (impressions keep growing after the first fill)" className="inline-flex items-center gap-2 rounded border border-zinc-700 px-3 py-1 hover:bg-zinc-800 disabled:opacity-50">
                  Refresh views
                </button>
                <button onClick={probe} disabled={probing} className="rounded-lg border border-zinc-700 px-3 py-1 hover:bg-zinc-800 disabled:opacity-50">
                  {probing ? "Probing…" : "Probe Shop API"}
                </button>
              </div>
            )}
          </div>
          {(cls !== "all" || product !== "all" || statusF !== "all") && (
            <div className="mb-2 flex flex-wrap items-center gap-1 text-[11px]">
              {cls !== "all" && <FilterChip label={`Class: ${cls === "top_affiliate" ? "Top Affiliate" : cls === "affiliate" ? "Affiliate (+Top)" : cls}`} onClear={() => setCls("all")} />}
              {product !== "all" && <FilterChip label={`Product: ${pShort(productOpts.find((x: any) => x.id === product) ?? { id: product }).slice(0, 32)}`} onClear={() => setProduct("all")} />}
              {statusF !== "all" && <FilterChip label={`Status: ${statusF}`} onClear={() => setStatusF("all")} />}
            </div>
          )}
          <p className="mb-2 text-[11px] text-zinc-500">Shop organic lags ~2d — today/yesterday usually return 0 rows. Probe shows <span className="font-mono">latestAvailable</span>; Sync that day or older.</p>
          {probeOut && (
            <pre className="mb-2 max-h-96 overflow-auto rounded-lg border border-zinc-800 bg-black/40 p-2 font-mono text-[11px] text-zinc-300">
              {JSON.stringify(probeOut, null, 2)}
            </pre>
          )}
          {(rows.length > 0 || top30) && (
          <div className="mb-3 rounded-xl border border-zinc-800 bg-zinc-950 p-3">
            <h3 className="font-medium text-zinc-100">Top 5 video: {metricLabel}</h3>
            <p className="mb-2 text-[11px] text-zinc-500">{top30 ? `Disusun ikut GMV 30 hari (${anData?.items?.[0]?.period_start ?? "—"} → ${anData?.items?.[0]?.period_end ?? "—"}) — tempoh sama dengan batch analisis.` : "Disusun ikut GMV dalam tempoh dipilih."} Tekan petak video untuk main + data.</p>
            <div className="space-y-2">
              {shownList.map((r: any, idx: number) => {
                const open = openId === r.video_id;
                const posted = String(r.posted_api ?? r.posted_from_id ?? "").slice(0, 10) || "—";
                const o1k = num(r.order_per_1k);
                const ctrV = Number(r.views) > 0 && r.clicks !== null && r.clicks !== undefined ? (Number(r.clicks) / Number(r.views)) * 100 : NaN;
                const age = ageD(r.posted_api ?? r.posted_from_id);
                const isReply = /^\s*replying to @/i.test(String(r.caption ?? ""));
                const isAuthority = /doktor|\bdr\b|pakar/i.test(String(r.caption ?? ""));
                const roiV = r.roi === null || r.roi === undefined ? NaN : Number(r.roi);
                const winSignals: string[] = [];
                if (isReply) winSignals.push("format balas komen (menjawab soalan penonton)");
                if (isAuthority) winSignals.push("penanda doktor (authority)");
                if (Number.isFinite(roiV) && roiV >= 8) winSignals.push(`ROI iklan ${roiV.toFixed(1)}, jauh melepasi pulang modal`);
                if (age !== null && age >= 60) winSignals.push(`masih menjual ${age} hari selepas post (evergreen)`);
                return (
                  <div key={r.video_id} onClick={() => setOpenId(open ? null : r.video_id)} className={`cursor-pointer rounded-xl border px-3 py-2 ${idx === 0 ? "border-amber-300/60 bg-amber-200/10" : "border-zinc-800 bg-zinc-900 hover:border-zinc-600"}`}>
                    <div className="flex items-center gap-3">
                      <span className={`flex h-7 w-7 shrink-0 items-center justify-center rounded-full text-xs font-bold ${idx === 0 ? "bg-amber-300 text-zinc-900" : "bg-orange-400/20 text-orange-200"}`}>{idx + 1}</span>
                      <button
                        onClick={(e) => { e.stopPropagation(); setOpenId(open ? null : r.video_id); }}
                        title={open ? "Close" : "Open video + data"}
                        className="h-10 w-10 shrink-0 overflow-hidden rounded-lg bg-zinc-800 hover:bg-zinc-700"
                      >
                        {open ? (
                          <span className="flex h-full w-full items-center justify-center text-xs text-zinc-300">✕</span>
                        ) : r.cover_url ? (
                          /* eslint-disable-next-line @next/next/no-img-element */
                          <img src={r.cover_url} alt="" className="h-full w-full object-cover" loading="lazy" />
                        ) : (
                          <span className="flex h-full w-full items-center justify-center text-zinc-400">▶</span>
                        )}
                      </button>
                      <div className="min-w-0 flex-1">
                        <div className="truncate font-medium text-zinc-100" title={r.caption ?? r.video_id}>{(r.caption ?? "").slice(0, 90) || r.video_id}</div>
                        <div className="flex items-center gap-1 font-mono text-[10px] text-zinc-600" title={r.video_id}>
                          <span>{r.video_id}</span>
                          <button onClick={(e) => { e.stopPropagation(); copyText(String(r.video_id)); }} title="Copy post ID" className="rounded px-0.5 text-zinc-400 hover:bg-zinc-800 hover:text-zinc-200">⧉</button>
                        </div>
                        <div className="text-[11px] text-zinc-500">{r.username ?? "—"} · dipost {posted}</div>
                      </div>
                      <span className={`hidden shrink-0 rounded-full px-2 py-0.5 text-[10px] font-medium sm:inline ${r.account_class === "internal" ? "bg-sky-900 text-sky-200" : r.account_class === "top_affiliate" ? "bg-amber-900 text-amber-200" : r.account_class === "inactive" ? "bg-zinc-900 text-zinc-500" : "bg-zinc-800 text-zinc-300"}`}>{r.account_class === "top_affiliate" ? "Top Affiliate" : r.account_class ?? "affiliate"}</span>
                      <span className={`hidden shrink-0 rounded-full px-2 py-0.5 text-[10px] font-medium sm:inline ${r.status === "Winner" ? "bg-emerald-900 text-emerald-200" : r.status === "Baik" ? "bg-sky-900 text-sky-200" : "bg-zinc-800 text-zinc-300"}`}>{r.status ?? "—"}</span>
                      <div className="hidden shrink-0 sm:block"><AnalysisBadge item={anIndex[String(r.video_id)]} /></div>
                      <div className="shrink-0 text-right tabular-nums">
                        <div className="text-[10px] text-zinc-500">GMV</div>
                        <div className="text-sm font-semibold text-zinc-100">RM{f0(num(r.gmv))}</div>
                      </div>
                      <div className="shrink-0 text-right tabular-nums">
                        <div className="text-[10px] text-zinc-500">Order</div>
                        <div className="text-sm font-semibold text-zinc-100">{f0(num(r.orders ?? r.sku_orders))}</div>
                      </div>
                      <div className="hidden shrink-0 text-right tabular-nums sm:block">
                        <div className="text-[10px] text-zinc-500">Views</div>
                        <div className="text-sm font-semibold text-zinc-100">{f0(num(r.views))}</div>
                      </div>
                    </div>
                    {open && (
                      <div onClick={(e) => e.stopPropagation()} className="mt-2 flex flex-col gap-2 rounded-lg bg-black/30 p-2 sm:flex-row">
                        <iframe
                          key={r.video_id}
                          src={`https://www.tiktok.com/player/v1/${r.video_id}?embed_from=oembed&music_info=1&description=1`}
                          className="aspect-[325/578] w-40 shrink-0 rounded-lg sm:w-48"
                          allow="accelerometer; autoplay; clipboard-write; encrypted-media; fullscreen; gyroscope; picture-in-picture; web-share"
                          allowFullScreen
                          loading="lazy"
                          title={`TikTok video ${r.video_id}`}
                        />
                        <div className="min-w-0 flex-1 text-[12px]">
                          <div className="rounded-lg bg-zinc-100 p-3 text-zinc-900">
                            <div className="flex items-center gap-2">
                              <span className="flex h-7 w-7 items-center justify-center rounded-full bg-red-100 font-bold text-red-500">{String(r.username ?? "?").slice(0, 1).toUpperCase()}</span>
                              <div>
                                <div className="font-medium">{r.username ?? "—"}</div>
                                <div className="text-[11px] text-zinc-500">@{r.username ?? "—"} · dipost {posted}</div>
                              </div>
                            </div>
                            <div className="mt-2 leading-relaxed">{linkTags(String(r.caption ?? r.video_id))}</div>
                          </div>
                          <div className="mt-2">
                            <div className="font-medium text-zinc-200">Kenapa kuat:<Hint text="Auto-ditulis daripada angka video ini lawan purata grup dalam julat ini. Bukan penilaian manusia." /></div>
                            <div className="mt-1 text-zinc-400">GMV RM{f0(num(r.gmv))} daripada {f0(num(r.orders))} order di Seller Center, menjual pada {r.days} hari.<Hint text="Jumlah jualan TikTok Shop dikaitkan kepada video ini dalam tempoh dipilih (organik + ads). GMV Max tidak ditambah — banding sebelah-sebelah." /></div>
                            <div className="text-zinc-400">Penonton mudah beli: {f2(o1k)} order setiap 1k tontonan (purata {f2(sOrd1kAvg)}).<Hint text={`Kadar beli = order ÷ tontonan × 1000. Purata ${topBase.filter((x: any) => Number(x.views) > 0).length} video dalam julat ini.`} /></div>
                            {Number.isFinite(ctrV) && <div className="text-zinc-400">Klik ke produk: CTR {ctrV.toFixed(1)}%{Number.isFinite(sCtrAvg) ? ` (purata ${f2(sCtrAvg)}%)` : ""}.<Hint text="Klik kad produk ÷ tontonan. Imp = paparan kad produk, bukan tontonan video." /></div>}
                            {r.in_gmvmax && <div className="text-zinc-400">Video ini juga ada dalam GMV Max: GMV RM{f0(num(r.gmvmax_gmv))}{Number(r.gmvmax_cost) > 0 ? ` daripada kos ads RM${f0(num(r.gmvmax_cost))}` : ""}.<Hint text="Ya = video ini juga menjual melalui iklan GMV Max dalam tempoh ini. Angka tidak dicampur." /></div>}
                          </div>
                          {winSignals.length > 0 && (
                            <div className="mt-2">
                              <div className="font-medium text-zinc-200">Kenapa boleh menang:<Hint text="Isyarat dalam susunan tetap: format balas komen, penanda doktor, ROI jauh melepasi, evergreen." /></div>
                              {winSignals.map((s, i) => <div key={i} className="text-zinc-400">Isyarat {i + 1}: {s}.</div>)}
                            </div>
                          )}
                          <AnalysisBlock item={anIndex[String(r.video_id)]} />
                          <div className="mt-2 text-[11px] text-zinc-500">Had: tak tonton visual (potongan, teks atas skrin, ekspresi). Kata-kata seperti "hook kuat" bermaksud angka tinggi, bukan penilaian kreatif.</div>
                          <div className="mt-2 grid grid-cols-2 gap-1 text-[11px] text-zinc-400">
                            <div>Views: <span className="text-zinc-200">{f0(num(r.views))}</span></div>
                            <div>Ord/1k: <span className="text-zinc-200">{f2(num(r.order_per_1k))}</span></div>
                            <div>Imp: <span className="text-zinc-200">{r.imp === null ? "—" : f0(num(r.imp))}</span> · Clicks: <span className="text-zinc-200">{r.clicks === null ? "—" : f0(num(r.clicks))}</span><Hint text="Paparan dan klik kad produk (bukan tontonan video). — = belum ditarik; tekan Fill product views." /></div>
                            <div>GMV Max: <span className="text-zinc-200">{r.in_gmvmax ? `Ya (MYR ${f2(num(r.gmvmax_gmv))})` : "Tidak"}</span><Hint text="Ya = video ini juga menjual melalui iklan GMV Max dalam tempoh ini." /></div>
                            <div>Days: <span className="text-zinc-200">{r.days}</span> · Class: <span className="text-zinc-200">{r.account_class ?? "affiliate"}</span><Hint text="Dari senarai /accounts: Internal / Top Affiliate / Affiliate / Inactive." /></div>
                            <div>Untung: <span className="text-zinc-200">RM{f2(num(r.untung))}</span> · Kos ads: <span className="text-zinc-200">RM{f2(num(r.gmvmax_cost))}</span><Hint text="Untung = GMV × 0.35 − kos ads (margin 35% andaian). Kos = belanja GMV Max video ini." /></div>
                            {r.products?.length ? (
                              <div className="col-span-2">
                                <div className="font-medium text-zinc-200">Produk terlibat ({r.products.length}):<Hint text="Dari products/performance: satu video boleh bawa beberapa produk. Imp/klik/GMV setiap produk; baris video menjumlahkan semua produk." /></div>
                                {r.products.map((p: any) => (
                                  <div key={p.id} className="flex items-center gap-1 text-zinc-400">
                                    <ProductDot p={p} />
                                    <span className="text-zinc-200" title={pFull(p)}>{pShort(p)}</span>
                                    <span className="text-zinc-500"> · imp {p.imp === null ? "—" : f0(num(p.imp))} · klik {p.clicks === null ? "—" : f0(num(p.clicks))} · RM{f2(num(p.gmv))} · {f0(num(p.units))} unit</span>
                                  </div>
                                ))}
                              </div>
                            ) : null}
                          </div>
                          <button onClick={(e) => { e.stopPropagation(); refreshVideo(String(r.video_id)); }} disabled={syncing || fetching} title="Re-pull this video's product rows for the selected range" className="mt-2 mr-2 inline-block rounded-lg border border-emerald-700 px-3 py-1 font-medium text-emerald-200 hover:bg-emerald-900/40 disabled:opacity-50">Refresh produk</button>
                          <a href={`https://www.tiktok.com/@_/video/${r.video_id}`} target="_blank" rel="noreferrer" className="mt-2 inline-block rounded-lg bg-sky-600 px-3 py-1 font-medium text-white hover:bg-sky-500">Buka di TikTok</a>
                        </div>
                      </div>
                    )}
                  </div>
                );
              })}
              {shownList.length === 0 && <div className="rounded-xl border border-zinc-800 bg-zinc-900 p-3 text-[12px] text-zinc-500">Tiada video layak dengan penapis semasa.</div>}
            </div>
            <div className="mt-2 rounded-xl border border-amber-200/40 bg-amber-200/10 p-3 text-[12px] text-amber-100/90">
              <div className="font-medium">💡 Analisis: kenapa kategori ini winning</div>
              <div className="mt-1">Syarat senarai ini: Hanya video dengan GMV melebihi RM0 layak: {byGmv.length} video.</div>
              <div>Lima video ini bawa GMV RM{f0(topGmvSum)}{Number.isFinite(sharePct) ? ` (${sharePct.toFixed(1)}% daripada GMV semua video)` : ""}.</div>
            </div>
          </div>
          )}
          {rows.length > 0 && (
            <div className="overflow-x-auto rounded-xl border border-zinc-800">
              <table className="w-full text-xs">
                <thead>
                  <tr className="border-b border-zinc-800 text-left text-zinc-400">
                    <th className="px-2 py-1.5">Video</th>
                    <th className="px-2 py-1.5">Account</th>
                    <th className="px-2 py-1.5">Class</th>
                    <th className="px-2 py-1.5">Status</th>
                    <th className="px-2 py-1.5 text-right">Views</th>
                    <th className="px-2 py-1.5 text-right">GMV</th>
                    <th className="px-2 py-1.5 text-right">Orders</th>
                    <th className="px-2 py-1.5 text-right">Untung</th>
                    <th className="px-2 py-1.5 text-right">ROI</th>
                    <th className="px-2 py-1.5 text-right">Ord/1k</th>
                    <th className="px-2 py-1.5 text-right">Imp</th>
                    <th className="px-2 py-1.5 text-right">Clicks</th>
                    <th className="px-2 py-1.5 text-center">GMV Max</th>
                    <th className="px-2 py-1.5 text-right">Days</th>
                    <th className="px-2 py-1.5">Analisis</th>
                  </tr>
                </thead>
                <tbody>
                  {(statusF === "all" ? uiRows : uiRows.filter((r: any) => r.status === statusF)).map((r: any) => (
                    <Fragment key={r.video_id}>
                    <tr onClick={() => setOpenId(openId === r.video_id ? null : r.video_id)} className="cursor-pointer border-b border-zinc-800/60 hover:bg-zinc-900/60">
                      <td className="max-w-56 truncate px-2 py-1.5" title={`${r.caption ?? ""}\n${r.video_id}`}>
                        <a onClick={(e) => e.stopPropagation()} className="text-sky-300 hover:underline" href={`https://www.tiktok.com/@_/video/${r.video_id}`} target="_blank" rel="noreferrer">
                          {(r.caption ?? "").slice(0, 40) || r.video_id}
                        </a>
                        <div className="text-[10px] text-zinc-500">{postedAge(r.posted_api ?? r.posted_from_id) !== "—" ? `${postedAge(r.posted_api ?? r.posted_from_id)} old` : "age unknown"}</div>
                        <div className="flex items-center gap-1 font-mono text-[10px] text-zinc-600">
                          <span>{r.video_id}</span>
                          <button onClick={(e) => { e.stopPropagation(); copyText(String(r.video_id)); }} title="Copy post ID" className="rounded px-0.5 text-zinc-400 hover:bg-zinc-800 hover:text-zinc-200">⧉</button>
                        </div>
                        {r.products?.length ? (
                          <div className="mt-0.5 flex items-center gap-0.5">
                            {r.products.slice(0, 3).map((p: any) => <ProductDot key={p.id} p={p} />)}
                            {r.products.length > 3 ? (
                              <span className="rounded-full bg-zinc-800 px-1 text-[9px] text-zinc-400">+{r.products.length - 3}</span>
                            ) : null}
                          </div>
                        ) : null}
                      </td>
                      <td className="px-2 py-1.5 text-zinc-300">{r.username ?? "—"}</td>
                      <td className="px-2 py-1.5 text-zinc-400">{r.account_class ?? "affiliate"}</td>
                      <td className="px-2 py-1.5">
                        <span className={`rounded-full px-2 py-0.5 text-[10px] font-medium ${r.status === "Winner" ? "bg-emerald-900 text-emerald-200" : r.status === "Baik" ? "bg-sky-900 text-sky-200" : r.status === "Sampel kecil" ? "bg-zinc-800 text-zinc-300" : "bg-zinc-900 text-zinc-500"}`}>
                          {r.status ?? "—"}
                        </span>
                      </td>
                      <td className="px-2 py-1.5 text-right tabular-nums">{f0(Number(r.views ?? NaN))}</td>
                      <td className="px-2 py-1.5 text-right tabular-nums">{f2(Number(r.gmv ?? NaN))}</td>
                      <td className="px-2 py-1.5 text-right tabular-nums">{f0(Number(r.orders ?? NaN))}</td>
                      <td className="px-2 py-1.5 text-right tabular-nums">{r.untung === null || r.untung === undefined || !Number.isFinite(Number(r.untung)) ? "—" : f2(Number(r.untung))}</td>
                      <td className="px-2 py-1.5 text-right tabular-nums">{r.roi === null || r.roi === undefined || !Number.isFinite(Number(r.roi)) ? "—" : Number(r.roi).toFixed(2)}</td>
                      <td className="px-2 py-1.5 text-right tabular-nums">{f2(Number(r.order_per_1k ?? NaN))}</td>
                      <td className="px-2 py-1.5 text-right tabular-nums">{r.imp === null ? "—" : f0(Number(r.imp))}</td>
                      <td className="px-2 py-1.5 text-right tabular-nums">{r.clicks === null ? "—" : f0(Number(r.clicks))}</td>
                      <td className="px-2 py-1.5 text-center" title={r.in_gmvmax ? `GMV Max MYR ${f2(Number(r.gmvmax_gmv ?? 0))} — banding, bukan jumlah` : "Tiada jualan GMV Max dalam tempoh ini"}>
                        {r.in_gmvmax ? <span className="text-emerald-300">Ya</span> : <span className="text-zinc-500">Tidak</span>}
                      </td>
                      <td className="px-2 py-1.5 text-right tabular-nums">{r.days}</td>
                      <td className="px-2 py-1.5"><AnalysisBadge item={anIndex[String(r.video_id)]} /></td>
                    </tr>
                    {openId === r.video_id && (
                    <tr className="border-b border-zinc-800/60 bg-black/20">
                      <td colSpan={15} className="px-2 py-2" onClick={(e) => e.stopPropagation()}>
                        <div className="flex flex-col gap-2 sm:flex-row">
                          <iframe
                            key={r.video_id}
                            src={`https://www.tiktok.com/player/v1/${r.video_id}?embed_from=oembed&music_info=1&description=1`}
                            className="aspect-[325/578] w-40 shrink-0 rounded-lg sm:w-48"
                            allow="accelerometer; autoplay; clipboard-write; encrypted-media; fullscreen; gyroscope; picture-in-picture; web-share"
                            allowFullScreen
                            loading="lazy"
                            title={`TikTok video ${r.video_id}`}
                          />
                          <div className="min-w-0 flex-1 text-[12px]">
                            <div className="font-medium text-zinc-100" title={r.caption ?? r.video_id}>{(r.caption ?? "").slice(0, 120) || r.video_id}</div>
                            <div className="mt-1 text-zinc-500">{r.username ?? "—"} · dipost {String(r.posted_api ?? r.posted_from_id ?? "").slice(0, 10) || "—"} · {f0(num(r.views))} views</div>
                            <div className="mt-2 grid grid-cols-2 gap-1 text-[11px] text-zinc-400">
                              <div>Untung: <span className="text-zinc-200">RM{f2(num(r.untung))}</span> · Kos ads: <span className="text-zinc-200">RM{f2(num(r.gmvmax_cost))}</span></div>
                              <div>GMV Max: <span className="text-zinc-200">{r.in_gmvmax ? `Ya (MYR ${f2(num(r.gmvmax_gmv))})` : "Tidak"}</span> · Class: <span className="text-zinc-200">{r.account_class ?? "affiliate"}</span></div>
                              {r.products?.length ? (
                                <div className="col-span-2">
                                  <div className="font-medium text-zinc-200">Produk terlibat ({r.products.length}):<Hint text="Dari products/performance: satu video boleh bawa beberapa produk. Imp/klik/GMV setiap produk; baris video menjumlahkan semua produk." /></div>
                                  {r.products.map((p: any) => (
                                    <div key={p.id} className="flex items-center gap-1 text-zinc-400">
                                      <ProductDot p={p} />
                                      <span className="text-zinc-200" title={pFull(p)}>{pShort(p)}</span>
                                      <span className="text-zinc-500"> · imp {p.imp === null ? "—" : f0(num(p.imp))} · klik {p.clicks === null ? "—" : f0(num(p.clicks))} · RM{f2(num(p.gmv))} · {f0(num(p.units))} unit</span>
                                    </div>
                                  ))}
                                </div>
                              ) : null}
                            </div>
                            <button onClick={(e) => { e.stopPropagation(); refreshVideo(String(r.video_id)); }} disabled={syncing || fetching} title="Re-pull this video's product rows for the selected range" className="mt-2 mr-2 inline-block rounded-lg border border-emerald-700 px-3 py-1 font-medium text-emerald-200 hover:bg-emerald-900/40 disabled:opacity-50">Refresh produk</button>
                            <a href={`https://www.tiktok.com/@_/video/${r.video_id}`} target="_blank" rel="noreferrer" className="mt-2 inline-block rounded-lg border border-zinc-700 px-3 py-1 text-zinc-200 hover:bg-zinc-800">Open in TikTok ↗</a>
                          </div>
                        </div>
                      </td>
                    </tr>
                    )}
                    </Fragment>
                  ))}
                  {uiRows.length === 0 && (
                    <tr><td colSpan={15} className="px-2 py-2 text-[12px] text-zinc-500">Tiada video sepadan dengan penapis semasa.</td></tr>
                  )}
                </tbody>
              </table>
            </div>
          )}
          <p className="mt-2 text-[11px] text-zinc-500">
            {split ? `60+40: ${split.sellers} penjual teratas + ${split.discovery} discovery tontonan. ` : ""}
            {ruleNote ? `${ruleNote}. ` : ""}
            Imp — = not yet pulled (today&apos;s data fills on later runs). Organic = Seller Center GMV on days with no GMV Max sale; the two sources are never added together (GMV Max reads ~13% higher for the same video/day).
          </p>
        </>
      )}

      {tab === "product" && (
        <div className="rounded-xl border border-zinc-800 bg-zinc-900 p-4">
          <h3 className="font-medium">Product GMV Max videos</h3>
          <p className="mt-1 text-[12px] text-zinc-400">
            Served by the existing <Link href="/creative" className="text-sky-300 hover:underline">/creative</Link> module
            (same video IDs — <span className="font-mono">item_id = video_id</span>). Open it for kill/scale verdicts, trends and insight labels.
          </p>
          <Link href="/creative" className="mt-3 inline-block rounded-lg bg-emerald-700 px-4 py-2 font-medium hover:bg-emerald-600">Open /creative →</Link>
        </div>
      )}

      {tab === "live" && (
        <div className="rounded-xl border border-zinc-800 bg-zinc-900 p-4">
          <h3 className="font-medium">Live rooms</h3>
          <p className="mt-1 text-[12px] text-zinc-400">
            Served by the existing <Link href="/shop-live" className="text-sky-300 hover:underline">/shop-live</Link> module
            (list grain + room detail for marketing and affiliate rooms).
          </p>
          <Link href="/shop-live" className="mt-3 inline-block rounded-lg bg-emerald-700 px-4 py-2 font-medium hover:bg-emerald-600">Open /shop-live →</Link>
        </div>
      )}

      {tab === "ads" && (() => {
        const all: any[] = adsData?.rows ?? [];
        const ui = all.filter((r: any) => clsMatch(String(r.account_class ?? "affiliate")));
        // Ads ÷ Organic is a RATIO between two overlapping lenses, not a
        // share of a total (the ad system reads ~13% higher on one video).
        const ratioOf = (r: any) => (num(r.organic_gmv) > 0 ? (num(r.ad_gmv) / num(r.organic_gmv)) * 100 : NaN);
        // Plain-language form of the same ratio: 176% -> "1.8× Ads-led".
        // A multiplier reads better than a percent (which looks like a share).
        const multOf = (r: any) => (num(r.organic_gmv) > 0 ? num(r.ad_gmv) / num(r.organic_gmv) : NaN);
        const bandOf = (r: any): [string, string] => {
          const m = multOf(r);
          if (!Number.isFinite(m)) return ["", ""];
          if (m < 0.5) return ["Organic-led", "text-sky-300"];
          if (m < 1) return ["Seimbang", "text-zinc-400"];
          return ["Ads-led", "text-amber-300"];
        };
        const roiOf = (r: any) => (num(r.ad_spend) > 0 ? num(r.ad_gmv) / num(r.ad_spend) : NaN);
        // Same margin rule as the rest of the app: untung = GMV×0.35 − kos.
        const profitOf = (r: any) => (num(r.ad_spend) > 0 ? num(r.ad_gmv) * 0.35 - num(r.ad_spend) : NaN);
        const verdictOf = (r: any): [string, string] => {
          const roi = roiOf(r);
          if (!Number.isFinite(roi)) return ["Organic", "border-zinc-700 text-zinc-400"];
          if (roi >= 7) return ["Scale", "border-emerald-800 bg-emerald-950 text-emerald-300"];
          if (roi >= 2.86) return ["Watch", "border-amber-800 bg-amber-950 text-amber-300"];
          return ["Kill", "border-red-900 bg-red-950 text-red-300"];
        };
        // Quick triage chips (combinable, AND across groups). Both-winners
        // uses the median organic GMV of the loaded rows as the bar.
        const medOrg = (() => {
          const v = ui.map((r: any) => num(r.organic_gmv)).filter((x) => x > 0).sort((a, b) => a - b);
          return v.length ? v[Math.floor(v.length / 2)] : 0;
        })();
        const CHIPS: [string, string, (r: any) => boolean][] = [
          ["heavy", "Ads-heavy", (r) => num(r.ad_spend) > 0 && num(r.ad_gmv) > num(r.organic_gmv)],
          ["orgOnly", "Organic-only", (r) => !(num(r.ad_spend) > 0)],
          ["adsOnly", "Ads-only", (r) => r.organic_gmv === null],
          ["roiLow", "ROI < 2.86", (r) => num(r.ad_spend) > 0 && roiOf(r) < 2.86],
          ["roiOk", "ROI ≥ 2.86", (r) => num(r.ad_spend) > 0 && roiOf(r) >= 2.86],
          ["both", "Both winners", (r) => medOrg > 0 && num(r.organic_gmv) >= medOrg && roiOf(r) >= 2.86],
        ];
        const activeChips = CHIPS.filter(([id]) => adsChips.includes(id));
        const filtered = ui.filter((r: any) => activeChips.every(([, , fn]) => fn(r)));
        const rank = (v: number) => (Number.isFinite(v) ? v : -1);
        const sorted = [...filtered].sort((a, b) => {
          if (adsSort === "gmv") return num(b.ad_gmv) - num(a.ad_gmv);
          if (adsSort === "ratio") return rank(ratioOf(b)) - rank(ratioOf(a));
          if (adsSort === "organic") return num(b.organic_gmv) - num(a.organic_gmv);
          if (adsSort === "profit") return rank(profitOf(b)) - rank(profitOf(a));
          if (adsSort === "roi") return rank(roiOf(b)) - rank(roiOf(a));
          return num(b.ad_spend) - num(a.ad_spend);
        });
        const t = adsData?.totals;
        const roi = num(t?.ad_spend) > 0 ? num(t?.ad_gmv) / num(t?.ad_spend) : NaN;
        // Previous equal-length range (same route, server-side totals).
        const pt = prevAds?.totals;
        const roiPrev = num(pt?.ad_spend) > 0 ? num(pt?.ad_gmv) / num(pt?.ad_spend) : NaN;
        const dTxt = (cur: number, prev: number) => {
          if (!Number.isFinite(prev) || prev === 0 || !Number.isFinite(cur)) return "";
          const d = ((cur - prev) / prev) * 100;
          return `${d >= 0 ? "▲" : "▼"} ${Math.abs(d).toFixed(1)}% vs sebelum`;
        };
        const prevById = new Map<string, any>(((prevAds?.rows ?? []) as any[]).map((r: any) => [String(r.video_id), r]));
        return (
          <div className="space-y-2">
            <div className="flex flex-wrap items-center gap-2 text-[12px]">
              <h3 className="font-medium">Organic vs Ads per creative</h3>
              <button
                onClick={() => setAdsTableOpen((v) => !v)}
                title={adsTableOpen ? "Collapse table" : "Expand table"}
                className="rounded border border-zinc-700 px-1.5 py-0.5 text-zinc-400 hover:bg-zinc-800"
              >
                {adsTableOpen ? "▾" : "▸"}
              </button>
              <div className="flex overflow-hidden rounded border border-zinc-700">
                {(["video", "campaign"] as const).map((v) => (
                  <button key={v} onClick={() => setAdsView(v)} className={`px-2 py-1 ${adsView === v ? "bg-zinc-200 text-zinc-900" : "text-zinc-300 hover:bg-zinc-800"}`}>
                    {v === "video" ? "Video" : "Kempen"}
                  </button>
                ))}
              </div>
              {adsView === "video" && (<>
              <select value={cls} onChange={(e) => setCls(e.target.value)} title="Account class (client-side, no refetch)" className="rounded bg-zinc-900 px-2 py-1">
                <option value="all">Class: All</option>
                <option value="internal">Internal</option>
                <option value="top_affiliate">Top Affiliate</option>
                <option value="affiliate">Affiliate</option>
                <option value="inactive">Inactive</option>
              </select>
              <select value={adsSort} onChange={(e) => setAdsSort(e.target.value)} className="rounded bg-zinc-900 px-2 py-1">
                <option value="spend">Sort: Ad spend</option>
                <option value="gmv">Sort: Ad GMV</option>
                <option value="profit">Sort: Untung ads</option>
                <option value="roi">Sort: Ad ROI</option>
                <option value="ratio">Sort: Ads vs Organic (×)</option>
                <option value="organic">Sort: Organic GMV</option>
              </select>
              <span className="ml-1 text-zinc-500">Triage:</span>
              {CHIPS.map(([id, label]) => (
                <button
                  key={id}
                  onClick={() => setAdsChips((cur) => (cur.includes(id) ? cur.filter((x) => x !== id) : [...cur, id]))}
                  className={`rounded-full border px-2 py-0.5 ${adsChips.includes(id) ? "border-zinc-300 bg-zinc-200 text-zinc-900" : "border-zinc-700 text-zinc-300 hover:bg-zinc-800"}`}
                >
                  {label}
                </button>
              ))}
              {adsChips.length > 0 && (
                <button onClick={() => setAdsChips([])} className="text-zinc-500 hover:text-zinc-200">✕ clear</button>
              )}
              </>)}
              <button onClick={() => { setAdsKey(""); setAdsTick((v) => v + 1); }} disabled={adsLoading} className="rounded border border-zinc-700 px-2 py-1 hover:bg-zinc-800 disabled:opacity-50">↻ Reload</button>
              {adsLoading && <Spin />}
              <span className="text-zinc-500">{adsData?.error ?? ""}</span>
            </div>
            {t && (
              <div className="grid grid-cols-2 gap-2 sm:grid-cols-5">
                {([["Videos (organic/ads)", `${f0(num(t.organic_videos))} / ${f0(num(t.ad_videos))}`, ""],
                  ["Organic GMV", `MYR ${f2(num(t.organic_gmv))}`, dTxt(num(t.organic_gmv), num(pt?.organic_gmv))],
                  ["Ad GMV", `MYR ${f2(num(t.ad_gmv))}`, dTxt(num(t.ad_gmv), num(pt?.ad_gmv))],
                  ["Ad spend", `MYR ${f2(num(t.ad_spend))}`, dTxt(num(t.ad_spend), num(pt?.ad_spend))],
                  ["Ad ROI", Number.isFinite(roi) ? roi.toFixed(2) : "—", dTxt(roi, roiPrev)]] as [string, string, string][]).map(([k, v, d]) => (
                  <div key={k} className="rounded-lg border border-zinc-800 bg-zinc-900 px-2 py-1.5">
                    <div className="text-[10px] text-zinc-500">{k}</div>
                    <div className="text-sm font-medium tabular-nums">{v}</div>
                    {d && <div className="text-[10px] text-zinc-500 tabular-nums">{d}</div>}
                  </div>
                ))}
              </div>
            )}
            <p className="text-[11px] text-zinc-500">
              Ads = Product GMV Max (creative.daily_rows{adsData?.adsLatest ? `, terakhir ${adsData.adsLatest}` : ""}). Organic (Seller Center) and ad GMV are two lenses on overlapping sales (ads read ~13% higher on the same video) — compare, never add. × = Ad GMV ÷ Organic GMV (1× sama, 2× iklan dua kali, 0.5× iklan separuh). Boost = auction ads (Ads Manager) yang dipetakan melalui Post ID — engagement sahaja, tiada GMV/orders.
            </p>
            {adsTableOpen && (adsView === "campaign" ? (
              <div className="overflow-x-auto rounded-xl border border-zinc-800">
                <table className="w-full text-xs">
                  <thead>
                    <tr className="border-b border-zinc-800 text-left text-zinc-400">
                      <th className="px-2 py-1.5">Kempen</th>
                      <th className="px-2 py-1.5 text-right">Videos</th>
                      <th className="px-2 py-1.5 text-right">Hari</th>
                      <th className="px-2 py-1.5 text-right">Ad spend</th>
                      <th className="px-2 py-1.5 text-right">Ad GMV</th>
                      <th className="px-2 py-1.5 text-right">Orders</th>
                      <th className="px-2 py-1.5 text-right">Imp</th>
                      <th className="px-2 py-1.5 text-right">Klik</th>
                      <th className="px-2 py-1.5 text-right">CTR</th>
                      <th className="px-2 py-1.5 text-right">ROI</th>
                      <th className="px-2 py-1.5 text-right">Untung</th>
                    </tr>
                  </thead>
                  <tbody>
                    {(adsData?.campaigns ?? []).map((c: any) => {
                      const cRoi = num(c.spend) > 0 ? num(c.gmv) / num(c.spend) : NaN;
                      const cCtr = num(c.imp) > 0 ? (num(c.clicks) / num(c.imp)) * 100 : NaN;
                      const cProf = num(c.spend) > 0 ? num(c.gmv) * 0.35 - num(c.spend) : NaN;
                      return (
                        <tr key={c.campaign_id} className="border-b border-zinc-800/60">
                          <td className="px-2 py-1.5">
                            {c.campaign_label || c.campaign_id}
                            <div className="font-mono text-[10px] text-zinc-600">{c.campaign_id}</div>
                          </td>
                          <td className="px-2 py-1.5 text-right tabular-nums">{f0(num(c.videos))}</td>
                          <td className="px-2 py-1.5 text-right tabular-nums">{f0(num(c.days))}</td>
                          <td className="px-2 py-1.5 text-right tabular-nums">{f2(num(c.spend))}</td>
                          <td className="px-2 py-1.5 text-right tabular-nums">{f2(num(c.gmv))}</td>
                          <td className="px-2 py-1.5 text-right tabular-nums">{f0(num(c.orders))}</td>
                          <td className="px-2 py-1.5 text-right tabular-nums">{f0(num(c.imp))}</td>
                          <td className="px-2 py-1.5 text-right tabular-nums">{f0(num(c.clicks))}</td>
                          <td className="px-2 py-1.5 text-right tabular-nums">{Number.isFinite(cCtr) ? `${cCtr.toFixed(2)}%` : "—"}</td>
                          <td className="px-2 py-1.5 text-right tabular-nums">{Number.isFinite(cRoi) ? cRoi.toFixed(2) : "—"}</td>
                          <td className={`px-2 py-1.5 text-right tabular-nums ${Number.isFinite(cProf) && cProf < 0 ? "text-red-300" : ""}`}>{Number.isFinite(cProf) ? f2(cProf) : "—"}</td>
                        </tr>
                      );
                    })}
                    {!(adsData?.campaigns ?? []).length && (
                      <tr><td colSpan={11} className="px-3 py-3 text-zinc-500">{adsLoading ? "Memuatkan…" : "Tiada baris kempen untuk julat ini."}</td></tr>
                    )}
                  </tbody>
                </table>
              </div>
            ) : (
            <div className="overflow-x-auto rounded-xl border border-zinc-800">
              <table className="w-full text-xs">
                <thead>
                  <tr className="border-b border-zinc-800 text-left text-zinc-400">
                    <th className="px-2 py-1.5">Video</th>
                    <th className="px-2 py-1.5">Account</th>
                    <th className="px-2 py-1.5 text-right">Org views</th>
                    <th className="px-2 py-1.5 text-right">Org GMV</th>
                    <th className="px-2 py-1.5 text-right">Org orders</th>
                    <th className="px-2 py-1.5 text-right">Ad spend</th>
                    <th className="px-2 py-1.5 text-right">Ad GMV</th>
                    <th className="px-2 py-1.5 text-right">Ad orders</th>
                    <th className="px-2 py-1.5 text-right">Ad imp</th>
                    <th className="px-2 py-1.5 text-right">Ad klik</th>
                    <th className="px-2 py-1.5 text-right" title="Auction/Ads Manager spend attributed to this Post ID (engagement only: no GMV/orders at that grain)">Boost spend</th>
                    <th className="px-2 py-1.5 text-right">Boost imp</th>
                    <th className="px-2 py-1.5 text-right">Boost 6s</th>
                    <th className="px-2 py-1.5 text-right">Boost suka</th>
                    <th className="px-2 py-1.5 text-right">CTR</th>
                    <th className="px-2 py-1.5 text-right">ROI</th>
                    <th className="px-2 py-1.5">Verdict</th>
                    <th className="px-2 py-1.5 text-right">Ads vs Organic <Hint text="Berapa kali iklan hasilkan berbanding jualan organic video ini: 1× = sama, 2× = iklan dua kali, 0.5× = iklan separuh. Dua-dua mengira jualan yang sama dari sudut berbeza (attribution iklan biasanya lebih tinggi) — bukan pecahan jumlah, jangan ditambah." /></th>
                    <th className="px-2 py-1.5 text-right" title="Ad GMV × 0.35 − Ad spend (same margin rule as the rest of the app)">Untung ads</th>
                  </tr>
                </thead>
                <tbody>
                  {sorted.map((r: any) => {
                    const ctr = num(r.ad_imp) > 0 ? (num(r.ad_clicks) / num(r.ad_imp)) * 100 : NaN;
                    const rRoi = num(r.ad_spend) > 0 ? num(r.ad_gmv) / num(r.ad_spend) : NaN;
                    const vid = String(r.video_id);
                    return (
                      <Fragment key={vid}>
                        <tr onClick={() => setAdsOpen(adsOpen === vid ? null : vid)} className="cursor-pointer border-b border-zinc-800/60 hover:bg-zinc-900/60">
                          <td className="px-2 py-1.5">
                            <a onClick={(e) => e.stopPropagation()} className="text-sky-300 hover:underline" href={`https://www.tiktok.com/@_/video/${vid}`} target="_blank" rel="noreferrer">{vid}</a>
                            <button onClick={(e) => { e.stopPropagation(); copyText(vid); }} title="Copy post ID" className="ml-1 rounded px-0.5 text-zinc-400 hover:bg-zinc-800 hover:text-zinc-200">⧉</button>
                          </td>
                          <td className="max-w-40 truncate px-2 py-1.5" title={r.username ?? ""}>
                            {r.username ? `@${String(r.username).replace(/^@/, "")}` : "—"}
                            <span className="ml-1 text-[10px] text-zinc-500">{r.account_class}</span>
                          </td>
                          <td className="px-2 py-1.5 text-right tabular-nums">{r.views === null ? "—" : f0(num(r.views))}</td>
                          <td className="px-2 py-1.5 text-right tabular-nums">{r.organic_gmv === null ? "—" : f2(num(r.organic_gmv))}</td>
                          <td className="px-2 py-1.5 text-right tabular-nums">{r.organic_orders === null ? "—" : f0(num(r.organic_orders))}</td>
                          <td className="px-2 py-1.5 text-right tabular-nums">{r.ad_spend === null ? "—" : f2(num(r.ad_spend))}</td>
                          <td className="px-2 py-1.5 text-right tabular-nums">{r.ad_gmv === null ? "—" : f2(num(r.ad_gmv))}</td>
                          <td className="px-2 py-1.5 text-right tabular-nums">{r.ad_orders === null ? "—" : f0(num(r.ad_orders))}</td>
                          <td className="px-2 py-1.5 text-right tabular-nums">{r.ad_imp === null ? "—" : f0(num(r.ad_imp))}</td>
                          <td className="px-2 py-1.5 text-right tabular-nums">{r.ad_clicks === null ? "—" : f0(num(r.ad_clicks))}</td>
                          <td className="px-2 py-1.5 text-right tabular-nums">{r.boost_spend === null ? "—" : f2(num(r.boost_spend))}</td>
                          <td className="px-2 py-1.5 text-right tabular-nums">{r.boost_imp === null ? "—" : f0(num(r.boost_imp))}</td>
                          <td className="px-2 py-1.5 text-right tabular-nums">{r.boost_6s === null ? "—" : f0(num(r.boost_6s))}</td>
                          <td className="px-2 py-1.5 text-right tabular-nums">{r.boost_likes === null ? "—" : f0(num(r.boost_likes))}</td>
                          <td className="px-2 py-1.5 text-right tabular-nums">{Number.isFinite(ctr) ? `${ctr.toFixed(2)}%` : "—"}</td>
                          <td className="px-2 py-1.5 text-right tabular-nums">{Number.isFinite(rRoi) ? rRoi.toFixed(2) : "—"}</td>
                          <td className="px-2 py-1.5">
                            {(() => { const [k, c] = verdictOf(r); return <span className={`rounded-full border px-1.5 py-0.5 text-[10px] ${c}`}>{k}</span>; })()}
                          </td>
                          <td className="px-2 py-1.5 text-right tabular-nums">
                            {Number.isFinite(multOf(r)) ? (
                              <>
                                <div>{multOf(r).toFixed(1)}× <span className={`text-[10px] ${bandOf(r)[1]}`}>{bandOf(r)[0]}</span></div>
                                {(() => {
                                  const o = num(r.organic_gmv), a = num(r.ad_gmv), tot = o + a;
                                  return tot > 0 ? (
                                    <div className="mt-0.5 ml-auto flex h-1 w-14 overflow-hidden rounded bg-zinc-800" title={`Organic RM${f2(o)} vs Ads RM${f2(a)}`}>
                                      <span className="bg-sky-600" style={{ width: `${(o / tot) * 100}%` }} />
                                      <span className="bg-amber-500" style={{ width: `${(a / tot) * 100}%` }} />
                                    </div>
                                  ) : null;
                                })()}
                              </>
                            ) : "—"}
                          </td>
                          <td className={`px-2 py-1.5 text-right tabular-nums ${Number.isFinite(profitOf(r)) && profitOf(r) < 0 ? "text-red-300" : ""}`}>
                            {Number.isFinite(profitOf(r)) ? f2(profitOf(r)) : "—"}
                          </td>
                        </tr>
                        {adsOpen === vid && (
                          <tr className="border-b border-zinc-800/60 bg-zinc-900/40">
                            <td colSpan={19} className="px-4 py-2 text-[11px]">
                              <div className="mb-1 text-zinc-300">
                                Video ini: organic {r.organic_gmv === null ? "tiada" : `RM${f2(num(r.organic_gmv))}`} · iklan RM{f2(num(r.ad_gmv))}
                                {Number.isFinite(multOf(r)) ? ` (${multOf(r).toFixed(1)}×)` : ""} · belanja iklan RM{f2(num(r.ad_spend))} · untung iklan RM{f2(profitOf(r))}
                              </div>
                              {r.boost_spend !== null && (
                                <div className="mb-1 text-zinc-500 tabular-nums">
                                  Boost auction: RM{f2(num(r.boost_spend))} · {f0(num(r.boost_ads))} ads · {f0(num(r.boost_6s))} 6s · {f0(num(r.boost_likes))} suka · {f0(num(r.boost_follows))} follow (engagement sahaja, tiada GMV)
                                </div>
                              )}
                              {(() => {
                                const p = prevById.get(vid);
                                if (!p) return null;
                                const pRoi = num(p.ad_spend) > 0 ? num(p.ad_gmv) / num(p.ad_spend) : NaN;
                                return (
                                  <div className="mb-1 text-zinc-500 tabular-nums">
                                    vs sebelum: spend RM{f2(num(p.ad_spend))} → RM{f2(num(r.ad_spend))} · ad GMV RM{f2(num(p.ad_gmv))} → RM{f2(num(r.ad_gmv))} · ROI {Number.isFinite(pRoi) ? pRoi.toFixed(2) : "—"} → {Number.isFinite(roiOf(r)) ? roiOf(r).toFixed(2) : "—"}
                                  </div>
                                );
                              })()}
                              {r.series?.length >= 2 && (
                                <div className="mb-1 flex items-center gap-2 text-zinc-500">
                                  Ad GMV harian
                                  <span className="text-amber-300"><Spark vals={r.series.map((s: any) => num(s.gmv))} /></span>
                                  <span>{r.series[0].d} → {r.series[r.series.length - 1].d}</span>
                                </div>
                              )}
                              {r.campaigns?.length ? (
                                <>
                                  <div className="font-medium text-zinc-300">Kempen boost ({r.campaigns.length})</div>
                                  {r.campaigns.map((c: any) => (
                                    <div key={c.campaign_id} className="flex flex-wrap gap-x-3 text-zinc-400">
                                      <span className="text-zinc-200">{c.campaign_label || c.campaign_id}</span>
                                      <span>spend RM{f2(num(c.spend))}</span>
                                      <span>GMV RM{f2(num(c.gmv))}</span>
                                      <span>{f0(num(c.orders))} orders</span>
                                      <span>{f0(num(c.days))} hari</span>
                                    </div>
                                  ))}
                                </>
                              ) : <span className="text-zinc-500">Tiada baris ads untuk video ini.</span>}
                            </td>
                          </tr>
                        )}
                      </Fragment>
                    );
                  })}
                  {!sorted.length && (
                    <tr><td colSpan={19} className="px-3 py-3 text-zinc-500">{adsLoading ? "Memuatkan…" : "Tiada baris untuk julat ini (ads = Product GMV Max sahaja)."}</td></tr>
                  )}
                </tbody>
              </table>
            </div>
            ))}
            {/* Auction / boost campaigns (non-GMV-Max): already cached hourly
                by cron/ttam-sync in gmv.ttam_hourly_campaign. Engagement only at
                this grain (no GMV/orders) and never part of the comparison above. */}
            {(() => {
              const au = adsData?.auction;
              const at = au?.totals;
              const pulledMy = au?.pulledAt
                ? new Date(au.pulledAt).toLocaleString("ms-MY", { timeZone: "Asia/Kuala_Lumpur", day: "2-digit", month: "short", hour: "2-digit", minute: "2-digit" })
                : "";
              const chips: [string, number][] = [
                ["Spend", num(at?.spend)], ["Imp", num(at?.imp)], ["Klik", num(at?.clicks)],
                ["6s", num(at?.watched6s)], ["Suka", num(at?.likes)], ["Kongsi", num(at?.shares)],
                ["Follow", num(at?.follows)], ["Profil", num(at?.profile_visits)],
              ];
              // Adgroup drill: live Marketing API (same route the TTAM page
              // uses), cached per campaign for this page visit.
              const toggleAdgroups = (cid: string) => {
                if (auctionExpand === cid) { setAuctionExpand(null); return; }
                setAuctionExpand(cid);
                if (auctionAg[cid] || auctionAgLoading) return;
                setAuctionAgLoading(cid);
                fetch(`/api/ttam-adgroups?shopNumber=1&campaignId=${cid}&startDate=${start}&endDate=${end}`)
                  .then((x) => x.json())
                  .then((d) => setAuctionAg((cur) => ({ ...cur, [cid]: d })))
                  .catch(() => setAuctionAg((cur) => ({ ...cur, [cid]: { error: "adgroup pull failed" } })))
                  .finally(() => setAuctionAgLoading(null));
              };
              return (
                <div className="rounded-xl border border-zinc-800 bg-zinc-900/60 px-2 py-2 text-[11px]">
                  <div className="mb-1 flex flex-wrap items-center gap-2">
                    <button
                      onClick={() => setAuctionOpen((v) => !v)}
                      title={auctionOpen ? "Collapse" : "Expand"}
                      className="font-medium text-zinc-200 hover:text-white"
                    >
                      {auctionOpen ? "▾" : "▸"} Auction / boost campaigns
                    </button>
                    <span className="text-zinc-500">bukan Product GMV Max · engagement sahaja (tiada GMV/orders pada grain ini)</span>
                    <span className="ml-auto text-zinc-500">
                      cache {au?.latest ?? "—"}{pulledMy ? ` · pulled ${pulledMy}` : ""}
                    </span>
                  </div>
                  {auctionOpen && (num(at?.campaigns) > 0 ? (
                    <>
                      <div className="mb-1.5 flex flex-wrap gap-1.5">
                        {chips.map(([k, v]) => (
                          <span key={k} className="rounded border border-zinc-800 bg-zinc-900 px-1.5 py-0.5 tabular-nums">
                            <span className="text-zinc-500">{k} </span>{k === "Spend" ? f2(v) : f0(v)}
                          </span>
                        ))}
                      </div>
                      {num(adsData?.boostUnattributed?.spend) > 0 && (
                        <div className="mb-1 text-zinc-500">
                          Boost tanpa Post ID: RM{f2(num(adsData.boostUnattributed.spend))} ({f0(num(adsData.boostUnattributed.ads))} ads) — tidak dimasukkan ke baris kreatif
                        </div>
                      )}
                      <div className="overflow-x-auto">
                        <table className="w-full text-[11px]">
                          <thead>
                            <tr className="border-b border-zinc-800 text-left text-zinc-400">
                              <th className="px-1.5 py-1">Kempen</th>
                              <th className="px-1.5 py-1 text-right">Hari</th>
                              <th className="px-1.5 py-1 text-right">Spend</th>
                              <th className="px-1.5 py-1 text-right">Imp</th>
                              <th className="px-1.5 py-1 text-right">Klik</th>
                              <th className="px-1.5 py-1 text-right">6s</th>
                              <th className="px-1.5 py-1 text-right">Suka</th>
                              <th className="px-1.5 py-1 text-right">Kongsi</th>
                              <th className="px-1.5 py-1 text-right">Ikut</th>
                              <th className="px-1.5 py-1 text-right">Profil</th>
                            </tr>
                          </thead>
                          <tbody>
                            {(au?.campaigns ?? []).map((c: any) => {
                              const cid = String(c.campaign_id);
                              const ag = auctionAg[cid];
                              return (
                                <Fragment key={cid}>
                                  <tr className="border-b border-zinc-800/60">
                                    <td className="px-1.5 py-1">
                                      <button onClick={() => toggleAdgroups(cid)} title="Adgroup drill (live dari Marketing API)" className="text-left hover:text-white">
                                        <span className="mr-1 text-zinc-500">{auctionExpand === cid ? "▾" : "▸"}</span>
                                        {c.campaign_label || c.campaign_name || <span className="font-mono text-zinc-400">{cid}</span>}
                                      </button>
                                      {!c.full_metrics && <span title="Sebahagian metrik tiada untuk kempen ini" className="ml-1 text-amber-400">*</span>}
                                    </td>
                                    <td className="px-1.5 py-1 text-right tabular-nums">{f0(num(c.days))}</td>
                                    <td className="px-1.5 py-1 text-right tabular-nums">{f2(num(c.spend))}</td>
                                    <td className="px-1.5 py-1 text-right tabular-nums">{f0(num(c.imp))}</td>
                                    <td className="px-1.5 py-1 text-right tabular-nums">{f0(num(c.clicks))}</td>
                                    <td className="px-1.5 py-1 text-right tabular-nums">{f0(num(c.watched6s))}</td>
                                    <td className="px-1.5 py-1 text-right tabular-nums">{f0(num(c.likes))}</td>
                                    <td className="px-1.5 py-1 text-right tabular-nums">{f0(num(c.shares))}</td>
                                    <td className="px-1.5 py-1 text-right tabular-nums">{f0(num(c.follows))}</td>
                                    <td className="px-1.5 py-1 text-right tabular-nums">{f0(num(c.profile_visits))}</td>
                                  </tr>
                                  {auctionExpand === cid && (
                                    <tr className="border-b border-zinc-800/60 bg-zinc-900/40">
                                      <td colSpan={10} className="px-2 py-1.5">
                                        {!ag && <span className="text-zinc-500">Memuatkan adgroup… (live)</span>}
                                        {ag?.error && <span className="text-red-300">{ag.error}</span>}
                                        {ag?.adgroups?.length ? (
                                          <table className="w-full text-[11px]">
                                            <thead>
                                              <tr className="text-left text-zinc-400">
                                                <th className="px-1 py-0.5">Adgroup</th>
                                                <th className="px-1 py-0.5">Status</th>
                                                <th className="px-1 py-0.5 text-right">Spend</th>
                                                <th className="px-1 py-0.5 text-right">Budget</th>
                                                <th className="px-1 py-0.5 text-right">Imp</th>
                                                <th className="px-1 py-0.5 text-right">6s</th>
                                                <th className="px-1 py-0.5 text-right">Suka</th>
                                                <th className="px-1 py-0.5 text-right">Kongsi</th>
                                                <th className="px-1 py-0.5 text-right">Ikut</th>
                                                <th className="px-1 py-0.5 text-right">Profil</th>
                                              </tr>
                                            </thead>
                                            <tbody>
                                              {(ag.adgroups as any[]).map((g) => (
                                                <tr key={g.adgroup_id} className="border-t border-zinc-800/40">
                                                  <td className="px-1 py-0.5">
                                                    {g.name}
                                                    <div className="font-mono text-[10px] text-zinc-600">{g.adgroup_id}</div>
                                                  </td>
                                                  <td className="px-1 py-0.5 text-zinc-400">{g.status ?? "—"}</td>
                                                  <td className="px-1 py-0.5 text-right tabular-nums">{f2(num(g.spend))}</td>
                                                  <td className="px-1 py-0.5 text-right tabular-nums">
                                                    {g.budget === null ? "—" : `RM${f2(num(g.budget))}`}
                                                    {g.budgetUsagePct !== null && g.budgetUsagePct !== undefined ? ` (${f0(num(g.budgetUsagePct))}%)` : ""}
                                                  </td>
                                                  <td className="px-1 py-0.5 text-right tabular-nums">{f0(num(g.metrics?.impressions))}</td>
                                                  <td className="px-1 py-0.5 text-right tabular-nums">{f0(num(g.metrics?.video_watched_6s))}</td>
                                                  <td className="px-1 py-0.5 text-right tabular-nums">{f0(num(g.metrics?.likes))}</td>
                                                  <td className="px-1 py-0.5 text-right tabular-nums">{f0(num(g.metrics?.shares))}</td>
                                                  <td className="px-1 py-0.5 text-right tabular-nums">{f0(num(g.metrics?.follows))}</td>
                                                  <td className="px-1 py-0.5 text-right tabular-nums">{f0(num(g.metrics?.profile_visits))}</td>
                                                </tr>
                                              ))}
                                            </tbody>
                                          </table>
                                        ) : (!ag?.error && ag ? <span className="text-zinc-500">Tiada adgroup untuk kempen ini.</span> : null)}
                                      </td>
                                    </tr>
                                  )}
                                </Fragment>
                              );
                            })}
                          </tbody>
                        </table>
                      </div>
                    </>
                  ) : (
                    <div className="text-zinc-500">
                      {adsLoading ? "Memuatkan…" : "Tiada baris auction untuk julat ini (cron ttam-sync mengisi setiap jam)."}
                    </div>
                  ))}
                </div>
              );
            })()}
          </div>
        );
      })()}

      {tab === "evergreen" && (() => {
        if (evLoading) return (<div className="rounded-xl border border-zinc-800 bg-zinc-900 p-4 text-[12px] text-zinc-400">Memuatkan 3 bulan penuh data organik…</div>);
        if (!evData || evData.error) return (<div className="rounded-xl border border-zinc-800 bg-zinc-900 p-4 text-[12px] text-zinc-400">{evData?.error ?? "Belum dimuat — buka tab ini semula."}</div>);
        const months: string[] = evData.months ?? [];
        const mShort = months.map((mo: string) => new Date(mo + "T00:00:00").toLocaleDateString("ms-MY", { month: "short" }));
        const mLong = months.map((mo: string) => new Date(mo + "T00:00:00").toLocaleDateString("ms-MY", { month: "long", year: "numeric" }));
        // Full rule (doc 04): age ≥60d, ≥3 orders in ≥2 of last 3 FULL months,
        // combined ROI ≥2.86; Kuat = all three months. Zero-cost (organic-only)
        // videos pass ROI (tiada belanja = tidak boleh gagal ROI).
        const evRowsAll = ((evData.rows ?? []) as any[]).map((r: any) => {
          const age = ageD(r.posted_api ?? r.posted_from_id);
          const ms = [Number(r.o1 ?? 0), Number(r.o2 ?? 0), Number(r.o3 ?? 0)];
          const hits = ms.filter((v) => v >= 3).length;
          const cost = num(r.gmvmax_cost);
          const gmv = num(r.gmv);
          const roi = cost > 0 ? gmv / cost : null;
          const roiPass = roi === null || roi >= 2.86;
          const untung = gmv * 0.35 - cost;
          const st = age === null ? "Umur tidak diketahui" : age < 60 ? "Belum layak" : !roiPass ? "Belum layak" : hits >= 3 ? "Evergreen kuat" : hits >= 2 ? "Evergreen" : "Belum layak";
          return { r: { ...r, untung, roi }, age, ms, hits, roi, st };
        });
        const evList = evRowsAll.filter((x: any) => x.st === "Evergreen kuat" || x.st === "Evergreen");
        const nKuat = evList.filter((x: any) => x.st === "Evergreen kuat").length;
        const byUntung = [...evList].sort((a: any, b: any) => num(b.r.untung) - num(a.r.untung));
        const top5 = byUntung.slice(0, 5);
        const sellRows = evRowsAll.filter((x: any) => num(x.r.orders) > 0 || num(x.r.gmv) > 0);
        const gmvEv = evList.reduce((s: number, x: any) => s + num(x.r.gmv), 0);
        const gmvTot = evRowsAll.reduce((s: number, x: any) => s + num(x.r.gmv), 0);
        const costEv = evList.reduce((s: number, x: any) => s + num(x.r.gmvmax_cost), 0);
        const oth = sellRows.filter((x: any) => x.st !== "Evergreen kuat" && x.st !== "Evergreen");
        const gmvOth = oth.reduce((s: number, x: any) => s + num(x.r.gmv), 0);
        const costOth = oth.reduce((s: number, x: any) => s + num(x.r.gmvmax_cost), 0);
        const roiEv = costEv > 0 ? gmvEv / costEv : null;
        const roiOth = costOth > 0 ? gmvOth / costOth : null;
        const ages = evList.map((x: any) => x.age).filter((a: any) => a !== null) as number[];
        const avgAge = ages.length ? ages.reduce((a, b) => a + b, 0) / ages.length : NaN;
        const acctCount: Record<string, number> = {};
        evList.forEach((x: any) => { const k = String(x.r.username ?? "—"); acctCount[k] = (acctCount[k] ?? 0) + 1; });
        const acctMode = Object.entries(acctCount).sort((a, b) => b[1] - a[1])[0] ?? null;
        const replyN = evList.filter((x: any) => /^\s*replying to @/i.test(String(x.r.caption ?? ""))).length;
        const dateTok = /\d{1,2}[-/]\d{1,2}|promo|diskaun|diskon|\blive\b|hari ini|esok|hari terakhir|tarikh|join live|jam \d/i;
        const timelessN = evList.filter((x: any) => !dateTok.test(String(x.r.caption ?? ""))).length;
        const top1share = gmvEv > 0 && top5.length ? (num(top5[0].r.gmv) / gmvEv) * 100 : NaN;
        const evShareSell = sellRows.length ? (evList.length / sellRows.length) * 100 : NaN;
        const evShareGmv = gmvTot > 0 ? (gmvEv / gmvTot) * 100 : NaN;
        return (
        <div>
          <div className="mb-3 rounded-xl border border-zinc-800 bg-zinc-950 p-3">
            <h3 className="font-medium text-zinc-100">5 video Evergreen terbaik</h3>
            <p className="mb-2 text-[11px] text-zinc-500">
              Disusun ikut untung selepas ads. Tekan petak video untuk main + analisis.
              Bulan dinilai: {mLong.join(", ")} — 3 bulan penuh terakhir (data tersedia hingga {evData.maxDate ?? "—"}).
              {evList.length ? ` ${evList.length} Evergreen (${nKuat} kuat) daripada ${evRowsAll.length} video.` : ` Tiada Evergreen dalam 3 bulan ini (${evRowsAll.length} video).`}
            </p>
            <div className="space-y-2">
              {top5.map((x: any, idx: number) => {
                const r = x.r;
                const open = openId === r.video_id;
                const posted = String(r.posted_api ?? r.posted_from_id ?? "").slice(0, 10) || "—";
                const o1k = num(r.views) > 0 ? (num(r.orders) / num(r.views)) * 1000 : 0;
                const isReply = /^\s*replying to @/i.test(String(r.caption ?? ""));
                const isAuthority = /doktor|\bdr\b|pakar/i.test(String(r.caption ?? ""));
                const winSignals: string[] = [];
                if (isReply) winSignals.push("format balas komen (menjawab soalan penonton)");
                if (isAuthority) winSignals.push("penanda doktor (authority)");
                if (x.roi !== null && x.roi >= 8) winSignals.push(`ROI iklan ${x.roi.toFixed(1)}, jauh melepasi pulang modal`);
                if (x.age !== null && x.age >= 60) winSignals.push(`masih menjual ${x.age} hari selepas post (evergreen)`);
                const kuat = x.st === "Evergreen kuat";
                return (
                  <div key={r.video_id} onClick={() => setOpenId(open ? null : r.video_id)} className={`cursor-pointer rounded-xl border px-3 py-2 ${idx === 0 ? "border-amber-300/60 bg-amber-200/10" : "border-zinc-800 bg-zinc-900 hover:border-zinc-600"}`}>
                    <div className="flex items-center gap-3">
                      <span className={`flex h-7 w-7 shrink-0 items-center justify-center rounded-full text-xs font-bold ${idx === 0 ? "bg-amber-300 text-zinc-900" : "bg-orange-400/20 text-orange-200"}`}>{idx + 1}</span>
                      <button
                        onClick={(e) => { e.stopPropagation(); setOpenId(open ? null : r.video_id); }}
                        title={open ? "Close" : "Open video + data"}
                        className="h-10 w-10 shrink-0 overflow-hidden rounded-lg bg-zinc-800 hover:bg-zinc-700"
                      >
                        {open ? (
                          <span className="flex h-full w-full items-center justify-center text-xs text-zinc-300">✕</span>
                        ) : r.cover_url ? (
                          /* eslint-disable-next-line @next/next/no-img-element */
                          <img src={r.cover_url} alt="" className="h-full w-full object-cover" loading="lazy" />
                        ) : (
                          <span className="flex h-full w-full items-center justify-center text-zinc-400">▶</span>
                        )}
                      </button>
                      <div className="min-w-0 flex-1">
                        <div className="truncate font-medium text-zinc-100" title={r.caption ?? r.video_id}>{(r.caption ?? "").slice(0, 90) || r.video_id}</div>
                        <div className="flex items-center gap-1 font-mono text-[10px] text-zinc-600" title={r.video_id}>
                          <span>{r.video_id}</span>
                          <button onClick={(e) => { e.stopPropagation(); copyText(String(r.video_id)); }} title="Copy post ID" className="rounded px-0.5 text-zinc-400 hover:bg-zinc-800 hover:text-zinc-200">⧉</button>
                        </div>
                        <div className="text-[11px] text-zinc-500">{r.username ?? "—"} · dipost {posted}{x.age !== null ? ` (${x.age} hari)` : ""}</div>
                      </div>
                      <span className={`hidden shrink-0 rounded-full px-2 py-0.5 text-[10px] font-medium sm:inline ${kuat ? "bg-emerald-400 text-zinc-900" : "bg-emerald-900 text-emerald-200"}`}>{x.st}</span>
                      <div className="shrink-0 text-right tabular-nums">
                        <div className="text-[10px] text-zinc-500">GMV</div>
                        <div className="text-sm font-semibold text-zinc-100">RM{f0(num(r.gmv))}</div>
                      </div>
                      <div className="hidden shrink-0 text-right tabular-nums sm:block">
                        <div className="text-[10px] text-zinc-500">ROI</div>
                        <div className="text-sm font-semibold text-zinc-100">{x.roi === null ? "—" : x.roi.toFixed(1)}</div>
                      </div>
                      <div className="shrink-0 text-right tabular-nums">
                        <div className="text-[10px] text-zinc-500">Untung</div>
                        <div className="text-sm font-semibold text-zinc-100">RM{f0(num(r.untung))}</div>
                      </div>
                    </div>
                    {open && (
                      <div onClick={(e) => e.stopPropagation()} className="mt-2 flex flex-col gap-2 rounded-lg bg-black/30 p-2 sm:flex-row">
                        <iframe
                          key={r.video_id}
                          src={`https://www.tiktok.com/player/v1/${r.video_id}?embed_from=oembed&music_info=1&description=1`}
                          className="aspect-[325/578] w-40 shrink-0 rounded-lg sm:w-48"
                          allow="accelerometer; autoplay; clipboard-write; encrypted-media; fullscreen; gyroscope; picture-in-picture; web-share"
                          allowFullScreen
                          loading="lazy"
                          title={`TikTok video ${r.video_id}`}
                        />
                        <div className="min-w-0 flex-1 text-[12px]">
                          <div className="rounded-lg bg-zinc-100 p-3 text-zinc-900">
                            <div className="flex items-center gap-2">
                              <span className="flex h-7 w-7 items-center justify-center rounded-full bg-red-100 font-bold text-red-500">{String(r.username ?? "?").slice(0, 1).toUpperCase()}</span>
                              <div>
                                <div className="font-medium">{r.username ?? "—"}</div>
                                <div className="text-[11px] text-zinc-500">@{r.username ?? "—"} · dipost {posted}{x.age !== null ? ` (${x.age} hari lalu)` : ""}</div>
                              </div>
                            </div>
                            <div className="mt-2 leading-relaxed">{linkTags(String(r.caption ?? r.video_id))}</div>
                          </div>
                          <div className="mt-2">
                            <div className="font-medium text-zinc-200">Kenapa Evergreen:<Hint text="Auto-ditulis daripada angka video ini dalam 3 bulan ini. Bukan penilaian manusia." /></div>
                            <div className="mt-1 text-zinc-400">GMV RM{f0(num(r.gmv))} daripada {f0(num(r.orders))} order, menjual pada {r.days} hari — dipost {posted}{x.age !== null ? ` (${x.age} hari lalu)` : ""}.<Hint text="Video lama yang masih menjual tanpa dibuat semula. Umur dari tarikh post Shop (post ID bila tiada)." /></div>
                            <div className="text-zinc-400">Bulanan: {x.ms[0]}/{x.ms[1]}/{x.ms[2]} order ({mShort.join("/")}).<Hint text="Order setiap bulan penuh. Kuat = ≥3 order ketiga-tiga bulan; Evergreen = ≥3 order sekurang-kurangnya 2 bulan." /></div>
                            <div className="text-zinc-400">Penonton masih beli: {f2(o1k)} order setiap 1k tontonan.<Hint text="Kadar beli = order ÷ tontonan × 1000 (3 bulan ini)." /></div>
                            <div className="text-zinc-400">Untung RM{f0(num(r.untung))} (GMV × 0.35 − kos ads RM{f0(num(r.gmvmax_cost))}){x.roi !== null ? ` · ROI ${x.roi.toFixed(1)}` : " · tiada kos ads — lulus ROI automatik"}.<Hint text="Untung = GMV × 0.35 − kos ads (margin 35% andaian). ROI = GMV ÷ kos; tiada belanja = tidak boleh gagal ROI." /></div>
                          </div>
                          {winSignals.length > 0 && (
                            <div className="mt-2">
                              <div className="font-medium text-zinc-200">Kenapa boleh menang:<Hint text="Isyarat dalam susunan tetap: format balas komen, penanda doktor, ROI jauh melepasi, evergreen." /></div>
                              {winSignals.map((s, i) => <div key={i} className="text-zinc-400">Isyarat {i + 1}: {s}.</div>)}
                            </div>
                          )}
                          <div className="mt-2 text-[11px] text-zinc-500">Had: tak tonton visual (potongan, teks atas skrin, ekspresi). Kata-kata seperti "hook kuat" bermaksud angka tinggi, bukan penilaian kreatif.</div>
                          <a href={`https://www.tiktok.com/@_/video/${r.video_id}`} target="_blank" rel="noreferrer" className="mt-2 inline-block rounded-lg bg-sky-600 px-3 py-1 font-medium text-white hover:bg-sky-500">Buka di TikTok</a>
                        </div>
                      </div>
                    )}
                  </div>
                );
              })}
              {top5.length === 0 && (
                <p className="text-[12px] text-zinc-500">Tiada video layak Evergreen dalam 3 bulan ini.</p>
              )}
            </div>
          </div>
          {evList.length > 0 && (
          <div className="rounded-xl border border-amber-300/60 bg-amber-100 p-3 text-[12px] leading-relaxed text-zinc-900">
            <div className="font-medium">💡 Analisis: kenapa video ini Evergreen</div>
            <div className="mt-1">{evList.length} video Evergreen menjual dalam tempoh ini ({nKuat} Evergreen kuat daripada {evList.length} keseluruhan). Mereka {Number.isFinite(evShareSell) ? `${evShareSell.toFixed(1)}%` : "—"} daripada video yang menjual tetapi membawa {Number.isFinite(evShareGmv) ? `${evShareGmv.toFixed(1)}%` : "—"} GMV video.<Hint text="Evergreen = umur ≥60 hari + ≥3 order dalam ≥2 bulan penuh. Kuat = ketiga-tiga bulan. Menjual = ≥1 order atau GMV > 0." /></div>
            <div>ROI gabungan Evergreen {roiEv !== null ? roiEv.toFixed(1) : "— (tiada kos ads)"} berbanding {roiOth !== null ? roiOth.toFixed(1) : "—"} bagi video lain. Purata umur {Number.isFinite(avgAge) ? `${Math.round(avgAge)} hari` : "—"}: video lama boleh terus menjual tanpa dibuat semula.<Hint text="ROI gabungan = jumlah GMV ÷ jumlah kos ads grup. — = grup tiada belanja GMV Max." /></div>
            <div>Ciri sempurna: format balas komen {replyN} daripada {evList.length}{acctMode ? `, akaun paling kerap ${acctMode[0]} (${acctMode[1]})` : ""}, caption tidak menyebut tarikh {timelessN} daripada {evList.length} — jadi tidak luput.<Hint text="Timeless = caption tiada tarikh, hari, jam live atau promo. Kiraan auto daripada teks, bukan tontonan visual." /></div>
            <div>Kenapa mereka kekal menjual: jawapan kepada soalan yang pembeli sentiasa ada (kesan, cara guna, kesesuaian), bukan promo sementara. Ini tekaan berasas daripada caption; sahkan dengan menonton video.</div>
            <div>Amaran 1: video teratas sahaja membawa {Number.isFinite(top1share) ? `${top1share.toFixed(1)}%` : "—"} GMV Evergreen, jadi bahagian GMV condong kepadanya.</div>
            <div>Amaran 2: ujian merentas tiga bulan penuh {mShort.join("–")}. Status dikira semula bila bulan berganti.</div>
          </div>
          )}
        </div>
        );
      })()}
      {fetchProg && (() => {
        const endTs = fetchProg.finishedAt ?? fetchNow ?? fetchProg.startedAt;
        const elapsed = Math.max(0, Math.floor((endTs - fetchProg.startedAt) / 1000));
        const finished = !!fetchProg.finishedAt;
        const eta = !finished && fetchProg.total > 1 && fetchProg.done > 0
          ? Math.max(0, Math.round((elapsed / fetchProg.done) * (fetchProg.total - fetchProg.done)))
          : null;
        const pct = fetchProg.total ? Math.round((fetchProg.done / fetchProg.total) * 100) : 0;
        const indeterminate = !finished && fetchProg.done === 0;
        return (
        <div className="fixed bottom-4 right-4 z-[60] w-72 rounded-xl border border-zinc-700 bg-zinc-900 p-3 shadow-xl">
          <div className="flex items-center justify-between text-sm font-medium text-zinc-100">
            <span>{finished ? `Done ✓ ${fetchProg.done}/${fetchProg.total} · ${elapsed}s` : `Fetching Shop… ${fetchProg.done}/${fetchProg.total} · ${elapsed}s`}</span>
            {fetchProg.total > 1 && !finished && (
            <button
              onClick={() => { fetchCancelRef.current = true; }}
              className="rounded border border-zinc-700 px-2 py-0.5 text-xs text-zinc-200 hover:bg-zinc-800"
            >Cancel</button>
            )}
          </div>
          <div className="mt-2 h-1.5 overflow-hidden rounded-full bg-zinc-800">
            {indeterminate
              ? <div className="h-full w-1/4 animate-pulse rounded-full bg-emerald-500" />
              : <div className="h-full bg-emerald-500 transition-all" style={{ width: `${pct}%` }} />}
          </div>
          <div className="mt-1.5 text-[11px] text-zinc-400">{fetchProg.label}{eta !== null ? ` · ≈${eta}s left` : ""}</div>
          {fetchProg.failed.length > 0 && (
            <div className="mt-1 text-[11px] text-amber-300">{fetchProg.failed.length} slice(s) failed: {fetchProg.failed.join(", ")}</div>
          )}
        </div>
        );
      })()}
    </main>
  );
}
