"use client";

import { useEffect, useRef, useState } from "react";
import { toast } from "../toast";

// Design language: "instrument ledger" - square hairline surfaces, mono
// numerals, no shadows, no gradient washes. One signature device: the
// stress-test ruler (worst-case floor vs target). Sequence numbering is
// real here: inputs -> verdict -> advisor -> history.

const panel = "border border-zinc-800/90 bg-zinc-900/25";
const inputCls =
  "w-full rounded-none border border-zinc-800 bg-transparent px-2 py-1 text-sm text-zinc-100 font-mono focus:border-zinc-500 focus:outline-none";
const labelCls = "text-[11px] font-medium text-zinc-500";
const thCls =
  "text-left text-[11px] font-medium text-zinc-500 px-2 py-1.5 border-b border-zinc-800 whitespace-nowrap";
const tdCls = "px-2 py-1.5 border-b border-zinc-900 align-middle";
const numCls = "px-2 py-1.5 border-b border-zinc-900 text-right tabular-nums font-mono text-[13px]";
const btnCls =
  "rounded-none border border-zinc-700 px-3 py-1.5 text-sm text-zinc-300 hover:border-zinc-400 hover:text-white disabled:opacity-40 disabled:cursor-not-allowed";
const btnPrimary =
  "rounded-none bg-zinc-100 text-zinc-900 px-3 py-1.5 text-sm font-medium hover:bg-white disabled:opacity-40 disabled:cursor-not-allowed";
const tabCls = (on: boolean) =>
  `rounded-none px-2.5 py-1 text-xs border ${on ? "bg-zinc-100 text-zinc-900 border-zinc-100" : "border-zinc-800 text-zinc-400 hover:border-zinc-500"}`;

const fmt = (v: unknown) => {
  const n = Number(v);
  return Number.isFinite(n) ? n.toFixed(2) : "—";
};
const rm = (v: unknown) => `RM ${fmt(v)}`;

type Day = { date: string; revenue: number; baseCost: number; boostCost: number | null };
type AdvisorItem = { item_id: string; name: string | null; acct: string | null; spend: number; orders: number; revenue: number; imp: number; clicks: number; v6: number };

function mytToday() {
  return new Date(Date.now() + 8 * 3600 * 1000).toISOString().slice(0, 10);
}
function addDays(dateStr: string, delta: number) {
  return new Date(Date.parse(dateStr + "T00:00:00Z") + delta * 86400000).toISOString().slice(0, 10);
}
function advisorRange(days: number) {
  const end = addDays(mytToday(), -1);
  return { start: addDays(end, -(days - 1)), end };
}
function roiOf(x: { spend: number; revenue: number }) {
  return x.spend > 0 ? x.revenue / x.spend : 0;
}
// Rates need volume: under 1,000 impressions a percentage is noise.
const MIN_IMP = 1000;
const rate = (v: number, imp: number) => (imp >= MIN_IMP && Number.isFinite(v) ? v.toFixed(2) + "%" : "n/a");
function agg(list: AdvisorItem[]) {
  const s = list.reduce(
    (a, x) => ({
      spend: a.spend + x.spend, orders: a.orders + x.orders, rev: a.rev + x.revenue,
      imp: a.imp + x.imp, clicks: a.clicks + x.clicks, v6w: a.v6w + x.v6 * x.imp,
    }),
    { spend: 0, orders: 0, rev: 0, imp: 0, clicks: 0, v6w: 0 }
  );
  return {
    n: list.length, spend: s.spend, orders: s.orders, revenue: s.rev, imp: s.imp,
    roi: s.spend > 0 ? s.rev / s.spend : 0,
    cpm: s.imp > 0 ? (s.spend / s.imp) * 1000 : 0,
    ctr: s.imp > 0 ? (s.clicks / s.imp) * 100 : 0,
    v6: s.imp > 0 ? s.v6w / s.imp : 0,
  };
}
// Locked verdict templates (repo guardrails): Kill ROI<5 (+RM50) or 0 orders
// at RM50; Scale ROI>=7 + 3 orders; Watch 5-6.9 or below RM50.
function verdictOf(x: { spend: number; orders: number; revenue: number }) {
  const roi = roiOf(x);
  if (x.spend >= 50) {
    if (roi < 5 || x.orders === 0) return "KILL";
    if (roi >= 7 && x.orders >= 3) return "SCALE";
    return "WATCH";
  }
  return "WATCH (<50)";
}
const VERDICT_CLS: Record<string, string> = {
  KILL: "text-red-300 border-red-800",
  SCALE: "text-emerald-300 border-emerald-800",
  WATCH: "text-amber-300 border-amber-800",
  "WATCH (<50)": "text-zinc-400 border-zinc-700",
};

