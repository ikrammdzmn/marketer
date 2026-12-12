"use client";

import { useState, useRef, useEffect } from "react";
import { toast } from "../toast";
import { ModuleRedirect } from "../module-gate";

// /catalog — friendly campaign/product names. Split out of the /creative
// Manage modal so the team edits here directly.
export default function CatalogPage() {
  const [catalog, setCatalog] = useState<{ campaigns: any[]; products: any[] }>({ campaigns: [], products: [] });
  const [catMsg, setCatMsg] = useState("");
  const [editing, setEditing] = useState(false);
  const [saving, setSaving] = useState(false);
  const [showArchived, setShowArchived] = useState(false);
  const [catCols, setCatCols] = useState<Record<string, boolean>>(() => {
    try { return { id: true, label: true, short: true, note: true, archived: true, campaign: true, ...JSON.parse(localStorage.getItem("creative-cat-cols") ?? "{}") }; }
    catch { return { id: true, label: true, short: true, note: true, archived: true, campaign: true }; }
  });

  const authHeader = { "Authorization": `Bearer ${process.env.NEXT_PUBLIC_PRESET_WRITE_KEY ?? ""}` };
  const loadedRef = useRef(false);
  // Stable row identity (same bug family as accounts): index keys make typed
  // text jump rows after a delete. Loaded rows keep c-index/p-index uids;
  // added rows take fresh ones from the ref.
  const uidRef = useRef(0);
  const withCid = (rows: any[], tag: string) => (rows ?? []).map((x: any, i: number) => ({ ...x, _uid: x._uid ?? `${tag}${i}` }));
  useEffect(() => {
    if (loadedRef.current) return;
    loadedRef.current = true;
    loadCatalog();
  }, []);

  function toggleCatCol(k: string) {
    setCatCols((p) => {
      const n = { ...p, [k]: !p[k] };
      try { localStorage.setItem("creative-cat-cols", JSON.stringify(n)); } catch { /* private mode */ }
      return n;
    });
  }

  function patchCampaign(uid: string, p: any) {
    setCatalog((prev) => ({ ...prev, campaigns: prev.campaigns.map((x) => (x._uid === uid ? { ...x, ...p } : x)) }));
  }
  function patchProduct(uid: string, p: any) {
    setCatalog((prev) => ({ ...prev, products: prev.products.map((x) => (x._uid === uid ? { ...x, ...p } : x)) }));
  }
  function changeCampaignId(uid: string, newId: string) {
    const old = catalog.campaigns.find((x) => x._uid === uid);
    const oldId = String(old?.campaign_id ?? "");
    if (oldId && oldId !== newId) {
      const n = catalog.products.filter((p) => String(p.campaign_id ?? "") === oldId).length;
      if (n > 0) toast(`${n} product(s) relinked ${oldId} → ${newId || "—"}.`);
    }
    setCatalog((prev) => {
      const prevOld = String(prev.campaigns.find((x) => x._uid === uid)?.campaign_id ?? "");
      return {
        ...prev,
        campaigns: prev.campaigns.map((x) => (x._uid === uid ? { ...x, campaign_id: newId } : x)),
        products: prevOld ? prev.products.map((p) => (String(p.campaign_id ?? "") === prevOld ? { ...p, campaign_id: newId } : p)) : prev.products,
      };
    });
  }
  function campaignById(id: any) {
    const s = String(id ?? "");
    return catalog.campaigns.find((c) => String(c.campaign_id ?? "") === s);
  }
  function campaignOptions(): { id: string; label: string; archived: boolean }[] {
    const opts = catalog.campaigns
      .filter((c) => String(c.campaign_id ?? "").trim() !== "")
      .map((c) => ({ id: String(c.campaign_id), label: String(c.label ?? "") || String(c.campaign_id), archived: c.archived === true }));
    opts.sort((a, b) => Number(a.archived) - Number(b.archived) || a.label.localeCompare(b.label));
    return opts;
  }
  function campaignDisplay(id: any): string {
    const s = String(id ?? "").trim();
    if (!s) return "—";
    const hit = campaignById(s);
    return hit ? `${hit.label || s} (${s})` : s;
  }

  async function loadCatalog() {
    setCatMsg("");
    try {
      const c = await fetch("/api/creative-catalog").then((r) => r.json());
      if (c.campaigns) setCatalog({ campaigns: withCid(c.campaigns, "c"), products: withCid(c.products, "p") });
      else { setCatMsg(c.error ?? "catalog failed"); toast(c.error ?? "catalog failed", "err"); }
    } catch (e) {
      const m = e instanceof Error ? e.message : "load failed";
      setCatMsg(m);
      toast(m, "err");
    }
  }

  function collectRows(): { campaigns: any[]; products: any[]; bad: string | null } {
    const campaigns: any[] = [];
    for (let i = 0; i < catalog.campaigns.length; i++) {
      const c = catalog.campaigns[i];
      const campaign_id = String(c.campaign_id ?? "").trim();
      const label = String(c.label ?? "").trim();
      const note = String(c.note ?? "").trim();
      if (!campaign_id && !label && !note) continue; // skip blank new row
      if (!/^\d{5,32}$/.test(campaign_id)) return { campaigns: [], products: [], bad: `Campaign row ${i + 1}: campaign ID must be 5-32 digits.` };
      campaigns.push({ campaign_id, label, note, archived: c.archived === true });
    }
    const products: any[] = [];
    for (let i = 0; i < catalog.products.length; i++) {
      const p = catalog.products[i];
      const product_id = String(p.product_id ?? "").trim();
      const name = String(p.name ?? "").trim();
      const short_name = String(p.short_name ?? "").trim().slice(0, 24);
      const note = String(p.note ?? "").trim();
      const campaign_id = String(p.campaign_id ?? "").trim();
      if (!product_id && !name && !note && !campaign_id) continue;
      if (!/^\d{5,32}$/.test(product_id)) return { campaigns: [], products: [], bad: `Product row ${i + 1}: product ID must be 5-32 digits.` };
      products.push({ product_id, name, short_name, note, campaign_id, archived: p.archived === true });
    }
    const seenC = new Set<string>();
    for (const c of campaigns) {
      if (seenC.has(c.campaign_id)) return { campaigns: [], products: [], bad: `duplicate campaign_id: ${c.campaign_id}` };
      seenC.add(c.campaign_id);
    }
    const seenP = new Set<string>();
    for (const p of products) {
      if (seenP.has(p.product_id)) return { campaigns: [], products: [], bad: `duplicate product_id: ${p.product_id}` };
      seenP.add(p.product_id);
    }
    return { campaigns, products, bad: null };
  }

  async function saveCatalog() {
    const { campaigns, products, bad } = collectRows();
    if (bad) { setCatMsg(bad); toast(bad, "err"); return; }
    setSaving(true);
    setCatMsg("Saving…");
    try {
      const r = await fetch("/api/creative-catalog", {
        method: "POST", headers: { "Content-Type": "application/json", ...authHeader },
        body: JSON.stringify({ campaigns, products }),
      });
      const body = await r.json();
      const m = r.ok ? `Saved ${body.campaigns} campaigns + ${body.products} products.` : (body.error ?? `HTTP ${r.status}`);
      setCatMsg(m);
      toast(m, r.ok ? "ok" : "err");
      if (!r.ok) return;
      setEditing(false);
      loadCatalog();
    } finally {
      setSaving(false);
    }
  }

  const activeCampaigns = catalog.campaigns.filter((c) => c.archived !== true);
  const archivedCampaigns = catalog.campaigns.filter((c) => c.archived === true);
  const activeProducts = catalog.products.filter((p) => p.archived !== true);
  const archivedProducts = catalog.products.filter((p) => p.archived === true);
  const opts = campaignOptions();

  function campaignRows(list: any[]) {
    return list.map((c: any) => (
      <tr key={c._uid} className="border-t border-zinc-800 first:border-t-0">
        {catCols.id && <td className="whitespace-nowrap px-2 py-1">{editing ? <input value={c.campaign_id ?? ""} onChange={(e) => changeCampaignId(c._uid, e.target.value)} className="w-36 rounded bg-zinc-900 px-1 py-0.5" placeholder="digits" title="Campaign ID — digits, editable" /> : <span className="text-zinc-500">{c.campaign_id || "—"}</span>}</td>}
        {catCols.label && <td className="px-1 py-1">{editing ? <input value={c.label ?? ""} onChange={(e) => patchCampaign(c._uid, { label: e.target.value })} className="w-48 rounded bg-zinc-900 px-1 py-0.5" placeholder="label" /> : <span className="font-medium">{c.label || "—"}</span>}</td>}
        {catCols.note && <td className="px-1 py-1">{editing ? <input value={c.note ?? ""} onChange={(e) => patchCampaign(c._uid, { note: e.target.value })} className="w-48 rounded bg-zinc-900 px-1 py-0.5" placeholder="note" /> : <span className="text-zinc-400">{c.note || "—"}</span>}</td>}
        {catCols.archived && <td className="px-2 py-1 text-center">{editing ? <input type="checkbox" checked={c.archived === true} onChange={(e) => patchCampaign(c._uid, { archived: e.target.checked })} title="Tick to archive — moves to Archived section" /> : (c.archived === true ? <span className="text-zinc-500">archived</span> : <span className="text-zinc-600">—</span>)}</td>}
        {editing && <td className="px-1 py-1"><button onClick={() => setCatalog({ ...catalog, campaigns: catalog.campaigns.filter((x) => x._uid !== c._uid) })} className="text-red-400">✕</button></td>}
      </tr>
    ));
  }

  function productRows(list: any[]) {
    return list.map((p: any) => {
      const cur = String(p.campaign_id ?? "");
      const curMissing = cur !== "" && !opts.some((o) => o.id === cur);
      return (
        <tr key={p._uid} className="border-t border-zinc-800 first:border-t-0">
          {catCols.id && <td className="whitespace-nowrap px-2 py-1">{editing ? <input value={p.product_id ?? ""} onChange={(e) => patchProduct(p._uid, { product_id: e.target.value })} className="w-36 rounded bg-zinc-900 px-1 py-0.5" placeholder="digits" title="Product ID — digits, editable" /> : <span className="text-zinc-500">{p.product_id || "—"}</span>}</td>}
          {catCols.label && <td className="px-1 py-1">{editing ? <input value={p.name ?? ""} onChange={(e) => patchProduct(p._uid, { name: e.target.value })} className="w-40 rounded bg-zinc-900 px-1 py-0.5" placeholder="name" /> : <span className="font-medium">{p.name || "—"}</span>}</td>}
          {catCols.short && <td className="px-1 py-1">{editing ? <input value={p.short_name ?? ""} maxLength={24} onChange={(e) => patchProduct(p._uid, { short_name: e.target.value })} className="w-24 rounded bg-zinc-900 px-1 py-0.5" placeholder="short" title="Short form used in Seller Creative pills (max 24)" /> : <span className="rounded-full bg-zinc-800 px-1.5 py-0.5 text-[11px] text-zinc-300">{p.short_name || "—"}</span>}</td>}
          {catCols.campaign && <td className="px-1 py-1">{editing ? (
            <select value={cur} onChange={(e) => patchProduct(p._uid, { campaign_id: e.target.value })} className="w-52 rounded bg-zinc-900 px-1 py-0.5" title="Pick the campaign from the top table">
              <option value="">—</option>
              {opts.map((o) => <option key={o.id} value={o.id}>{o.label} ({o.id}){o.archived ? " (archived)" : ""}</option>)}
              {curMissing && <option value={cur}>{cur} (missing)</option>}
            </select>
          ) : <span className="text-zinc-400" title={cur}>{campaignDisplay(cur)}</span>}</td>}
          {catCols.note && <td className="px-1 py-1">{editing ? <input value={p.note ?? ""} onChange={(e) => patchProduct(p._uid, { note: e.target.value })} className="w-40 rounded bg-zinc-900 px-1 py-0.5" placeholder="note" /> : <span className="text-zinc-400">{p.note || "—"}</span>}</td>}
          {catCols.archived && <td className="px-2 py-1 text-center">{editing ? <input type="checkbox" checked={p.archived === true} onChange={(e) => patchProduct(p._uid, { archived: e.target.checked })} title="Tick to archive — moves to Archived section" /> : (p.archived === true ? <span className="text-zinc-500">archived</span> : <span className="text-zinc-600">—</span>)}</td>}
          {editing && <td className="px-1 py-1"><button onClick={() => setCatalog({ ...catalog, products: catalog.products.filter((x) => x._uid !== p._uid) })} className="text-red-400">✕</button></td>}
        </tr>
      );
    });
  }

  return (
    <main className="mx-auto max-w-6xl px-4 py-4 text-sm">
      <ModuleRedirect module="catalog" />
      <div className="mb-3 flex flex-wrap items-center gap-2">
        <h2 className="text-lg font-semibold">Catalog</h2>
        <span className="flex-1" />
        {editing && <button onClick={() => setCatalog({ ...catalog, campaigns: [...catalog.campaigns, { _uid: `cnew${uidRef.current++}`, campaign_id: "", label: "", note: "", archived: false }] })} className="rounded-lg border border-zinc-700 px-3 py-1.5 text-[13px] hover:bg-zinc-800">＋ Add campaign</button>}
        {editing && <button onClick={() => setCatalog({ ...catalog, products: [...catalog.products, { _uid: `pnew${uidRef.current++}`, product_id: "", name: "", short_name: "", note: "", campaign_id: "", archived: false }] })} className="rounded-lg border border-zinc-700 px-3 py-1.5 text-[13px] hover:bg-zinc-800">＋ Add product</button>}
        <button onClick={saveCatalog} disabled={saving} className="rounded-lg bg-emerald-700 px-3 py-1.5 text-[13px] hover:bg-emerald-600 disabled:opacity-50">{saving ? "Saving…" : "Save"}</button>
        {editing
          ? <button onClick={() => { setEditing(false); loadCatalog(); }} disabled={saving} className="rounded-lg bg-amber-800 px-3 py-1.5 text-[13px] hover:bg-amber-700 disabled:opacity-50">Cancel</button>
          : <button onClick={() => setEditing(true)} disabled={saving} className="rounded-lg border border-zinc-700 px-3 py-1.5 text-[13px] hover:bg-zinc-800 disabled:opacity-50">Edit</button>}
      </div>
      {catMsg && <p className="mb-1 text-[12px] text-zinc-400">{catMsg}</p>}
      <div className="mb-2 flex flex-wrap gap-1 text-[11px]">
        {[["id", "ID"], ["label", "Label/Name"], ["short", "Short"], ["campaign", "Campaign"], ["note", "Note"], ["archived", "Archived"]].map(([k, label]) => (
          <button key={k} onClick={() => toggleCatCol(k)} className={`rounded-full border px-2 py-0.5 ${catCols[k] ? "border-zinc-600 text-zinc-200" : "border-zinc-800 text-zinc-600 line-through"}`}>{label}</button>
        ))}
      </div>
      <div className="mb-1 text-[13px] font-semibold">Product GMV Max Campaigns ({activeCampaigns.length})</div>
      <div className="mb-3 overflow-x-auto rounded-lg border border-zinc-800">
        <table className="w-full text-[12px]">
          <thead><tr className="text-left text-[11px] text-zinc-500">
            {catCols.id && <th className="px-2 py-1" title="TikTok campaign ID — digits, editable in Edit mode">Campaign ID</th>}
            {catCols.label && <th className="px-1 py-1">Label</th>}
            {catCols.note && <th className="px-1 py-1">Note</th>}
            {catCols.archived && <th className="px-2 py-1" title="Ticked rows move to the Archived section below">Archived</th>}
            {editing && <th className="px-1 py-1" />}
          </tr></thead>
          <tbody>
            {activeCampaigns.length === 0 && <tr className="border-t border-zinc-800"><td colSpan={10} className="px-2 py-1 text-zinc-600">—</td></tr>}
            {campaignRows(activeCampaigns)}
          </tbody>
        </table>
      </div>
      <div className="mb-1 text-[13px] font-semibold">Products ({activeProducts.length})</div>
      <div className="mb-3 overflow-x-auto rounded-lg border border-zinc-800">
        <table className="w-full text-[12px]">
          <thead><tr className="text-left text-[11px] text-zinc-500">
            {catCols.id && <th className="px-2 py-1" title="Product ID — digits, editable in Edit mode">Product ID</th>}
            {catCols.label && <th className="px-1 py-1">Name</th>}
            {catCols.short && <th className="px-1 py-1" title="Short label used in Seller Creative (pills/tooltips)">Short</th>}
            {catCols.campaign && <th className="px-1 py-1" title="Picked from the campaigns table above">Campaign</th>}
            {catCols.note && <th className="px-1 py-1">Note</th>}
            {catCols.archived && <th className="px-2 py-1" title="Ticked rows move to the Archived section below">Archived</th>}
            {editing && <th className="px-1 py-1" />}
          </tr></thead>
          <tbody>
            {activeProducts.length === 0 && <tr className="border-t border-zinc-800"><td colSpan={10} className="px-2 py-1 text-zinc-600">—</td></tr>}
            {productRows(activeProducts)}
          </tbody>
        </table>
      </div>
      <div className="mb-3 rounded-lg border border-zinc-800">
        <button onClick={() => setShowArchived((v) => !v)} className="flex w-full items-center gap-2 px-3 py-2 text-left text-[13px] font-semibold hover:bg-zinc-900/60">
          <span>{showArchived ? "▾" : "▸"}</span>
          <span>Archived ({archivedCampaigns.length} campaigns, {archivedProducts.length} products)</span>
        </button>
        {showArchived && (
          <div className="space-y-3 px-3 pb-3">
            <div>
              <div className="mb-1 text-[12px] text-zinc-400">Archived campaigns ({archivedCampaigns.length})</div>
              <div className="overflow-x-auto rounded-lg border border-zinc-800">
                <table className="w-full text-[12px]">
                  <thead><tr className="text-left text-[11px] text-zinc-500">
                    {catCols.id && <th className="px-2 py-1">Campaign ID</th>}
                    {catCols.label && <th className="px-1 py-1">Label</th>}
                    {catCols.note && <th className="px-1 py-1">Note</th>}
                    {catCols.archived && <th className="px-2 py-1">Archived</th>}
                    {editing && <th className="px-1 py-1" />}
                  </tr></thead>
                  <tbody>
                    {archivedCampaigns.length === 0 && <tr className="border-t border-zinc-800"><td colSpan={10} className="px-2 py-1 text-zinc-600">—</td></tr>}
                    {campaignRows(archivedCampaigns)}
                  </tbody>
                </table>
              </div>
            </div>
            <div>
              <div className="mb-1 text-[12px] text-zinc-400">Archived products ({archivedProducts.length})</div>
              <div className="overflow-x-auto rounded-lg border border-zinc-800">
                <table className="w-full text-[12px]">
                  <thead><tr className="text-left text-[11px] text-zinc-500">
                    {catCols.id && <th className="px-2 py-1">Product ID</th>}
                    {catCols.label && <th className="px-1 py-1">Name</th>}
                    {catCols.short && <th className="px-1 py-1">Short</th>}
                    {catCols.campaign && <th className="px-1 py-1">Campaign</th>}
                    {catCols.note && <th className="px-1 py-1">Note</th>}
                    {catCols.archived && <th className="px-2 py-1">Archived</th>}
                    {editing && <th className="px-1 py-1" />}
                  </tr></thead>
                  <tbody>
                    {archivedProducts.length === 0 && <tr className="border-t border-zinc-800"><td colSpan={10} className="px-2 py-1 text-zinc-600">—</td></tr>}
                    {productRows(archivedProducts)}
                  </tbody>
                </table>
              </div>
            </div>
          </div>
        )}
      </div>
    </main>
  );
}
