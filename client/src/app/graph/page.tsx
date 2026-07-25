"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { motion } from "framer-motion";
import { Users, FileText, Waypoints, Search } from "lucide-react";
import { api, caseUrl, navUrl, Dict } from "@/lib/api";
import { Skeleton } from "@/components/ui";
import { useTheme } from "@/components/theme";

type Tip = { x: number; y: number; title: string; sub: string } | null;

export default function GraphPage() {
  const ref = useRef<HTMLDivElement>(null);
  const cyRef = useRef<any>(null);
  const router = useRouter();
  const { mode, c: T } = useTheme();
  const [err, setErr] = useState("");
  const [ready, setReady] = useState(false);
  const [tip, setTip] = useState<Tip>(null);
  const [data, setData] = useState<{ nodes: any[]; edges: any[] } | null>(null);
  const [meta, setMeta] = useState<Dict | null>(null);

  // filters
  const [minCases, setMinCases] = useState(2);
  const [fType, setFType] = useState("");
  const [qName, setQName] = useState("");

  useEffect(() => {
    Promise.all([api.graph(), api.meta()])
      .then(([g, m]) => { setData(g); setMeta(m); })
      .catch((e) => setErr(String(e.message || e)));
  }, []);

  // apply filters -> element list
  const elements = useMemo(() => {
    if (!data) return [];
    let people = data.nodes.filter((n) => n.type === "person" && n.cases >= minCases);
    if (qName.trim()) {
      const s = qName.toLowerCase();
      people = people.filter((p) => String(p.label).toLowerCase().includes(s));
    }
    const peopleIds = new Set(people.map((p) => p.id));
    let edges = data.edges.filter((e) => peopleIds.has(e.source));
    let caseIds = new Set(edges.map((e) => e.target));
    let caseNodes = data.nodes.filter((n) => n.type === "case" && caseIds.has(n.id));
    if (fType) {
      caseNodes = caseNodes.filter((n) => String(n.subhead) === fType);
      caseIds = new Set(caseNodes.map((n) => n.id));
      edges = edges.filter((e) => caseIds.has(e.target));
      const connected = new Set(edges.map((e) => e.source));
      people = people.filter((p) => connected.has(p.id));
    }
    return [
      ...people.map((n) => ({ data: { ...n } })),
      ...caseNodes.map((n) => ({ data: { ...n } })),
      ...edges.map((e) => ({ data: e })),
    ];
  }, [data, minCases, fType, qName]);

  const shown = useMemo(
    () => ({
      people: elements.filter((e: any) => e.data.type === "person").length,
      cases: elements.filter((e: any) => e.data.type === "case").length,
    }),
    [elements]
  );

  useEffect(() => {
    if (!elements.length && !data) return;
    let cy: any;
    (async () => {
      try {
        const { default: cytoscape } = await import("cytoscape");
        cyRef.current?.destroy();
        cy = cytoscape({
          container: ref.current,
          elements,
          wheelSensitivity: 0.25,
          style: [
            {
              selector: 'node[type="person"]',
              style: {
                "background-color": T.bad,
                label: "data(label)",
                color: T.ink,
                "font-size": 9,
                "font-weight": 600,
                "text-valign": "bottom",
                "text-margin-y": 5,
                "text-background-color": mode === "dark" ? "#0a0b0d" : "#fcfcfb",
                "text-background-opacity": 0.75,
                "text-background-padding": "2",
                width: "mapData(cases, 2, 10, 24, 52)",
                height: "mapData(cases, 2, 10, 24, 52)",
                "border-width": 3,
                "border-color": T.nodeBorder,
              },
            },
            {
              selector: 'node[type="case"]',
              style: {
                "background-color": T.s1,
                shape: "round-rectangle",
                width: 15,
                height: 15,
                "border-width": 2,
                "border-color": T.nodeBorder,
              },
            },
            { selector: "edge", style: { width: 1.2, "line-color": T.edge, "curve-style": "bezier", opacity: 0.7 } },
            { selector: ".hl", style: { "border-color": T.s3, "border-width": 4, "line-color": T.s3, opacity: 1 } },
            { selector: ".dim", style: { opacity: 0.12 } },
          ],
          layout: { name: "cose", animate: false, nodeRepulsion: () => 9000 } as any,
        });
        cyRef.current = cy;

        cy.on("mouseover", "node", (ev: any) => {
          const d = ev.target.data();
          setTip({
            x: ev.renderedPosition.x + 12,
            y: ev.renderedPosition.y + 12,
            title: d.type === "person" ? d.label : `FIR ${d.label}`,
            sub: d.type === "person" ? `Linked to ${d.cases} cases — click for profile, dbl-click to isolate` : "Click to open case",
          });
          cy.elements().addClass("dim");
          ev.target.closedNeighborhood().removeClass("dim").addClass("hl");
        });
        cy.on("mouseout", "node", () => {
          setTip(null);
          cy.elements().removeClass("dim").removeClass("hl");
        });
        cy.on("tap", 'node[type="case"]', (ev: any) => router.push(caseUrl(ev.target.id().slice(2))));
        cy.on("tap", 'node[type="person"]', (ev: any) => router.push(`${navUrl("/accused")}?name=${encodeURIComponent(ev.target.data().label)}`));
        cy.on("dbltap", 'node[type="person"]', (ev: any) => {
          cy.animate({ fit: { eles: ev.target.closedNeighborhood(), padding: 60 }, duration: 350 });
        });
        setReady(true);
      } catch (e: any) {
        setErr(String(e.message || e));
      }
    })();
    return () => cy?.destroy();
  }, [elements, mode, T, router, data]);

  return (
    <div className="flex h-[calc(100vh-4rem)] flex-col">
      <motion.div initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} className="mb-3">
        <div className="flex flex-wrap items-end justify-between gap-3">
          <div>
            <h1 className="flex items-center gap-2 text-[22px] font-bold tracking-tight">
              <Waypoints size={20} className="text-[var(--s4)]" /> Criminal Network Graph
            </h1>
            <p className="text-xs text-[var(--ink-muted)]">
              Hover to isolate a network · click an offender to zoom their cluster · click a case to open it
            </p>
          </div>
          <div className="flex gap-2">
            <span className="chip"><Users size={11} style={{ color: T.bad }} /> {shown.people} offenders</span>
            <span className="chip"><FileText size={11} style={{ color: T.s1 }} /> {shown.cases} FIRs</span>
          </div>
        </div>

        {/* filters */}
        <div className="mt-3 flex flex-wrap items-center gap-2">
          <div className="relative">
            <Search size={12} className="absolute left-2.5 top-1/2 -translate-y-1/2 text-[var(--ink-muted)]" />
            <input
              value={qName}
              onChange={(e) => setQName(e.target.value)}
              placeholder="Search offender name…"
              className="inp w-52 pl-7"
            />
          </div>
          <select value={fType} onChange={(e) => setFType(e.target.value)} className="sel">
            <option value="">All crime types</option>
            {(meta?.subheads || []).map((s: Dict) => (
              <option key={String(s.CrimeSubHeadID)} value={String(s.CrimeSubHeadID)}>{String(s.CrimeHeadName)}</option>
            ))}
          </select>
          <div className="flex items-center gap-1">
            {[2, 3, 4, 5].map((n) => (
              <button
                key={n}
                onClick={() => setMinCases(n)}
                className="chip"
                style={minCases === n ? { borderColor: "var(--s1)", color: "var(--ink)", background: "var(--s1-soft)" } : {}}
              >
                ≥{n} cases
              </button>
            ))}
          </div>
        </div>
      </motion.div>

      {err && <div className="mb-2 text-sm text-[var(--bad)]">{err}</div>}
      <div className="card relative flex-1 overflow-hidden">
        {!ready && <Skeleton className="absolute inset-4" />}
        <div ref={ref} className="h-full w-full" />
        {tip && (
          <div
            className="pointer-events-none absolute z-50 rounded-lg border border-[var(--baseline)] bg-[var(--surface-2)] px-3 py-2 shadow-2xl"
            style={{ left: tip.x, top: tip.y }}
          >
            <div className="text-[12px] font-semibold">{tip.title}</div>
            <div className="text-[10px] text-[var(--ink-muted)]">{tip.sub}</div>
          </div>
        )}
        {ready && shown.people === 0 && (
          <div className="absolute inset-0 flex items-center justify-center text-sm text-[var(--ink-muted)]">
            No offenders match the current filters.
          </div>
        )}
      </div>
    </div>
  );
}