function SectionHead({ n, title, right }: { n: string; title: string; right?: React.ReactNode }) {
  return (
    <div className="flex flex-wrap items-baseline justify-between gap-2 border-b border-zinc-800 px-3 py-2">
      <h2 className="text-sm font-semibold text-zinc-200">
        <span className="mr-2 font-mono text-[11px] text-amber-300/80">{n}</span>
        {title}
      </h2>
      {right}
    </div>
  );
}

// The signature device: where your stress-tested floor lands against the
// target ROI. Target = thin tick; needle = your worst case.
function StressRuler({ floor, target }: { floor: number; target: number }) {
  const max = Math.max(floor, target) * 1.3 || 1;
  const pos = Math.min(floor / max, 1) * 100;
  const t = Math.min(target / max, 1) * 100;
  const ok = floor >= target;
  return (
    <div className="pt-2">
      <div className="relative h-6">
        <div className="absolute inset-x-0 top-3 h-px bg-zinc-700" />
        {[0, 50, 100].map((p) => (
          <div key={p} className="absolute top-2 h-2 w-px bg-zinc-800" style={{ left: `${p}%` }} />
        ))}
        <div className="absolute top-1 h-4 w-px bg-zinc-300" style={{ left: `${t}%` }} />
        <div
          className={`absolute top-0.5 h-5 w-[3px] ${ok ? "bg-emerald-400" : "bg-red-400"}`}
          style={{ left: `calc(${pos}% - 1.5px)` }}
        />
      </div>
      <div className="flex justify-between font-mono text-[10px] text-zinc-600">
        <span>0</span>
        <span className="text-zinc-400">target {target.toFixed(2)}</span>
        <span>{max.toFixed(2)}</span>
      </div>
    </div>
  );
}

