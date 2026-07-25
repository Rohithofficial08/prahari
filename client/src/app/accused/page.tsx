"use client";

import { Suspense, useEffect, useMemo, useState } from "react";
import { useSearchParams } from "next/navigation";
import Link from "next/link";
import { motion } from "framer-motion";
import {
  ChevronLeft, ShieldAlert, MapPin, Phone, Ruler, Fingerprint, Car, Heart,
  Users, FileText, IdCard, Cake,
} from "lucide-react";
import { api, Dict, caseUrl, navUrl } from "@/lib/api";
import { ScoreRing, Skeleton, Stagger, Item } from "@/components/ui";
import { useTheme } from "@/components/theme";
import { useLang, t } from "@/components/lang";

/** Karnataka-motif accent: red-yellow ribbon, used sparingly per official signage convention. */
function StateRibbon() {
  return (
    <div className="mb-4 flex h-1.5 overflow-hidden rounded-full">
      <div className="flex-1" style={{ background: "#d03b3b" }} />
      <div className="flex-1" style={{ background: "#eda100" }} />
    </div>
  );
}

function AccusedPage() {
  const name = useSearchParams().get("name") || "";
  const [data, setData] = useState<Dict | null>(null);
  const [err, setErr] = useState("");
  const { lang } = useLang();
  const { c: T } = useTheme();

  useEffect(() => {
    if (!name) return;
    api.offender(name).then(setData).catch((e) => setErr(String(e.message || e)));
  }, [name]);

  const p = data?.profile as Dict | undefined;
  const cases = (data?.cases as Dict[]) || [];
  const associates = (data?.associates as string[]) || [];

  const stationCount = useMemo(() => new Set(cases.map((c) => String(c.PoliceStationID))).size, [cases]);

  if (!name) return <div className="card p-6 text-sm">{t(lang, "noAccusedSelected")}</div>;
  if (err) return <div className="card p-6 text-sm text-[var(--bad)]">{err}</div>;

  return (
    <div className="mx-auto max-w-4xl">
      <Link href={navUrl("/graph")} className="mb-2 inline-flex items-center gap-1 text-[11px] text-[var(--ink-muted)] hover:text-[var(--ink-2)]">
        <ChevronLeft size={13} /> {t(lang, "networkGraph")}
      </Link>
      <StateRibbon />

      {!data ? (
        <Skeleton className="h-56" />
      ) : (
        <Stagger>
          {/* profile header card */}
          <Item>
            <div className="card overflow-hidden">
              <div className="border-b border-[var(--grid)] bg-gradient-to-r from-[var(--bad-soft)] to-transparent p-6">
                <div className="flex flex-wrap items-center gap-5">
                  <div
                    className="flex h-16 w-16 shrink-0 items-center justify-center rounded-2xl text-2xl font-bold text-white"
                    style={{ background: String(p?.PhotoColor || T.bad) }}
                  >
                    {name[0]?.toUpperCase()}
                  </div>
                  <div className="min-w-0 flex-1">
                    <h1 className="text-[20px] font-bold tracking-tight">{name}</h1>
                    {p?.Alias && <div className="text-[12px] text-[var(--ink-muted)]">alias &ldquo;{String(p.Alias)}&rdquo;</div>}
                    <div className="mt-1 flex flex-wrap gap-1.5">
                      <span className="chip"><FileText size={11} /> {cases.length} {t(lang, "linkedCases")}</span>
                      <span className="chip"><MapPin size={11} /> {stationCount} {t(lang, "jurisdictions")}</span>
                      {p?.PrahariID && <span className="chip"><IdCard size={11} /> {String(p.PrahariID)}</span>}
                    </div>
                  </div>
                  {p?.RiskScore != null && <ScoreRing score={Number(p.RiskScore)} size={76} />}
                </div>
              </div>

              {/* details grid */}
              {p && (
                <div className="grid grid-cols-2 gap-x-6 gap-y-3 p-6 sm:grid-cols-3">
                  {[
                    [Cake, t(lang, "age"), p.Age ? `${p.Age}` : "—"],
                    [Heart, t(lang, "maritalStatus"), p.MaritalStatus || "—"],
                    [Phone, t(lang, "phone"), p.PhoneNumber || "—"],
                    [MapPin, t(lang, "address"), p.Address || "—"],
                    [Ruler, t(lang, "height"), p.Height || "—"],
                    [Fingerprint, t(lang, "marks"), p.IdentificationMarks || "—"],
                    [Car, t(lang, "vehicle"), p.VehicleNumber || "—"],
                    [IdCard, t(lang, "build"), p.Build || "—"],
                  ].map(([Icon, label, val]: any, i) => (
                    <div key={i} className="flex items-start gap-2">
                      <Icon size={14} className="mt-0.5 shrink-0 text-[var(--ink-muted)]" />
                      <div className="min-w-0">
                        <div className="text-[10px] uppercase tracking-wide text-[var(--ink-muted)]">{label}</div>
                        <div className="truncate text-[12.5px] font-medium">{val}</div>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </Item>

          {/* risk reasons */}
          {p && p.riskReasons?.length > 0 && (
            <Item className="mt-4">
              <div className="card p-5">
                <div className="mb-2 flex items-center gap-2 text-[11px] font-bold uppercase tracking-wider text-[var(--bad)]">
                  <ShieldAlert size={13} /> {t(lang, "whyThisRiskScore")}
                </div>
                {p.riskReasons.map((r: string, i: number) => (
                  <div key={i} className="py-1 text-[12.5px] text-[var(--ink-2)]">✓ {r}</div>
                ))}
              </div>
            </Item>
          )}

          <div className="mt-4 grid gap-4 md:grid-cols-2">
            {/* linked cases */}
            <Item>
              <div className="card h-full p-5">
                <div className="mb-3 flex items-center gap-2 text-[11px] font-bold uppercase tracking-wider text-[var(--ink-2)]">
                  <FileText size={13} className="text-[var(--s1)]" /> {t(lang, "linkedCases")}
                </div>
                <div className="max-h-72 space-y-2 overflow-y-auto">
                  {cases.map((c) => (
                    <Link key={String(c.CaseMasterID)} href={caseUrl(String(c.CaseMasterID))} className="block rounded-lg border border-[var(--grid)] p-2.5 text-[12px] transition-colors hover:border-[var(--s1)] hover:bg-[var(--surface-2)]">
                      <div className="flex justify-between">
                        <span className="font-semibold text-[var(--s1)]">{String(c.CrimeNo)}</span>
                        <span className="text-[10px] text-[var(--ink-muted)]">{String(c.CrimeRegisteredDate)}</span>
                      </div>
                      <div className="mt-0.5 truncate text-[var(--ink-muted)]">{String(c.BriefFacts)}</div>
                    </Link>
                  ))}
                </div>
              </div>
            </Item>

            {/* associates */}
            <Item>
              <div className="card h-full p-5">
                <div className="mb-3 flex items-center gap-2 text-[11px] font-bold uppercase tracking-wider text-[var(--ink-2)]">
                  <Users size={13} className="text-[var(--s4)]" /> {t(lang, "knownAssociates")}
                </div>
                {associates.length === 0 ? (
                  <div className="text-[12px] text-[var(--ink-muted)]">{t(lang, "noAssociates")}</div>
                ) : (
                  <div className="flex flex-wrap gap-2">
                    {associates.map((a) => (
                      <Link key={a} href={`${navUrl("/accused")}?name=${encodeURIComponent(a)}`} className="chip hover:border-[var(--s4)]">
                        {a}
                      </Link>
                    ))}
                  </div>
                )}
              </div>
            </Item>
          </div>
        </Stagger>
      )}
    </div>
  );
}

export default function Page() {
  return (
    <Suspense fallback={<div className="p-6 text-sm text-[var(--ink-muted)]">Loading…</div>}>
      <AccusedPage />
    </Suspense>
  );
}
