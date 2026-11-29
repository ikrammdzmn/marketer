// Shared Codex analysis UI for the Seller Creative page (used by the Top 5
// cards and the table rows). Read-only: renders what is stored in Neon.

export function analysisIndex(data: any): Record<string, any> {
  const m: Record<string, any> = {};
  for (const it of data?.items ?? []) m[String(it.video_id)] = it;
  return m;
}

export function AnalysisBadge({ item }: { item?: any }) {
  if (!item) return <span className="text-zinc-600">—</span>;
  const ok = item.result_status === "complete";
  return (
    <span className={`rounded-full px-2 py-0.5 text-[10px] font-medium ${ok ? "bg-emerald-900 text-emerald-200" : "bg-zinc-800 text-zinc-300"}`}>
      {item.result_status ?? item.queue_status ?? "pending"}
    </span>
  );
}

export function AnalysisBlock({ item }: { item?: any }) {
  if (!item) return null;
  if (!item.result_status) {
    return (
      <div className="mt-2 rounded-lg border border-zinc-800 bg-zinc-950 p-2 text-[11px] text-zinc-500">
        Analisis belum siap (status: {item.queue_status ?? "pending"}).
      </div>
    );
  }
  const a = item.analysis && typeof item.analysis === "object" ? item.analysis : {};
  const f = (k: string) => (a[k] ? String(a[k]) : "—");
  const segs: any[] = Array.isArray(item.segments) ? item.segments : [];
  return (
    <div className="mt-2 rounded-lg border border-zinc-800 bg-zinc-950 p-2 text-[12px] text-zinc-300">
      <div className="mb-1 flex flex-wrap items-center gap-2 text-[11px] text-zinc-500">
        <span className="font-medium text-zinc-200">Analisis Creative</span>
        <AnalysisBadge item={item} />
        <span>dikemas kini {item.updated_at ? String(item.updated_at).slice(0, 16).replace("T", " ") : "—"}</span>
      </div>
      <div className="grid grid-cols-1 gap-1 sm:grid-cols-2">
        <div><span className="text-zinc-500">Hook:</span> {f("hook")}</div>
        <div><span className="text-zinc-500">Body:</span> {f("body")}</div>
        <div><span className="text-zinc-500">Proof:</span> {f("proof")}</div>
        <div><span className="text-zinc-500">Offer:</span> {f("offer")}</div>
        <div className="sm:col-span-2"><span className="text-zinc-500">CTA:</span> {f("cta")}</div>
        {a.observation && <div className="sm:col-span-2"><span className="text-zinc-500">Pemerhatian:</span> {f("observation")}</div>}
        {a.hypothesis && <div className="sm:col-span-2"><span className="text-zinc-500">Hipotesis:</span> {f("hypothesis")}</div>}
        {a.test_proposal && <div className="sm:col-span-2"><span className="text-zinc-500">Cadangan ujian:</span> {f("test_proposal")}</div>}
      </div>
      {segs.length > 0 && (
        <details className="mt-2 text-[11px] text-zinc-400">
          <summary className="cursor-pointer text-zinc-300">Timestamp ({segs.length})</summary>
          <div className="mt-1 space-y-0.5 font-mono">
            {segs.map((s: any, i: number) => (
              <div key={i}>{s.start}–{s.end}s · {s.function ?? "—"} · {s.text || s.visual || "—"}</div>
            ))}
          </div>
        </details>
      )}
      {item.limitations && <div className="mt-1 text-[11px] text-zinc-500">Had: {item.limitations}</div>}
    </div>
  );
}