export default function BoostCalculatorPage() {
  const [campaigns, setCampaigns] = useState<any[]>([]);
  const [campaignId, setCampaignId] = useState("");
  const [days, setDays] = useState<Day[]>([]);
  const [params, setParams] = useState({ targetRoi: 6, budgetPerCreative: 10, currentActive: 0, currentBoostBudget: 0 });
  const [boost, setBoost] = useState<any>(null);
  const [history, setHistory] = useState<any[]>([]);
  const [outputs, setOutputs] = useState<any>(null);
  const [loading, setLoading] = useState(false);
  const [busy, setBusy] = useState(false);
  const [msg, setMsg] = useState<string | null>(null);

  // Boost Advisor (staged creative scan)
  const [advisorDays, setAdvisorDays] = useState(3);
  const [advisorItems, setAdvisorItems] = useState<Record<string, AdvisorItem>>({});
  const [advisorProgress, setAdvisorProgress] = useState<{ fetched: number; total: number } | null>(null);
  const [advisorNextPage, setAdvisorNextPage] = useState<number | null>(null);
  const [advisorBusy, setAdvisorBusy] = useState(false);
  const [advisorErr, setAdvisorErr] = useState<string | null>(null);
  const stopRef = useRef(false);

  // Boost changes planner: read-only projection, owner applies edits in Ads Manager.
  const [boostPlan, setBoostPlan] = useState<Record<string, { action: "keep" | "reduce" | "remove"; budget?: number }>>({});
  const [projected, setProjected] = useState<any>(null);
  const [projBusy, setProjBusy] = useState(false);

  useEffect(() => {
    fetch("/api/boost-calculator", { cache: "no-store" })
      .then(async (r) => {
        const body = await r.json();
        if (!r.ok) throw new Error(body.error ?? "campaign list failed");
        setCampaigns(body.campaigns ?? []);
      })
      .catch((e) => setMsg(e instanceof Error ? e.message : "campaign list failed"));
  }, []);

  async function loadCampaign(id: string) {
    setCampaignId(id);
    setOutputs(null);
    setMsg(null);
    setAdvisorItems({});
    setAdvisorProgress(null);
    setAdvisorNextPage(null);
    setAdvisorErr(null);
    setBoostPlan({});
    setProjected(null);
    if (!id) { setDays([]); setBoost(null); setHistory([]); return; }
    setLoading(true);
    try {
      const r = await fetch(`/api/boost-calculator?campaign_id=${encodeURIComponent(id)}`, { cache: "no-store" });
      const body = await r.json();
      if (!r.ok) throw new Error(body.error ?? "auto-fill failed");
      setDays(body.days ?? []);
      setParams({
        targetRoi: body.params?.targetRoi ?? 6,
        budgetPerCreative: body.params?.budgetPerCreative ?? 10,
        currentActive: body.params?.currentActive ?? 0,
        currentBoostBudget: body.params?.currentBoostBudget ?? 0,
      });
      setBoost(body.boost ?? null);
      setHistory(body.history ?? []);
    } catch (e) {
      setMsg(e instanceof Error ? e.message : "auto-fill failed");
    } finally {
      setLoading(false);
    }
  }

  async function calculate(save: boolean) {
    if (!campaignId || !days.length) return;
    setBusy(true);
    setMsg(null);
    try {
      const campaign = campaigns.find((c) => c.campaign_id === campaignId);
      const r = await fetch("/api/boost-calculator", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          campaign_id: campaignId,
          campaign_name: campaign?.campaign_name ?? null,
          days,
          params,
          boost_snapshot: boost,
          save,
        }),
      });
      const body = await r.json();
      if (!r.ok) throw new Error(body.error ?? "calculate failed");
      setOutputs(body.outputs);
      if (save && body.saved) {
        toast("Run saved to history");
        await loadCampaign(campaignId);
        setOutputs(body.outputs);
      }
    } catch (e) {
      const m = e instanceof Error ? e.message : "calculate failed";
      setMsg(m);
      toast(m, "err");
    } finally {
      setBusy(false);
    }
  }

  const num = (v: string) => (v === "" ? 0 : Number(v));

  const byName = (a: any, b: any) => String(a.campaign_name).localeCompare(String(b.campaign_name));
  const activeCampaigns = campaigns.filter((c) => c.operation_status === "ENABLE").sort(byName);
  const disabledCampaigns = campaigns.filter((c) => c.operation_status !== "ENABLE").sort(byName);

  // Staged scan: 10 report pages per request, client merges until done/Stop.
  async function fetchCandidates(reset: boolean) {
    if (!campaignId) return;
    setAdvisorBusy(true);
    setAdvisorErr(null);
    stopRef.current = false;
    const merged: Record<string, AdvisorItem> = reset ? {} : { ...advisorItems };
    let fetchedPages = reset ? 0 : advisorProgress?.fetched ?? 0;
    let page: number | null = reset ? 1 : advisorNextPage ?? 1;
    if (reset) { setAdvisorItems({}); setAdvisorProgress(null); }
    try {
      const { start, end } = advisorRange(advisorDays);
      while (page) {
        const r: Response = await fetch("/api/boost-calculator", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ action: "candidates", campaign_id: campaignId, start, end, start_page: page, max_pages: 10 }),
        });
        const body: any = await r.json();
        if (!r.ok) throw new Error(body.error ?? "candidate fetch failed");
        for (const it of body.items ?? []) merged[it.item_id] = it;
        fetchedPages += body.pages_fetched ?? 0;
        setAdvisorItems({ ...merged });
        setAdvisorProgress({ fetched: fetchedPages, total: body.total_page ?? 0 });
        setAdvisorNextPage(body.next_page ?? null);
        page = body.next_page ?? null;
        if (stopRef.current) break;
      }
    } catch (e) {
      setAdvisorErr(e instanceof Error ? e.message : "candidate fetch failed");
    } finally {
      setAdvisorBusy(false);
    }
  }

  // Advisor derivations
  const boosted = (boost?.sessions ?? []) as Array<{ session_id: string; item_id: string | null; budget: number }>;
  const boostedIds = new Set(boosted.map((s) => s.item_id).filter(Boolean) as string[]);
  const safeSlots = outputs ? Math.max(0, Number(outputs.safeCreatives)) : 10;
  const suggestions = Object.values(advisorItems)
    .filter((x) => !boostedIds.has(x.item_id))
    .sort((a, b) => {
      const ao = a.orders > 0 ? 1 : 0;
      const bo = b.orders > 0 ? 1 : 0;
      if (ao !== bo) return bo - ao;
      return roiOf(b) - roiOf(a);
    })
    .slice(0, safeSlots);
  const baseAgg = agg(Object.values(advisorItems).filter((x) => !boostedIds.has(x.item_id)));
  const boostAgg = agg(Object.values(advisorItems).filter((x) => boostedIds.has(x.item_id)));

  // Boost changes planner (read-only: projects only, never writes).
  const boostByItem = new Map<string, { budget: number; sessions: number }>();
  for (const s of boosted) {
    if (!s.item_id) continue;
    const cur = boostByItem.get(s.item_id) ?? { budget: 0, sessions: 0 };
    cur.budget += s.budget;
    cur.sessions += 1;
    boostByItem.set(s.item_id, cur);
  }
  // Minimum RM5 per creative: reduce clamps to [5, current], RM0 means Remove.
  const plannedBudgetOf = (itemId: string, current: number) => {
    const p = boostPlan[itemId];
    if (!p || p.action === "keep") return current;
    if (p.action === "remove") return 0;
    return Math.min(Math.max(p.budget ?? 5, 5), current);
  };
  const plannedActive = [...boostByItem.entries()].filter(([id, v]) => plannedBudgetOf(id, v.budget) > 0).length;
  const plannedBudget = [...boostByItem.entries()].reduce((a, [id, v]) => a + plannedBudgetOf(id, v.budget), 0);
  const currentBoostBudget = Number(boost?.budget ?? 0);
  const removedValue = Math.max(0, currentBoostBudget - plannedBudget);
  const planDraft = [...boostByItem.entries()]
    .filter(([id]) => (boostPlan[id]?.action ?? "keep") !== "keep")
    .map(([id, v]) => (boostPlan[id]?.action === "remove" ? `remove ${id}` : `reduce ${id} to RM${plannedBudgetOf(id, v.budget)}`))
    .join(" · ");

  useEffect(() => {
    if (!campaignId || !days.length || removedValue === 0) { setProjected(null); return; }
    const timer = setTimeout(async () => {
      setProjBusy(true);
      try {
        const r = await fetch("/api/boost-calculator", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            campaign_id: campaignId, days,
            params: { ...params, currentActive: plannedActive, currentBoostBudget: plannedBudget },
            save: false,
          }),
        });
        const body = await r.json();
        if (r.ok) setProjected(body.outputs);
      } catch { /* projection is best-effort */ } finally {
        setProjBusy(false);
      }
    }, 500);
    return () => clearTimeout(timer);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [boostPlan, days, params, campaignId]);

  return (
    <main className="min-h-screen bg-zinc-950 text-zinc-100">
      <div className="mx-auto max-w-6xl px-4 py-6 space-y-5">
        <header className="flex flex-wrap items-end justify-between gap-3 border-b border-zinc-800 pb-3">
          <div>
            <h1 className="text-xl font-semibold tracking-tight">Boost calculator</h1>
            <p className="mt-0.5 max-w-xl text-sm text-zinc-500">
              How many creatives can you boost before the worst-case day drops under your ROI floor.
            </p>
          </div>
          <div className="text-right font-mono text-[11px] text-zinc-500">
            <div>shop 1 · Dr Samhan</div>
            {boost && <div className="text-zinc-300">{boost.count} boosted · RM {fmt(boost.budget)}/day</div>}
          </div>
        </header>

        <div className="flex flex-wrap items-center gap-2">
          <label className={labelCls}>Campaign</label>
          <select className={inputCls + " max-w-xl"} value={campaignId} onChange={(e) => loadCampaign(e.target.value)}>
            <option value="">Select a campaign…</option>
            {activeCampaigns.length > 0 && (
              <optgroup label={`Active (${activeCampaigns.length})`}>
                {activeCampaigns.map((c) => (
                  <option key={c.campaign_id} value={c.campaign_id}>{c.campaign_name}</option>
                ))}
              </optgroup>
            )}
            {disabledCampaigns.length > 0 && (
              <optgroup label={`Disabled (${disabledCampaigns.length})`}>
                {disabledCampaigns.map((c) => (
                  <option key={c.campaign_id} value={c.campaign_id}>{c.campaign_name}</option>
                ))}
              </optgroup>
            )}
          </select>
          {loading && <span className="text-xs text-zinc-500">auto-filling 3 days + boost sessions…</span>}
          {boost?.error && <span className="text-xs text-amber-300">session pull failed: {boost.error}</span>}
        </div>

        {msg && <div className="border border-red-900 bg-red-950/30 px-3 py-2 text-sm text-red-300">{msg}</div>}

        <div className="grid gap-4 lg:grid-cols-[minmax(0,1fr)_340px]">
          <div className="space-y-4">
            {days.length > 0 && (
              <section className={panel}>
                <SectionHead
                  n="01"
                  title="Inputs"
                  right={<span className="text-[11px] text-zinc-500">auto-filled · editable · base cost is an estimate</span>}
                />
                <div className="overflow-x-auto">
                  <table className="w-full text-sm">
                    <thead>
                      <tr>
                        <th className={thCls}>Day</th>
                        <th className={thCls}>Revenue</th>
                        <th className={thCls}>Cost (base)</th>
                        <th className={thCls}>Cost (with boost)</th>
                        <th className={thCls + " text-right"}>ROI (base)</th>
                        <th className={thCls + " text-right"}>ROI (with boost)</th>
                      </tr>
                    </thead>
                    <tbody>
                      {days.map((d, i) => (
                        <tr key={d.date}>
                          <td className={tdCls + " whitespace-nowrap font-mono text-[12px] text-zinc-500"}>{d.date}</td>
                          <td className={tdCls}>
                            <input className={inputCls + " w-28"} type="number" value={d.revenue}
                              onChange={(e) => setDays((prev) => prev.map((x, j) => (j === i ? { ...x, revenue: num(e.target.value) } : x)))} />
                          </td>
                          <td className={tdCls}>
                            <input className={inputCls + " w-28"} type="number" value={d.baseCost}
                              onChange={(e) => setDays((prev) => prev.map((x, j) => (j === i ? { ...x, baseCost: num(e.target.value) } : x)))} />
                          </td>
                          <td className={tdCls}>
                            <input className={inputCls + " w-28"} type="number" placeholder="optional" value={d.boostCost ?? ""}
                              onChange={(e) => setDays((prev) => prev.map((x, j) => (j === i ? { ...x, boostCost: e.target.value === "" ? null : num(e.target.value) } : x)))} />
                          </td>
                          <td className={numCls}>{d.baseCost > 0 ? fmt(d.revenue / d.baseCost) : "—"}</td>
                          <td className={numCls}>{fmt(d.revenue / ((d.boostCost ?? d.baseCost) || 1))}</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
                <div className="grid grid-cols-2 gap-px bg-zinc-800 md:grid-cols-4">
                  {([
                    ["Target min ROI", params.targetRoi, (v: number) => setParams({ ...params, targetRoi: v }), "0.01"],
                    ["Budget / creative (RM)", params.budgetPerCreative, (v: number) => setParams({ ...params, budgetPerCreative: v }), "0.01"],
                    ["Active boosted creatives", params.currentActive, (v: number) => setParams({ ...params, currentActive: v }), "1"],
                    ["Total boost budget (RM)", params.currentBoostBudget, (v: number) => setParams({ ...params, currentBoostBudget: v }), "0.01"],
                  ] as Array<[string, number, (v: number) => void, string]>).map(([label, value, set, step]) => (
                    <div key={label} className="bg-zinc-950 p-2.5">
                      <label className={labelCls}>{label}</label>
                      <input className={inputCls + " mt-1"} type="number" step={step} value={value} onChange={(e) => set(num(e.target.value))} />
                    </div>
                  ))}
                </div>
                <div className="flex flex-wrap gap-2 px-3 py-2.5">
                  <button type="button" className={btnPrimary} disabled={busy} onClick={() => calculate(false)}>
                    {busy ? "Working…" : "Calculate"}
                  </button>
                  <button type="button" className={btnCls} disabled={busy} onClick={() => calculate(true)}>
                    Save run
                  </button>
                </div>
              </section>
            )}

            {outputs && (
              <section className={panel}>
                <SectionHead n="02" title="Stress test detail" right={<span className="text-[11px] text-zinc-500">worst case & targets</span>} />
                <dl className="grid grid-cols-1 gap-x-8 p-3 text-sm sm:grid-cols-2">
                  {([
                    ["3-day avg revenue", rm(outputs.avgRevenue)],
                    ["Avg cost (base)", rm(outputs.avgBaseCost)],
                    ["Avg cost (boost)", rm(outputs.avgBoostCost)],
                    ["ROI base", fmt(outputs.roiBase)],
                    ["ROI with boost", fmt(outputs.roiBoost)],
                    ["Lowest day sales", rm(outputs.lowestSales)],
                    ["Worst-case ad spend", rm(outputs.worstCaseSpend)],
                    ["Worst-case net cash", rm(outputs.worstCaseNetCash)],
                    ["Target daily sales", rm(outputs.targetDailySales)],
                    ["Sales needed to hold ROI", rm(outputs.targetSalesNeeded)],
                    ["Hard floor sales", rm(outputs.hardFloor)],
                  ] as Array<[string, string]>).map(([k, v]) => (
                    <div key={k} className="flex items-baseline justify-between gap-4 border-b border-zinc-900 py-1.5">
                      <dt className="text-zinc-500">{k}</dt>
                      <dd className="font-mono text-[13px] tabular-nums text-zinc-200">{v}</dd>
                    </div>
                  ))}
                </dl>
              </section>
            )}
          </div>

          <aside className="h-fit space-y-4 lg:sticky lg:top-4">
            <section className={panel}>
              <SectionHead n="●" title="Verdict" />
              {outputs ? (
                <div className="p-3">
                  <div className="flex items-end gap-3">
                    <div className={`font-mono text-5xl leading-none tracking-tight ${outputs.safeCreatives > 0 ? "text-emerald-300" : "text-red-300"}`}>
                      {outputs.safeCreatives}
                    </div>
                    <div className="pb-1 text-sm text-zinc-400">more creative{outputs.safeCreatives === 1 ? "" : "s"} can be boosted</div>
                  </div>
                  <div className="mt-3 grid grid-cols-2 gap-2 font-mono text-[12px]">
                    <div className="border border-zinc-800 p-2">
                      <div className="text-[10px] text-zinc-500">total active</div>
                      <div className="text-zinc-100">{outputs.newTotalActive}</div>
                    </div>
                    <div className="border border-zinc-800 p-2">
                      <div className="text-[10px] text-zinc-500">boost budget</div>
                      <div className="text-zinc-100">{rm(outputs.recommendedBudget)}</div>
                    </div>
                    <div className="border border-zinc-800 p-2">
                      <div className="text-[10px] text-zinc-500">floor ROI</div>
                      <div className={outputs.floorRoi >= params.targetRoi ? "text-emerald-300" : "text-red-300"}>{fmt(outputs.floorRoi)}</div>
                    </div>
                    <div className="border border-zinc-800 p-2">
                      <div className="text-[10px] text-zinc-500">target</div>
                      <div className="text-zinc-100">{fmt(params.targetRoi)}</div>
                    </div>
                  </div>
                  <StressRuler floor={Number(outputs.floorRoi)} target={Number(params.targetRoi)} />
                  <ul className="mt-4 space-y-1.5 border-t border-zinc-800 pt-3 text-[13px] leading-snug text-zinc-300">
                    {outputs.guidance.map((g: string, i: number) => (
                      <li key={i} className="flex gap-2">
                        <span className="mt-[7px] h-1 w-1 shrink-0 bg-amber-300/70" />
                        <span>{g}</span>
                      </li>
                    ))}
                  </ul>
                </div>
              ) : (
                <p className="p-3 text-sm text-zinc-500">
                  Pick a campaign, check the 3 days, then press Calculate. The stress-tested floor and the safe slot count land here.
                </p>
              )}
            </section>

            {history.length > 0 && (
              <section className={panel}>
                <SectionHead n="04" title="Run history" right={<span className="text-[11px] text-zinc-500">last 20</span>} />
                <div className="max-h-[420px] overflow-auto">
                  <table className="w-full text-sm">
                    <thead>
                      <tr>
                        <th className={thCls}>Saved</th>
                        <th className={thCls + " text-right"}>Safe</th>
                        <th className={thCls + " text-right"}>Floor</th>
                      </tr>
                    </thead>
                    <tbody>
                      {history.map((h) => (
                        <tr key={h.id} title={`total active ${h.outputs?.newTotalActive ?? "—"} · budget ${rm(h.outputs?.recommendedBudget)} · by ${h.created_by ?? "—"}`}>
                          <td className={tdCls + " whitespace-nowrap font-mono text-[11px] text-zinc-500"}>
                            {new Date(h.created_at).toLocaleString("en-MY", { timeZone: "Asia/Kuala_Lumpur", day: "2-digit", month: "short", hour: "2-digit", minute: "2-digit" })}
                          </td>
                          <td className={numCls}>{h.outputs?.safeCreatives ?? "—"}</td>
                          <td className={numCls}>{fmt(h.outputs?.floorRoi)}</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </section>
            )}
          </aside>
        </div>

        <section className={panel}>
          <SectionHead
            n="03"
            title="Boost advisor"
            right={
              <div className="flex items-center gap-2 text-xs">
                <span className="text-zinc-500">window</span>
                {[3, 7].map((d) => (
                  <button key={d} type="button" className={tabCls(advisorDays === d)} onClick={() => {
                    setAdvisorDays(d);
                    setAdvisorItems({});
                    setAdvisorProgress(null);
                    setAdvisorNextPage(null);
                  }}>
                    {d}d
                  </button>
                ))}
              </div>
            }
          />
          <p className="px-3 pt-2 text-xs text-zinc-500">
            Scores the current boost set and ranks what to boost next. The scan runs in stages (10 pages per step). 3d is fast but provisional for sales verdicts; 7d is verdict-grade.
          </p>
          <div className="flex flex-wrap items-center gap-2 px-3 py-2">
            <button type="button" className={btnPrimary} disabled={advisorBusy || !campaignId} onClick={() => fetchCandidates(true)}>
              {advisorBusy ? "Scanning…" : "Fetch creatives"}
            </button>
            {advisorNextPage && !advisorBusy && (
              <button type="button" className={btnCls} onClick={() => fetchCandidates(false)}>Fetch more</button>
            )}
            {advisorBusy && (
              <button type="button" className={btnCls} onClick={() => { stopRef.current = true; }}>Stop</button>
            )}
            {advisorProgress && (
              <span className="font-mono text-[11px] text-zinc-500">
                {advisorProgress.fetched}/{advisorProgress.total} pages · {Object.keys(advisorItems).length} spenders
              </span>
            )}
          </div>
          {advisorErr && <p className="px-3 pb-2 text-sm text-red-300">{advisorErr}</p>}

          {advisorProgress && (
            <div className="border-t border-zinc-800">
              <div className="grid gap-px bg-zinc-800 sm:grid-cols-2">
                {([
                  ["Base delivery", baseAgg, "non-boosted spenders"],
                  ["Creative boost", boostAgg, "current boost set"],
                ] as Array<[string, ReturnType<typeof agg>, string]>).map(([title, a, sub]) => (
                  <div key={title} className="bg-zinc-950 px-3 py-2">
                    <div className="flex items-baseline justify-between gap-2">
                      <span className="text-[13px] font-medium text-zinc-300">{title}</span>
                      <span className="font-mono text-[10px] text-zinc-600">{a.n} · {sub}</span>
                    </div>
                    <div className="mt-1.5 grid grid-cols-4 gap-2 font-mono text-[11px]">
                      {([
                        ["ROI", a.spend > 0 ? fmt(a.roi) : "n/a"],
                        ["CPM", a.imp > 0 ? fmt(a.cpm) : "n/a"],
                        ["CTR", rate(a.ctr, a.imp)],
                        ["6s", rate(a.v6, a.imp)],
                      ] as Array<[string, string]>).map(([k, v]) => (
                        <div key={k}>
                          <div className="text-[10px] text-zinc-600">{k}</div>
                          <div className="text-zinc-200">{v}</div>
                        </div>
                      ))}
                    </div>
                    <div className="mt-1 font-mono text-[10px] text-zinc-600">
                      spend {rm(a.spend)} · orders {a.orders} · revenue {rm(a.revenue)} · impr {a.imp.toLocaleString()}
                    </div>
                  </div>
                ))}
              </div>
              <p className="px-3 py-1 text-[10px] text-zinc-600">Observational only: boosted creatives are hand-picked, so the gap is selection, not causal lift.</p>
            </div>
          )}

          {boosted.length > 0 && (
            <div className="border-t border-zinc-800">
              <div className="flex items-baseline justify-between px-3 pt-2">
                <h3 className="text-[13px] font-medium text-zinc-300">Current boost set <span className="font-mono text-zinc-500">({boosted.length})</span></h3>
                <span className="text-[11px] text-zinc-600">base spend is an estimate</span>
              </div>
              <div className="overflow-x-auto">
                <table className="w-full text-sm">
                  <thead>
                    <tr>
                      <th className={thCls}>Creative</th>
                      <th className={thCls + " text-right"}>Budget</th>
                      <th className={thCls + " text-right"}>Base est.</th>
                      <th className={thCls + " text-right"}>Spend</th>
                      <th className={thCls + " text-right"}>Impr</th>
                      <th className={thCls + " text-right"}>CPM</th>
                      <th className={thCls + " text-right"}>CTR</th>
                      <th className={thCls + " text-right"}>6s</th>
                      <th className={thCls + " text-right"}>Orders</th>
                      <th className={thCls + " text-right"}>Revenue</th>
                      <th className={thCls + " text-right"}>ROI</th>
                      <th className={thCls}>Verdict</th>
                      <th className={thCls}>Plan</th>
                    </tr>
                  </thead>
                  <tbody>
                    {boosted.map((s) => {
                      const x = s.item_id ? advisorItems[s.item_id] : undefined;
                      const v = x ? verdictOf(x) : "NO DATA";
                      return (
                        <tr key={s.session_id}>
                          <td className={tdCls}><span className="font-mono text-[11px] text-zinc-400">{s.item_id ?? "unmapped"}</span></td>
                          <td className={numCls}>{fmt(s.budget)}</td>
                          <td className={numCls} title="estimate: total spend − boost budget (the API has no boost-spend field)">
                            {x ? fmt(Math.max(0, x.spend - s.budget)) : "—"}
                          </td>
                          <td className={numCls}>{x ? fmt(x.spend) : "—"}</td>
                          <td className={numCls}>{x ? x.imp.toLocaleString() : "—"}</td>
                          <td className={numCls}>{x && x.imp > 0 ? fmt((x.spend / x.imp) * 1000) : "—"}</td>
                          <td className={numCls}>{x ? rate(x.imp > 0 ? (x.clicks / x.imp) * 100 : 0, x.imp) : "—"}</td>
                          <td className={numCls}>{x ? rate(x.v6, x.imp) : "—"}</td>
                          <td className={numCls}>{x ? x.orders : "—"}</td>
                          <td className={numCls}>{x ? fmt(x.revenue) : "—"}</td>
                          <td className={numCls}>{x ? fmt(roiOf(x)) : "—"}</td>
                          <td className={tdCls}>
                            <span className={`inline-block border px-1.5 py-0.5 font-mono text-[10px] ${VERDICT_CLS[v] ?? "border-zinc-700 text-zinc-500"}`}>{v}</span>
                          </td>
                          <td className={tdCls}>
                            {s.item_id ? (
                              <div className="flex items-center gap-1">
                                <select
                                  className="rounded-none border border-zinc-800 bg-transparent px-1 py-0.5 text-xs text-zinc-300"
                                  value={boostPlan[s.item_id]?.action ?? "keep"}
                                  onChange={(e) => setBoostPlan((prev) => ({
                                    ...prev,
                                    [s.item_id as string]: { action: e.target.value as "keep" | "reduce" | "remove", budget: prev[s.item_id as string]?.budget },
                                  }))}
                                >
                                  <option value="keep">keep</option>
                                  <option value="reduce">reduce</option>
                                  <option value="remove">remove</option>
                                </select>
                                {boostPlan[s.item_id]?.action === "reduce" && (
                                  <input
                                    type="number" min={5} max={boostByItem.get(s.item_id)?.budget ?? 5}
                                    value={boostPlan[s.item_id]?.budget ?? 5}
                                    className="w-16 rounded-none border border-zinc-800 bg-transparent px-1 py-0.5 text-xs font-mono text-zinc-200"
                                    onChange={(e) => setBoostPlan((prev) => ({
                                      ...prev,
                                      [s.item_id as string]: { action: "reduce", budget: Number(e.target.value) },
                                    }))}
                                  />
                                )}
                              </div>
                            ) : "—"}
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
              <div className="flex flex-wrap items-center gap-x-4 gap-y-1 border-t border-zinc-800 px-3 py-2 font-mono text-[11px]">
                <span className="text-zinc-500">plan</span>
                <span className="text-zinc-300">active {boost?.count ?? boosted.length} → {plannedActive}</span>
                <span className="text-zinc-300">budget {rm(currentBoostBudget)} → {rm(plannedBudget)}</span>
                <span className="text-amber-300">removed {rm(removedValue)}</span>
                {projected && (
                  <span className="text-emerald-300">safe slots {outputs ? outputs.safeCreatives : "?"} → {projected.safeCreatives}</span>
                )}
                {projBusy && <span className="text-zinc-600">projecting…</span>}
                {planDraft && (
                  <button
                    type="button"
                    className="border border-zinc-800 px-1.5 py-0.5 text-zinc-400 hover:border-zinc-500"
                    onClick={() => { navigator.clipboard?.writeText(planDraft); toast("Draft copied"); }}
                  >
                    ⧉ copy draft
                  </button>
                )}
              </div>
            </div>
          )}

          {advisorProgress && (
            <div className="border-t border-zinc-800">
              <div className="flex items-baseline justify-between px-3 pt-2">
                <h3 className="text-[13px] font-medium text-zinc-300">
                  Next in line <span className="font-mono text-zinc-500">({suggestions.length}{outputs ? ` · ${safeSlots} safe slot(s)` : ""})</span>
                </h3>
              </div>
              {suggestions.length === 0 ? (
                <p className="px-3 py-2 text-sm text-zinc-500">
                  {outputs && safeSlots === 0 ? "No safe slots right now — cut boost budget first (see verdict)." : "No candidates yet."}
                </p>
              ) : (
                <div className="overflow-x-auto">
                  <table className="w-full text-sm">
                    <thead>
                      <tr>
                        <th className={thCls}>Creative</th>
                        <th className={thCls}>Account</th>
                        <th className={thCls + " text-right"}>Spend</th>
                        <th className={thCls + " text-right"}>Impr</th>
                        <th className={thCls + " text-right"}>CPM</th>
                        <th className={thCls + " text-right"}>CTR</th>
                        <th className={thCls + " text-right"}>6s</th>
                        <th className={thCls + " text-right"}>Orders</th>
                        <th className={thCls + " text-right"}>Revenue</th>
                        <th className={thCls + " text-right"}>ROI</th>
                      </tr>
                    </thead>
                    <tbody>
                      {suggestions.map((x) => (
                        <tr key={x.item_id}>
                          <td className={tdCls}><span className="font-mono text-[11px] text-zinc-400">{x.item_id}</span></td>
                          <td className={tdCls + " max-w-[14rem] truncate text-zinc-300"} title={x.name ?? ""}>{x.acct ?? "—"}</td>
                          <td className={numCls}>{fmt(x.spend)}</td>
                          <td className={numCls}>{x.imp.toLocaleString()}</td>
                          <td className={numCls}>{x.imp > 0 ? fmt((x.spend / x.imp) * 1000) : "n/a"}</td>
                          <td className={numCls}>{rate(x.imp > 0 ? (x.clicks / x.imp) * 100 : 0, x.imp)}</td>
                          <td className={numCls}>{rate(x.v6, x.imp)}</td>
                          <td className={numCls}>{x.orders}</td>
                          <td className={numCls}>{fmt(x.revenue)}</td>
                          <td className={numCls}>{fmt(roiOf(x))}</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}
            </div>
          )}
        </section>
      </div>
    </main>
  );
}
