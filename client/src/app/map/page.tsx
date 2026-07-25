"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import { motion } from "framer-motion";
import { Map as MapIcon } from "lucide-react";
import { api, indexBy, Dict } from "@/lib/api";
import { Skeleton } from "@/components/ui";
import { useTheme } from "@/components/theme";
import "leaflet/dist/leaflet.css";

export default function MapPage() {
  const ref = useRef<HTMLDivElement>(null);
  const mapRef = useRef<any>(null);
  const layerRef = useRef<any>(null);
  const tileRef = useRef<any>(null);
  const { mode, c: T } = useTheme();
  const [points, setPoints] = useState<Dict[]>([]);
  const [meta, setMeta] = useState<Dict | null>(null);
  const [err, setErr] = useState("");
  const [ready, setReady] = useState(false);

  // filters
  const [fType, setFType] = useState<number | 0>(0);
  const [fStation, setFStation] = useState("");
  const [fYear, setFYear] = useState("");

  const subheads = useMemo(() => indexBy(meta?.subheads || [], "CrimeSubHeadID"), [meta]);
  const years = useMemo(
    () => [...new Set(points.map((p) => String(p.CrimeRegisteredDate || "").slice(0, 4)))].filter(Boolean).sort().reverse(),
    [points]
  );

  useEffect(() => {
    (async () => {
      try {
        const L = (await import("leaflet")).default;
        const [hm, m] = await Promise.all([api.heatmap(), api.meta()]);
        setPoints(hm.points);
        setMeta(m);
        if (!mapRef.current && ref.current) {
          mapRef.current = L.map(ref.current, { zoomControl: true }).setView([12.95, 77.6], 11);
          layerRef.current = L.layerGroup().addTo(mapRef.current);
        }
        setReady(true);
      } catch (e: any) {
        setErr(String(e.message || e));
      }
    })();
    return () => { mapRef.current?.remove(); mapRef.current = null; };
  }, []);

  // theme-aware tiles
  useEffect(() => {
    (async () => {
      if (!mapRef.current) return;
      const L = (await import("leaflet")).default;
      if (tileRef.current) mapRef.current.removeLayer(tileRef.current);
      tileRef.current = L.tileLayer(T.tiles, { attribution: "© OpenStreetMap © CARTO", maxZoom: 18 }).addTo(mapRef.current);
    })();
  }, [T, ready]);

  useEffect(() => {
    (async () => {
      if (!layerRef.current || !points.length) return;
      const L = (await import("leaflet")).default;
      layerRef.current.clearLayers();
      const base = process.env.NEXT_PUBLIC_BASE_PATH || "";
      for (const p of points) {
        const sub = Number(p.CrimeMinorHeadID);
        if (fType && sub !== fType) continue;
        if (fStation && String(p.PoliceStationID) !== fStation) continue;
        if (fYear && String(p.CrimeRegisteredDate || "").slice(0, 4) !== fYear) continue;
        const name = String(subheads.get(sub)?.CrimeHeadName || "Crime");
        const color = T.typeColors[sub] || T.muted;
        const marker = L.circleMarker([Number(p.latitude), Number(p.longitude)], {
          radius: 6, color: T.nodeBorder, weight: 1.5, fillColor: color, fillOpacity: 0.85,
        });
        marker.bindTooltip(`<b>${name}</b> · ${String(p.CrimeRegisteredDate)}`, { direction: "top", offset: [0, -6] });
        marker.bindPopup(
          `<div style="font-size:12px"><b>${name}</b><br/>${String(p.CrimeRegisteredDate)}<br/><a href="${base}/case${base ? ".html" : ""}?id=${p.CaseMasterID}">Open case →</a></div>`
        );
        marker.on("mouseover", function (this: any) { this.setStyle({ radius: 9, weight: 2 }); });
        marker.on("mouseout", function (this: any) { this.setStyle({ radius: 6, weight: 1.5 }); });
        marker.addTo(layerRef.current);
      }
    })();
  }, [points, fType, fStation, fYear, subheads, T]);

  return (
    <div className="flex h-[calc(100vh-4rem)] flex-col">
      <motion.div initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} className="mb-3">
        <div className="flex flex-wrap items-end justify-between gap-3">
          <div>
            <h1 className="flex items-center gap-2 text-[22px] font-bold tracking-tight">
              <MapIcon size={20} className="text-[var(--s2)]" /> Live Crime Map
            </h1>
            <p className="text-xs text-[var(--ink-muted)]">Hover a point for details · click to open the case.</p>
          </div>
          <div className="flex flex-wrap items-center gap-2">
            <select value={fStation} onChange={(e) => setFStation(e.target.value)} className="sel">
              <option value="">All stations</option>
              {(meta?.units || []).map((u: Dict) => (
                <option key={String(u.UnitID)} value={String(u.UnitID)}>{String(u.UnitName)}</option>
              ))}
            </select>
            <select value={fYear} onChange={(e) => setFYear(e.target.value)} className="sel">
              <option value="">All years</option>
              {years.map((y) => <option key={y} value={y}>{y}</option>)}
            </select>
          </div>
        </div>
        <div className="mt-3 flex max-w-full flex-wrap gap-1.5">
          <button onClick={() => setFType(0)} className="chip" style={fType === 0 ? { borderColor: "var(--s1)", color: "var(--ink)", background: "var(--s1-soft)" } : {}}>
            All types
          </button>
          {(meta?.subheads || []).map((s: Dict) => {
            const id = Number(s.CrimeSubHeadID);
            const active = fType === id;
            return (
              <button
                key={id}
                onClick={() => setFType(active ? 0 : id)}
                className="chip"
                style={active ? { borderColor: T.typeColors[id], color: "var(--ink)", background: "var(--surface-3)" } : {}}
              >
                <span className="h-2 w-2 rounded-full" style={{ background: T.typeColors[id] || T.muted }} />
                {String(s.CrimeHeadName)}
              </button>
            );
          })}
        </div>
      </motion.div>
      {err && <div className="mb-2 text-sm text-[var(--bad)]">{err}</div>}
      <div className="card relative flex-1 overflow-hidden">
        {!ready && <Skeleton className="absolute inset-4 z-10" />}
        <div ref={ref} className="h-full w-full" />
      </div>
    </div>
  );
}
