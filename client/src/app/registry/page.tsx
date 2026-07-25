"use client";

import { useEffect, useMemo, useState } from "react";
import { ResponsiveContainer, BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, Cell } from "recharts";
import { ShieldAlert, Users, Gauge, Fingerprint, Search } from "lucide-react";
import { api, caseUrl, Dict } from "@/lib/api";
import { Stagger, Item, CountUp, Skeleton, ScoreRing } from "@/components/ui";
import { useTheme } from "@/components/theme";

export default function RegistryPage() {
  const { c: T } = useTheme();
  const [data, setData] = useState<Dict | null>(null);
  const [err, setErr] = useState("");
  const [q, setQ] = useState("");
  const [selected, setSelected] = useState<Dict | null>(null);

  useEffect(() => {
    api.offenders().then(setData).catch((e) => setErr(String(e.message || e)));
  }, []);

  const offenders = (data?.offenders as Dict[]) || [];
  const filtered = useMemo(() => {
    if (!q.trim()) return offenders;
    const s = q.toLowerCase();
    return offenders.filter((o) => String(o.Name).toLowerCase().includes(s) || String(o.Alias || "").toLowerCase().includes(s));
  }, [offenders, q]);

  const riskColor = (score: number) => (score >= 75 ? T.bad : score >= 50 ? T.s3 : T.good);

  if (err) return <div className="card p-6 text-sm text-[var(--bad)]">{err}</div>;
  const loading = !data;

  return (
    <Stagger>
      <Item className="mb-5">
        <h1 className="flex items-center gap-2 text-[22px] font-bold tracking-tight">
          <ShieldAlert size={20} className="text-[var(--bad)]" /> Offender Risk Registry
        </h1>
        <p className="text-xs text-[var(--ink-muted)]">Aggregate risk scoring across every repeat offender in the database — explainable, not a black box.</p>
      </Item>

      {/* KPI tiles */}
      <div className="mb-5 grid grid-cols-2 gap-4 xl:grid-cols-4">
        {[
          { label: "Total repeat offenders", value: data?.total ?? 0, Icon: Users, color: T.s1, soft: "var(--s1-soft)" },
          { label: "High-risk flagged (≥75)", value: data?.highRisk ?? 0, Icon: ShieldAlert, color: T.bad, soft: "var(--bad-soft)" },
          { label: "Average risk score", value: data?.avgRisk ?? 0, Icon: Gauge, color: T.s3, soft: "var(--warn-soft)" },
          { label: "Profiles on record", value: offenders.length, Icon: Fingerprint, color: T.s4, soft: "var(--s1-soft)" },
        ].map(({ label, value, Icon, color, soft }) => (
          <Item key={label}>
            <div className="card flex items-center gap-4 p-4">
              <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-lg" style={{ background: soft }}>
                <Icon size={19} style={{ color }} />
              </div>
              <div>
                <div className="text-[26px] font-bold leading-7" style={{ color }}>
                  {loading ? <Skeleton className="h-7 w-14" /> : <CountUp value={Number(value)} />}
                </div>
                <div className="mt-0.5 text-[11px] text-[var(--ink-muted)]">{label}</div>
              </div>
            </div>
          </Item>
        ))}
      </div>

      {/* risk distribution */}
      <Item className="mb-5">
        <div className="card p-5">
          <div className="mb-4 text-[13px] font-semibold text-[var(--ink-2)]">Risk score distribution</div>
          {loading ? <Skeleton className="h-[180px]" /> : (
            <ResponsiveContainer width="100%" height={180}>
              <BarChart data={data?.distribution as Dict[]} margin={{ top: 4, right: 8, bottom: 0, left: -22 }}>
                <CartesianGrid stroke={T.grid} vertical={false} />
                <XAxis dataKey="bucket" tick={{ fill: T.muted, fontSize: 10 }} stroke="transparent" tickLine={false} />
                <YAxis tick={{ fill: T.muted, fontSize: 10 }} stroke="transparent" tickLine={false} />
                <Tooltip cursor={{ fill: T.surface2 }} contentStyle={{ background: T.surface2, border: `1px solid ${T.grid}`, borderRadius: 8, color: T.ink2, fontSize: 12 }} />
                <Bar dataKey="count" radius={[4, 4, 0, 0]}>
                  {((data?.distribution as Dict[]) || []).map((d, i) => (
                    <Cell key={i} fill={riskColor(Number(String(d.bucket).split("-")[0]))} />
                  ))}
                </Bar>
              </BarChart>
            </ResponsiveContainer>
          )}
        </div>
      </Item>

      <div className="grid gap-4 xl:grid-cols-[1fr_360px]">
        {/* registry table */}
        <Item>
          <div className="card overflow-hidden">
            <div className="flex items-center justify-between gap-3 border-b border-[var(--grid)] p-4">
              <div className="text-[13px] font-semibold text-[var(--ink-2)]">High-risk registry</div>
              <div className="relative">
                <Search size={12} className="absolute left-2.5 top-1/2 -translate-y-1/2 text-[var(--ink-muted)]" />
                <input value={q} onChange={(e) => setQ(e.target.value)} placeholder="Search name / alias…" className="inp w-52 pl-7" />
              </div>
            </div>
            <div className="max-h-[520px] overflow-y-auto">
              <table className="tbl w-full">
                <thead><tr><th>Name</th><th>Alias</th><th>Age</th><th>PRAHARI ID</th><th>Risk</th></tr></thead>
                <tbody>
                  {loading && Array.from({ length: 6 }).map((_, i) => <tr key={i}><td colSpan={5}><Skeleton className="h-5 w-full" /></td></tr>)}
                  {filtered.map((o) => (
                    <tr key={String(o.OffenderProfileID)} onClick={() => setSelected(o)}>
                      <td className="font-medium">{String(o.Name)}</td>
                      <td className="text-[var(--ink-muted)]">{String(o.Alias || "—")}</td>
                      <td className="text-[var(--ink-2)]">{String(o.Age)}</td>
                      <td className="text-[var(--ink-muted)]">{String(o.PrahariID)}</td>
                      <td>
                        <span className="chip" style={{ color: riskColor(Number(o.RiskScore)), borderColor: "transparent" }}>
                          ● {String(o.RiskScore)}
                        </span>
                      </td>
                    </tr>
                  ))}
                  {!loading && filtered.length === 0 && (
                    <tr><td colSpan={5} className="py-8 text-center text-[var(--ink-muted)]">No offenders match.</td></tr>
                  )}
                </tbody>
              </table>
            </div>
          </div>
        </Item>

        {/* dossier side panel */}
        <Item>
          <div className="card sticky top-6 p-5">
            {!selected ? (
              <div className="py-10 text-center text-[12.5px] text-[var(--ink-muted)]">
                <Fingerprint size={22} className="mx-auto mb-2 text-[var(--ink-muted)]" />
                Select a row to view the intelligence dossier.
              </div>
            ) : (
              <div>
                <div className="mb-3 flex items-center gap-3">
                  <div className="flex h-12 w-12 items-center justify-center rounded-xl text-lg font-bold text-white" style={{ background: String(selected.PhotoColor || T.bad) }}>
                    {String(selected.Name)[0]}
                  </div>
                  <div className="min-w-0">
                    <div className="truncate font-semibold">{String(selected.Name)}</div>
                    <div className="text-[11px] text-[var(--ink-muted)]">{String(selected.PrahariID)}</div>
                  </div>
                  <ScoreRing score={Number(selected.RiskScore)} size={56} />
                </div>
                <div className="mb-3 space-y-1 text-[11.5px] text-[var(--ink-2)]">
                  <div>Age {String(selected.Age)} · {String(selected.MaritalStatus)}</div>
                  <div>{String(selected.Address)}</div>
                  <div>{String(selected.PhoneNumber)}</div>
                </div>
                <div className="mb-1 text-[10px] font-bold uppercase tracking-wider text-[var(--ink-muted)]">Why this score</div>
                {(selected.riskReasons as string[])?.map((r, i) => (
                  <div key={i} className="py-0.5 text-[11.5px] text-[var(--ink-2)]">✓ {r}</div>
                ))}
                <a
                  href={`${(process.env.NEXT_PUBLIC_BASE_PATH || "")}/accused${process.env.NEXT_PUBLIC_BASE_PATH ? ".html" : ""}?name=${encodeURIComponent(String(selected.Name))}`}
                  className="mt-3 block rounded-lg bg-[var(--s1)] px-3 py-2 text-center text-[12px] font-semibold text-white"
                >
                  Open full profile →
                </a>
              </div>
            )}
          </div>
        </Item>
      </div>
    </Stagger>
  );
}
