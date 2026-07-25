"use client";

import { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { motion } from "framer-motion";
import { Siren, ArrowRight } from "lucide-react";
import { api, navUrl, Dict } from "@/lib/api";

type Alert = { name: string; stations: number; cases: number };

/** Cross-Station Pattern Stitching: offenders whose linked FIRs span multiple
 *  police-station jurisdictions — computed live from the network graph. */
export default function AlertStrip({ units }: { units: Map<number, Dict> }) {
  const [graph, setGraph] = useState<{ nodes: any[]; edges: any[] } | null>(null);

  useEffect(() => {
    api.graph().then(setGraph).catch(() => {});
  }, []);

  const alerts: Alert[] = useMemo(() => {
    if (!graph) return [];
    const caseStation = new Map<string, number>();
    for (const n of graph.nodes) if (n.type === "case") caseStation.set(n.id, Number(n.station));
    const perPerson = new Map<string, { stations: Set<number>; cases: number }>();
    for (const e of graph.edges) {
      const st = caseStation.get(e.target);
      if (st === undefined) continue;
      if (!perPerson.has(e.source)) perPerson.set(e.source, { stations: new Set(), cases: 0 });
      const p = perPerson.get(e.source)!;
      p.stations.add(st);
      p.cases++;
    }
    return [...perPerson.entries()]
      .filter(([, v]) => v.stations.size >= 2)
      .sort((a, b) => b[1].stations.size - a[1].stations.size || b[1].cases - a[1].cases)
      .slice(0, 3)
      .map(([id, v]) => ({ name: id.slice(2), stations: v.stations.size, cases: v.cases }));
  }, [graph]);

  if (!alerts.length) return null;

  return (
    <motion.div
      initial={{ opacity: 0, y: -8 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.4 }}
      className="mb-5 overflow-hidden rounded-lg border border-[var(--bad-soft)] bg-[var(--bad-soft)]"
    >
      <div className="flex flex-wrap items-center gap-x-6 gap-y-2 px-4 py-2.5">
        <span className="flex items-center gap-2 text-[11px] font-bold uppercase tracking-wider text-[var(--bad)]">
          <Siren size={14} className="animate-pulse" /> Cross-station series detected
        </span>
        {alerts.map((a) => (
          <span key={a.name} className="text-[12px] text-[var(--ink-2)]">
            <span className="font-semibold text-[var(--ink)]">{a.name}</span>
            <span className="text-[var(--ink-muted)]"> — active across </span>
            <span className="font-semibold text-[var(--bad)]">{a.stations} jurisdictions</span>
            <span className="text-[var(--ink-muted)]"> · {a.cases} FIRs</span>
          </span>
        ))}
        <Link
          href={navUrl("/graph")}
          className="ml-auto flex items-center gap-1 text-[11px] font-semibold text-[var(--s1)] hover:underline"
        >
          Open network graph <ArrowRight size={12} />
        </Link>
      </div>
    </motion.div>
  );
}
