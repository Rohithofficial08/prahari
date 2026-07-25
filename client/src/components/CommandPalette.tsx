"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { LayoutDashboard, MessagesSquare, Waypoints, Map, FileText, Search, CornerDownLeft } from "lucide-react";
import { api, navUrl, caseUrl, Dict } from "@/lib/api";

type Result =
  | { kind: "page"; label: string; href: string; Icon: any }
  | { kind: "case"; label: string; sub: string; href: string };

const PAGES = [
  { label: "Dashboard", href: "/", Icon: LayoutDashboard },
  { label: "Ask PRAHARI", href: "/search", Icon: MessagesSquare },
  { label: "Network Graph", href: "/graph", Icon: Waypoints },
  { label: "Crime Map", href: "/map", Icon: Map },
];

let casesCache: Dict[] | null = null;

export default function CommandPalette() {
  const [open, setOpen] = useState(false);
  const [q, setQ] = useState("");
  const [idx, setIdx] = useState(0);
  const [cases, setCases] = useState<Dict[]>([]);
  const inputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === "k") {
        e.preventDefault();
        setOpen((o) => !o);
      }
      if (e.key === "Escape") setOpen(false);
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, []);

  useEffect(() => {
    if (!open) return;
    setQ("");
    setIdx(0);
    setTimeout(() => inputRef.current?.focus(), 30);
    if (casesCache) setCases(casesCache);
    else
      api.cases().then((r) => {
        casesCache = r.cases;
        setCases(r.cases);
      }).catch(() => {});
  }, [open]);

  const results: Result[] = useMemo(() => {
    const s = q.trim().toLowerCase();
    const pages = PAGES.filter((p) => !s || p.label.toLowerCase().includes(s)).map((p) => ({
      kind: "page" as const, label: p.label, href: navUrl(p.href), Icon: p.Icon,
    }));
    if (!s) return pages;
    const caseHits = cases
      .filter((c) => String(c.CrimeNo).includes(s) || String(c.BriefFacts).toLowerCase().includes(s))
      .slice(0, 8)
      .map((c) => ({
        kind: "case" as const,
        label: `FIR ${c.CrimeNo}`,
        sub: String(c.BriefFacts).slice(0, 90) + "…",
        href: caseUrl(String(c.CaseMasterID)),
      }));
    return [...pages, ...caseHits];
  }, [q, cases]);

  const go = useCallback((href: string) => {
    setOpen(false);
    // raw navigation bypasses Next's Link, so prepend the basePath ourselves
    window.location.href = (process.env.NEXT_PUBLIC_BASE_PATH || "") + href;
  }, []);

  return (
    <AnimatePresence>
      {open && (
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          className="fixed inset-0 z-[100] flex items-start justify-center bg-black/50 pt-[16vh] backdrop-blur-sm"
          onClick={() => setOpen(false)}
        >
          <motion.div
            initial={{ opacity: 0, scale: 0.97, y: -8 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            exit={{ opacity: 0, scale: 0.97, y: -8 }}
            transition={{ duration: 0.15 }}
            onClick={(e) => e.stopPropagation()}
            className="w-full max-w-lg overflow-hidden rounded-xl border border-[var(--baseline)] bg-[var(--surface)] shadow-2xl"
          >
            <div className="flex items-center gap-2 border-b border-[var(--grid)] px-4">
              <Search size={15} className="text-[var(--ink-muted)]" />
              <input
                ref={inputRef}
                value={q}
                onChange={(e) => { setQ(e.target.value); setIdx(0); }}
                onKeyDown={(e) => {
                  if (e.key === "ArrowDown") { e.preventDefault(); setIdx((i) => Math.min(i + 1, results.length - 1)); }
                  if (e.key === "ArrowUp") { e.preventDefault(); setIdx((i) => Math.max(i - 1, 0)); }
                  if (e.key === "Enter" && results[idx]) go(results[idx].href);
                }}
                placeholder="Search cases by crime no or facts, or jump to a page…"
                className="w-full bg-transparent py-3.5 text-[13.5px] text-[var(--ink)] placeholder:text-[var(--ink-muted)] outline-none"
              />
              <span className="chip shrink-0">esc</span>
            </div>
            <div className="max-h-[320px] overflow-y-auto p-1.5">
              {results.length === 0 && (
                <div className="py-8 text-center text-[12px] text-[var(--ink-muted)]">No matches.</div>
              )}
              {results.map((r, i) => (
                <button
                  key={r.href + i}
                  onMouseEnter={() => setIdx(i)}
                  onClick={() => go(r.href)}
                  className={`flex w-full items-center gap-3 rounded-lg px-3 py-2.5 text-left transition-colors ${
                    i === idx ? "bg-[var(--s1-soft)]" : ""
                  }`}
                >
                  {r.kind === "page" ? (
                    <r.Icon size={15} className="shrink-0 text-[var(--s1)]" />
                  ) : (
                    <FileText size={15} className="shrink-0 text-[var(--s4)]" />
                  )}
                  <span className="min-w-0 flex-1">
                    <span className="block truncate text-[13px] font-medium text-[var(--ink)]">{r.label}</span>
                    {r.kind === "case" && (
                      <span className="block truncate text-[11px] text-[var(--ink-muted)]">{r.sub}</span>
                    )}
                  </span>
                  {i === idx && <CornerDownLeft size={13} className="shrink-0 text-[var(--ink-muted)]" />}
                </button>
              ))}
            </div>
            <div className="flex items-center gap-3 border-t border-[var(--grid)] px-4 py-2 text-[10px] text-[var(--ink-muted)]">
              <span>↑↓ navigate</span><span>↵ open</span><span className="ml-auto">PRAHARI command</span>
            </div>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
