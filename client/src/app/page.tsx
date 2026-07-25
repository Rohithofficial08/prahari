"use client";

import { useEffect, useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import { FileText, Search as SearchIcon, AlertTriangle, Building2, MapPin, User, SlidersHorizontal, X } from "lucide-react";
import {
  ResponsiveContainer, AreaChart, Area, XAxis, YAxis, CartesianGrid, Tooltip,
  BarChart, Bar,
} from "recharts";
import { api, indexBy, Dict, caseUrl } from "@/lib/api";
import { Stagger, Item, CountUp, Skeleton, HoverCard } from "@/components/ui";
import { useTheme } from "@/components/theme";
import CrimePulse from "@/components/CrimePulse";
import AlertStrip from "@/components/AlertStrip";
import { TrendingUp, TrendingDown } from "lucide-react";

export default function Dashboard() {
  const router = useRouter();
  const { c: T } = useTheme();
  const [cases, setCases] = useState<Dict[] | null>(null); // sample for the table (server-limited)
  const [stats, setStats] = useState<Dict | null>(null); // true aggregate counts, any dataset size
  const [meta, setMeta] = useState<Dict | null>(null);
  const [err, setErr] = useState("");

  // filters
  const [q, setQ] = useState("");
  const [fStation, setFStation] = useState("");
  const [fType, setFType] = useState("");
  const [fStatus, setFStatus] = useState("");
  const hasFilters = q || fStation || fType || fStatus;

  const filterQS = useMemo(() => {
    const p = new URLSearchParams();
    if (fStation) p.set("station", fStation);
    if (fType) p.set("subhead", fType);
    if (fStatus) p.set("status", fStatus);
    if (q.trim()) p.set("q", q.trim());
    const s = p.toString();
    return s ? `&${s}` : "";
  }, [fStation, fType, fStatus, q]);

  const statsQS = useMemo(() => {
    const p = new URLSearchParams();
    if (fStation) p.set("station", fStation);
    if (fType) p.set("subhead", fType);
    if (fStatus) p.set("status", fStatus);
    const s = p.toString();
    return s ? `?${s}` : "";
  }, [fStation, fType, fStatus]);

  useEffect(() => {
    api.meta().then(setMeta).catch((e) => setErr(String(e.message || e)));
  }, []);

  useEffect(() => {
    const h = setTimeout(() => {
      api.cases(filterQS).then((c) => setCases(c.cases)).catch((e) => setErr(String(e.message || e)));
    }, 250); // debounce search typing
    return () => clearTimeout(h);
  }, [filterQS]);

  useEffect(() => {
    api.stats(statsQS).then(setStats).catch(() => {});
  }, [statsQS]);

  const units = useMemo(() => indexBy(meta?.units || [], "UnitID"), [meta]);
  const subheads = useMemo(() => indexBy(meta?.subheads || [], "CrimeSubHeadID"), [meta]);
  const statuses = useMemo(() => indexBy(meta?.statuses || [], "CaseStatusID"), [meta]);

  // table rows are already server-filtered (station/type/status/search) — no client re-filtering needed
  const tableRows = cases || [];

  const byMonth = useMemo(() => {
    return (stats?.byMonth || []).map((r: Dict) => ({ month: String(r.month).slice(2), count: Number(r.count) }));
  }, [stats]);

  const byType = useMemo(() => {
    return (stats?.byType || [])
      .map((r: Dict) => ({ type: subheads.get(Number(r.subheadId))?.CrimeHeadName || "Other", count: Number(r.count) }))
      .sort((a: Dict, b: Dict) => Number(b.count) - Number(a.count));
  }, [stats, subheads]);

  if (err)
    return (
      <div className="card mx-auto max-w-lg p-8 text-center">
        <AlertTriangle className="mx-auto mb-3 text-[var(--bad)]" />
        <div className="mb-1 font-semibold">API unreachable</div>
        <div className="text-xs text-[var(--ink-muted)]">{err}</div>
      </div>
    );

  const loading = !stats;
  const total = Number(stats?.total ?? 0);
  const byStatusMap = new Map((stats?.byStatus || []).map((r: Dict) => [Number(r.statusId), Number(r.count)]));
  const open = Number(byStatusMap.get(1) || 0);
  const undetected = Number(byStatusMap.get(4) || 0);

  // 30-day trend vs the previous 30 days, computed from the monthly aggregate (approximation, scales to any dataset size)
  const trend = (() => {
    if (!stats?.byMonth?.length) return null;
    const months = stats.byMonth as { month: string; count: number }[];
    const cur = months[months.length - 1]?.count;
    const prev = months[months.length - 2]?.count;
    if (!prev) return null;
    return Math.round(((cur - prev) / prev) * 100);
  })();

  const kpis = [
    { label: hasFilters ? "Matching FIRs" : "Total FIRs on record", value: total, Icon: FileText, color: T.s1, soft: "var(--s1-soft)" },
    { label: "Under Investigation", value: open, Icon: SearchIcon, color: T.s3, soft: "var(--warn-soft)" },
    { label: "Undetected", value: undetected, Icon: AlertTriangle, color: T.bad, soft: "var(--bad-soft)" },
    { label: "Police Stations", value: meta?.units?.length ?? 0, Icon: Building2, color: T.s2, soft: "var(--good-soft)" },
  ];

  const STATUS_DOT: Record<string, string> = {
    "Under Investigation": T.s3, "Charge Sheeted": T.good, Closed: T.muted, Undetected: T.bad,
  };

  return (
    <Stagger>
      <Item className="mb-5 flex items-end justify-between">
        <div>
          <h1 className="text-[22px] font-bold tracking-tight">Executive Intelligence</h1>
          <p className="text-xs text-[var(--ink-muted)]">Live crime overview · Bengaluru, Mysuru & Mangaluru divisions</p>
        </div>
        <span className="chip"><span className="h-1.5 w-1.5 animate-pulse rounded-full bg-[var(--s2)]" /> Live · Catalyst Data Store</span>
      </Item>

      {/* cross-station organized-series alerts */}
      <Item>
        <AlertStrip units={units} />
      </Item>

      {/* filter bar — everything below reacts to it */}
      <Item className="mb-5">
        <div className="card flex flex-wrap items-center gap-2 p-3">
          <SlidersHorizontal size={14} className="ml-1 text-[var(--ink-muted)]" />
          <input
            value={q}
            onChange={(e) => setQ(e.target.value)}
            placeholder="Search facts, crime no, station…"
            className="inp w-56"
          />
          <select value={fStation} onChange={(e) => setFStation(e.target.value)} className="sel">
            <option value="">All stations</option>
            {(meta?.units || []).map((u: Dict) => (
              <option key={String(u.UnitID)} value={String(u.UnitID)}>{String(u.UnitName)}</option>
            ))}
          </select>
          <select value={fType} onChange={(e) => setFType(e.target.value)} className="sel">
            <option value="">All crime types</option>
            {(meta?.subheads || []).map((s: Dict) => (
              <option key={String(s.CrimeSubHeadID)} value={String(s.CrimeSubHeadID)}>{String(s.CrimeHeadName)}</option>
            ))}
          </select>
          <select value={fStatus} onChange={(e) => setFStatus(e.target.value)} className="sel">
            <option value="">All statuses</option>
            {(meta?.statuses || []).map((s: Dict) => (
              <option key={String(s.CaseStatusID)} value={String(s.CaseStatusID)}>{String(s.CaseStatusName)}</option>
            ))}
          </select>
          {hasFilters && (
            <button
              onClick={() => { setQ(""); setFStation(""); setFType(""); setFStatus(""); }}
              className="chip"
            >
              <X size={11} /> Clear · {total.toLocaleString()} result{total === 1 ? "" : "s"}
            </button>
          )}
        </div>
      </Item>

      {/* KPI tiles */}
      <div className="mb-5 grid grid-cols-2 gap-4 xl:grid-cols-4">
        {kpis.map(({ label, value, Icon, color, soft }) => (
          <Item key={label}>
            <div className="card card-hover flex items-center gap-4 p-4">
              <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-lg" style={{ background: soft }}>
                <Icon size={19} style={{ color }} />
              </div>
              <div className="min-w-0">
                <div className="flex items-center gap-2">
                  <div className="text-[26px] font-bold leading-7" style={{ color }}>
                    {loading ? <Skeleton className="h-7 w-14" /> : <CountUp value={value} />}
                  </div>
                  {label.includes("FIRs") && trend !== null && !loading && (
                    <span
                      className="flex items-center gap-0.5 rounded-md px-1.5 py-0.5 text-[10px] font-bold"
                      style={{
                        color: trend > 0 ? T.bad : T.good,
                        background: trend > 0 ? "var(--bad-soft)" : "var(--good-soft)",
                      }}
                      title="Registered FIRs, last 30 days vs the previous 30"
                    >
                      {trend > 0 ? <TrendingUp size={10} /> : <TrendingDown size={10} />}
                      {Math.abs(trend)}% · 30d
                    </span>
                  )}
                </div>
                <div className="mt-0.5 text-[11px] text-[var(--ink-muted)]">{label}</div>
              </div>
            </div>
          </Item>
        ))}
      </div>

      {/* charts */}
      <div className="mb-5 grid gap-4 lg:grid-cols-2">
        <Item>
          <div className="card p-5">
            <div className="mb-4 text-[13px] font-semibold text-[var(--ink-2)]">Registered FIRs per month</div>
            {loading ? <Skeleton className="h-[210px]" /> : (
              <ResponsiveContainer width="100%" height={210}>
                <AreaChart data={byMonth} margin={{ top: 4, right: 8, bottom: 0, left: -22 }}>
                  <defs>
                    <linearGradient id="gBlue" x1="0" y1="0" x2="0" y2="1">
                      <stop offset="0%" stopColor={T.s1} stopOpacity={0.28} />
                      <stop offset="100%" stopColor={T.s1} stopOpacity={0} />
                    </linearGradient>
                  </defs>
                  <CartesianGrid stroke={T.grid} vertical={false} />
                  <XAxis dataKey="month" tick={{ fill: T.muted, fontSize: 10 }} stroke={T.baseline} tickLine={false} />
                  <YAxis tick={{ fill: T.muted, fontSize: 10 }} stroke="transparent" tickLine={false} />
                  <Tooltip cursor={{ stroke: T.baseline }} contentStyle={{ background: T.surface2, border: `1px solid ${T.grid}`, borderRadius: 8, color: T.ink2, fontSize: 12 }} />
                  <Area type="monotone" dataKey="count" name="FIRs" stroke={T.s1} strokeWidth={2} fill="url(#gBlue)" dot={false} activeDot={{ r: 4, strokeWidth: 0 }} />
                </AreaChart>
              </ResponsiveContainer>
            )}
          </div>
        </Item>
        <Item>
          <div className="card p-5">
            <div className="mb-4 text-[13px] font-semibold text-[var(--ink-2)]">Cases by crime type</div>
            {loading ? <Skeleton className="h-[210px]" /> : (
              <ResponsiveContainer width="100%" height={210}>
                <BarChart data={byType} layout="vertical" margin={{ top: 0, right: 26, bottom: 0, left: 30 }}>
                  <CartesianGrid stroke={T.grid} horizontal={false} />
                  <XAxis type="number" tick={{ fill: T.muted, fontSize: 10 }} stroke="transparent" tickLine={false} />
                  <YAxis type="category" dataKey="type" width={112} tick={{ fill: T.ink2, fontSize: 10.5 }} stroke="transparent" tickLine={false} />
                  <Tooltip cursor={{ fill: T.surface2 }} contentStyle={{ background: T.surface2, border: `1px solid ${T.grid}`, borderRadius: 8, color: T.ink2, fontSize: 12 }} />
                  <Bar dataKey="count" name="Cases" fill={T.s1} radius={[0, 3, 3, 0]} barSize={11} />
                </BarChart>
              </ResponsiveContainer>
            )}
          </div>
        </Item>
      </div>

      {/* crime pulse forecast */}
      <Item className="mb-5">
        {loading ? <Skeleton className="h-64" /> : <CrimePulse cases={tableRows} subheads={subheads} />}
      </Item>

      {/* case table */}
      <Item>
        <div className="card overflow-hidden">
          <div className="flex items-center justify-between px-5 pt-4 pb-2">
            <div className="text-[13px] font-semibold text-[var(--ink-2)]">
              {hasFilters ? `Cases (${total.toLocaleString()})` : "Recent cases"}
            </div>
            <div className="text-[11px] text-[var(--ink-muted)]">click a row → Investigation Co-pilot</div>
          </div>
          <div className="max-h-[420px] overflow-auto">
            <table className="tbl w-full">
              <thead>
                <tr>
                  <th>Crime No</th><th>Date</th><th>Type</th><th>Station</th><th>Status</th><th>Brief facts</th>
                </tr>
              </thead>
              <tbody>
                {loading &&
                  Array.from({ length: 8 }).map((_, i) => (
                    <tr key={i}><td colSpan={6}><Skeleton className="h-5 w-full" /></td></tr>
                  ))}
                {!loading && tableRows.length === 0 && (
                  <tr><td colSpan={6} className="py-8 text-center text-[var(--ink-muted)]">No cases match the current filters.</td></tr>
                )}
                {tableRows.slice(0, 60).map((c) => {
                  const status = String(statuses.get(Number(c.CaseStatusID))?.CaseStatusName || "");
                  const station = units.get(Number(c.PoliceStationID));
                  return (
                    <tr key={String(c.CaseMasterID)} onClick={() => router.push(caseUrl(String(c.CaseMasterID)))}>
                      <td className="whitespace-nowrap font-medium text-[var(--s1)]">
                        <HoverCard trigger={<span>{String(c.CrimeNo)}</span>}>
                          <span className="block text-[11px] leading-relaxed text-[var(--ink-2)]">
                            <span className="mb-1 flex items-center gap-1.5 font-semibold text-[var(--ink)]">
                              <FileText size={12} /> FIR {String(c.CrimeNo)}
                            </span>
                            <span className="flex items-center gap-1.5"><MapPin size={11} className="text-[var(--ink-muted)]" /> {String(station?.UnitName || "—")}</span>
                            <span className="flex items-center gap-1.5"><User size={11} className="text-[var(--ink-muted)]" /> Registered {String(c.CrimeRegisteredDate)}</span>
                            <span className="mt-1.5 block text-[var(--ink-muted)]">{String(c.BriefFacts).slice(0, 140)}…</span>
                          </span>
                        </HoverCard>
                      </td>
                      <td className="whitespace-nowrap text-[var(--ink-2)]">{String(c.CrimeRegisteredDate)}</td>
                      <td className="whitespace-nowrap text-[var(--ink-2)]">{String(subheads.get(Number(c.CrimeMinorHeadID))?.CrimeHeadName || "—")}</td>
                      <td className="whitespace-nowrap text-[var(--ink-2)]">{String(station?.UnitName || "—")}</td>
                      <td className="whitespace-nowrap">
                        <span className="chip">
                          <span className="h-1.5 w-1.5 rounded-full" style={{ background: STATUS_DOT[status] || T.muted }} />
                          {status}
                        </span>
                      </td>
                      <td className="max-w-[380px] truncate text-[var(--ink-muted)]">{String(c.BriefFacts)}</td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </div>
      </Item>
    </Stagger>
  );
}
