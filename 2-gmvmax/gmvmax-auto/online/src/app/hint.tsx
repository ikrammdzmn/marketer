"use client";

import { useEffect, useRef, useState } from "react";

// Tap-? explanation bubble (touch-first: no hover-only tricks).
// Render <Hint text="..." /> right after any label or value.
// The bubble is position:fixed (16 Dec bug fix): table wrappers with
// overflow-x-auto were clipping it mid-word. Fixed escapes that clip as long
// as no ancestor creates a containing block (transform/filter) — none do.
export function Hint({ text }: { text: string }) {
  const [open, setOpen] = useState(false);
  const [pos, setPos] = useState<{ top: number; left: number } | null>(null);
  const ref = useRef<HTMLSpanElement>(null);
  useEffect(() => {
    if (!open) return;
    const close = (e: MouseEvent) => {
      if (ref.current && !ref.current.contains(e.target as Node)) setOpen(false);
    };
    const esc = (e: KeyboardEvent) => {
      if (e.key === "Escape") setOpen(false);
    };
    // A fixed bubble does not follow its button; dismiss instead of drifting.
    const dismiss = () => setOpen(false);
    document.addEventListener("mousedown", close);
    document.addEventListener("keydown", esc);
    window.addEventListener("resize", dismiss);
    window.addEventListener("scroll", dismiss, true);
    return () => {
      document.removeEventListener("mousedown", close);
      document.removeEventListener("keydown", esc);
      window.removeEventListener("resize", dismiss);
      window.removeEventListener("scroll", dismiss, true);
    };
  }, [open]);
  const toggle = () => {
    if (open) {
      setOpen(false);
      return;
    }
    const r = ref.current?.getBoundingClientRect();
    const W = 240; // matches w-60
    if (r) {
      const left = Math.min(Math.max(8, r.left), Math.max(8, window.innerWidth - W - 8));
      setPos({ top: r.bottom + 4, left });
    }
    setOpen(true);
  };
  return (
    <span ref={ref} className="relative ml-1 inline-flex align-middle">
      <button
        type="button"
        onClick={(e) => { e.stopPropagation(); toggle(); }}
        title="Apa ini?"
        className="inline-flex h-4 w-4 items-center justify-center rounded-full border border-zinc-600 text-[10px] leading-none text-zinc-400 hover:bg-zinc-800"
      >?</button>
      {open && pos && (
        <span
          style={{ position: "fixed", top: pos.top, left: pos.left }}
          className="z-50 w-60 rounded-lg border border-zinc-700 bg-zinc-950 p-2 text-left text-[11px] font-normal leading-snug text-zinc-300 shadow-xl"
        >
          {text}
        </span>
      )}
    </span>
  );
}
