"use client";

import { Suspense, useCallback, useEffect, useState } from "react";
import { useSearchParams } from "next/navigation";
import Link from "next/link";
import { motion, AnimatePresence } from "framer-motion";
import {
  Sparkles, ChevronLeft, Users, Scale, ListChecks, CheckCircle2, Circle,
  AlertTriangle, Link2, ShieldAlert, FileText, Loader2, Printer, FileCheck2,
  Pencil, Trash2, Plus, X, Save,
} from "lucide-react";
import { api, Dict, navUrl, caseUrl } from "@/lib/api";
import { ScoreRing, PriorityBadge, Skeleton, Stagger, Item } from "@/components/ui";
import PrintBrief from "@/components/PrintBrief";
import CaseTimeline from "@/components/CaseTimeline";
import { useLang } from "@/components/lang";

const today = () => new Date().toISOString().slice(0, 10);

function CasePage() {
  const id = useSearchParams().get("id");
  const { lang } = useLang();
  const [detail, setDetail] = useState<Dict | null>(null);
  const [copilot, setCopilot] = useState<Dict | null>(null);
  const [loading, setLoading] = useState(false);
  const [err, setErr] = useState("");
  const [saving, setSaving] = useState(false);

  // edit states
  const [editBrief, setEditBrief] = useState(false);
  const [briefText, setBriefText] = useState("");
  const [editRow, setEditRow] = useState<{ kind: string; rowid: string; name: string; age: string } | null>(null);
  const [addAccused, setAddAccused] = useState(false);
  const [addVictim, setAddVictim] = useState(false);
  const [newName, setNewName] = useState("");
  const [newAge, setNewAge] = useState("");
  const [newStep, setNewStep] = useState("");

  const refetch = useCallback(() => {
    if (!id) return;
    api.caseDetail(id).then(setDetail).catch((e) => setErr(String(e.message || e)));
  }, [id]);
  useEffect(refetch, [refetch]);

  async function mutate(fn: () => Promise<unknown>) {
    setSaving(true);
    setErr("");
    try {
      await fn();
      refetch();
    } catch (e: any) {
      setErr(String(e.message || e));
    } finally {
      setSaving(false);
      setEditRow(null);
      setAddAccused(false);
      setAddVictim(false);
      setNewName("");
      setNewAge("");
    }
  }

  async function runCopilot() {
    setLoading(true);
    setErr("");
    try {
      setCopilot(await api.copilot(id!, lang));
    } catch (e: any) {
      setErr(String(e.message || e));
    } finally {
      setLoading(false);
    }
  }

  if (!id)
    return (
      <div className="card p-6 text-sm">
        No case selected. <Link href={navUrl("/")} className="text-[var(--s1)]">Back to dashboard</Link>
      </div>
    );
  if (err && !detail) return <div className="card p-6 text-sm text-[var(--bad)]">{err}</div>;

  const c = detail?.case;

  const personRow = (p: Dict, kind: "accused" | "victims") => {
    const isAcc = kind === "accused";
    const name = String(isAcc ? p.AccusedName : p.VictimName);
    const rowid = String(p.ROWID);
    const editing = editRow?.kind === kind && editRow.rowid === rowid;
    return (
      <div key={rowid} className="group flex items-center justify-between gap-2 border-b border-[var(--grid-soft)] py-2 last:border-0">
        {editing ? (
          <>
            <input value={editRow.name} onChange={(e) => setEditRow({ ...editRow, name: e.target.value })} className="inp flex-1" />
            <input value={editRow.age} onChange={(e) => setEditRow({ ...editRow, age: e.target.value })} className="inp w-14" placeholder="Age" />
            <button
              title="Save"
              onClick={() =>
                mutate(() =>
                  api.updateRow(kind, rowid, isAcc
                    ? { AccusedName: editRow.name, AgeYear: Number(editRow.age) || 0 }
                    : { VictimName: editRow.name, AgeYear: Number(editRow.age) || 0 })
                )
              }
              className="text-[var(--good)]"
            ><Save size={14} /></button>
            <button title="Cancel" onClick={() => setEditRow(null)} className="text-[var(--ink-muted)]"><X size={14} /></button>
          </>
        ) : (
          <>
            {isAcc ? (
              <Link href={`${navUrl("/accused")}?name=${encodeURIComponent(name)}`} className="text-[13px] font-medium text-[var(--s1)] hover:underline">
                {name}
              </Link>
            ) : (
              <span className="text-[13px] font-medium">{name}</span>
            )}
            <span className="flex items-center gap-1.5">
              <span className="chip">{isAcc ? `${p.PersonID} · ` : ""}{String(p.AgeYear)} yrs</span>
              <button
                title="Edit"
                onClick={() => setEditRow({ kind, rowid, name, age: String(p.AgeYear) })}
                className="text-[var(--ink-muted)] opacity-0 transition-opacity hover:text-[var(--s1)] group-hover:opacity-100"
              ><Pencil size={13} /></button>
              <button
                title="Delete"
                onClick={() => mutate(() => api.deleteRow(kind, rowid))}
                className="text-[var(--ink-muted)] opacity-0 transition-opacity hover:text-[var(--bad)] group-hover:opacity-100"
              ><Trash2 size={13} /></button>
            </span>
          </>
        )}
      </div>
    );
  };

  const addForm = (kind: "accused" | "victims") => (
    <div className="mt-2 flex items-center gap-2">
      <input value={newName} onChange={(e) => setNewName(e.target.value)} placeholder="Full name" className="inp flex-1" autoFocus />
      <input value={newAge} onChange={(e) => setNewAge(e.target.value)} placeholder="Age" className="inp w-16" />
      <button
        onClick={() => {
          if (!newName.trim()) return;
          const base = { CaseMasterID: Number(id), AgeYear: Number(newAge) || 0, GenderID: 1 };
          mutate(() =>
            api.addRow(kind, kind === "accused"
              ? { ...base, AccusedMasterID: Math.floor(Date.now() / 1000), AccusedName: newName.trim(), PersonID: `A${(detail?.accused?.length || 0) + 1}` }
              : { ...base, VictimMasterID: Math.floor(Date.now() / 1000), VictimName: newName.trim(), VictimPolice: "0" })
          );
        }}
        className="rounded-lg bg-[var(--s1)] px-3 py-1.5 text-[11px] font-semibold text-white"
      >Add</button>
      <button onClick={() => { setAddAccused(false); setAddVictim(false); }} className="text-[var(--ink-muted)]"><X size={14} /></button>
    </div>
  );

  return (
    <>
    {detail && <PrintBrief detail={detail} copilot={copilot} />}
    <div className="grid items-start gap-6 print:hidden xl:grid-cols-[1fr_440px]">
      {/* ============ left: case facts ============ */}
      <Stagger>
        <Item>
          <Link href={navUrl("/")} className="mb-2 inline-flex items-center gap-1 text-[11px] text-[var(--ink-muted)] hover:text-[var(--ink-2)]">
            <ChevronLeft size={13} /> Dashboard
          </Link>
          {!c ? (
            <Skeleton className="h-10 w-2/3" />
          ) : (
            <div className="flex items-center justify-between">
              <div>
                <h1 className="text-[20px] font-bold tracking-tight">FIR {String(c.CrimeNo)}</h1>
                <div className="text-[11px] text-[var(--ink-muted)]">
                  Registered {String(c.CrimeRegisteredDate)} · Incident {String(c.IncidentFromDate)}
                </div>
              </div>
              {saving && <span className="chip"><Loader2 size={11} className="animate-spin" /> saving…</span>}
            </div>
          )}
        </Item>

        {/* brief facts — editable */}
        <Item className="mt-4">
          <div className="card group p-5">
            <div className="mb-2 flex items-center justify-between">
              <div className="flex items-center gap-2 text-[11px] font-semibold uppercase tracking-[0.08em] text-[var(--ink-muted)]">
                <FileText size={13} /> Brief facts
              </div>
              {c && !editBrief && (
                <button
                  title="Edit brief facts"
                  onClick={() => { setBriefText(String(c.BriefFacts)); setEditBrief(true); }}
                  className="text-[var(--ink-muted)] opacity-0 transition-opacity hover:text-[var(--s1)] group-hover:opacity-100"
                ><Pencil size={14} /></button>
              )}
            </div>
            {!c ? <Skeleton className="h-16" /> : editBrief ? (
              <div>
                <textarea
                  value={briefText}
                  onChange={(e) => setBriefText(e.target.value)}
                  rows={5}
                  className="inp w-full resize-y text-[13px] leading-relaxed"
                  autoFocus
                />
                <div className="mt-2 flex gap-2">
                  <button
                    onClick={() => mutate(async () => { await api.updateBrief(id, briefText); setEditBrief(false); })}
                    className="inline-flex items-center gap-1.5 rounded-lg bg-[var(--s1)] px-3 py-1.5 text-[11px] font-semibold text-white"
                  ><Save size={12} /> Save</button>
                  <button onClick={() => setEditBrief(false)} className="chip">Cancel</button>
                </div>
              </div>
            ) : (
              <p className="text-[13.5px] leading-relaxed text-[var(--ink-2)]">{String(c.BriefFacts)}</p>
            )}
          </div>
        </Item>

        <div className="mt-4 grid gap-4 sm:grid-cols-2">
          {/* accused — CRUD */}
          <Item>
            <div className="card h-full p-5">
              <div className="mb-3 flex items-center justify-between">
                <div className="flex items-center gap-2 text-[11px] font-semibold uppercase tracking-[0.08em] text-[var(--ink-muted)]">
                  <Users size={13} /> Accused ({detail?.accused?.length ?? "…"})
                </div>
                <button title="Add accused" onClick={() => { setAddAccused(true); setAddVictim(false); }} className="text-[var(--ink-muted)] hover:text-[var(--s1)]"><Plus size={15} /></button>
              </div>
              {!detail ? <Skeleton className="h-12" /> : detail.accused.length === 0 && !addAccused ? (
                <div className="text-sm text-[var(--ink-muted)]">Unknown / not yet identified</div>
              ) : (
                detail.accused.map((a: Dict) => personRow(a, "accused"))
              )}
              {addAccused && addForm("accused")}
            </div>
          </Item>

          {/* victims — CRUD */}
          <Item>
            <div className="card h-full p-5">
              <div className="mb-3 flex items-center justify-between">
                <div className="flex items-center gap-2 text-[11px] font-semibold uppercase tracking-[0.08em] text-[var(--ink-muted)]">
                  <Scale size={13} /> Victims & sections
                </div>
                <button title="Add victim" onClick={() => { setAddVictim(true); setAddAccused(false); }} className="text-[var(--ink-muted)] hover:text-[var(--s1)]"><Plus size={15} /></button>
              </div>
              {!detail ? <Skeleton className="h-12" /> : (
                <>
                  {detail.victims.map((v: Dict) => personRow(v, "victims"))}
                  {addVictim && addForm("victims")}
                  <div className="mt-3 flex flex-wrap gap-1.5">
                    {detail.sections.map((s: Dict, i: number) => (
                      <span key={i} className="chip">{String(s.ActID)} § {String(s.SectionID)}</span>
                    ))}
                  </div>
                </>
              )}
            </div>
          </Item>
        </div>

        {/* checklist — toggle / add / delete */}
        <Item className="mt-4">
          <div className="card p-5">
            <div className="mb-3 flex items-center gap-2 text-[11px] font-semibold uppercase tracking-[0.08em] text-[var(--ink-muted)]">
              <ListChecks size={13} /> Investigation checklist
              <span className="ml-auto font-normal normal-case tracking-normal">click a step to toggle</span>
            </div>
            <div className="grid gap-x-8 sm:grid-cols-2">
              {!detail ? <Skeleton className="h-20" /> : detail.checklist.map((s: Dict) => {
                const done = String(s.IsCompleted) === "true";
                const rowid = String(s.ROWID);
                return (
                  <div key={rowid} className="group flex items-center gap-2.5 py-1.5 text-[13px]">
                    <button
                      title={done ? "Mark pending" : "Mark completed"}
                      onClick={() =>
                        mutate(() => api.updateRow("checklist", rowid, done ? { IsCompleted: false } : { IsCompleted: true, CompletedDate: today() }))
                      }
                      className="flex items-center"
                    >
                      {done ? (
                        <CheckCircle2 size={15} className="shrink-0 text-[var(--good)]" />
                      ) : (
                        <Circle size={15} className="shrink-0 text-[var(--bad)]" />
                      )}
                    </button>
                    <span className={done ? "text-[var(--ink-muted)] line-through decoration-[var(--grid)]" : "font-medium"}>
                      {String(s.StepName)}
                    </span>
                    <span className="ml-auto flex items-center gap-1.5">
                      {done && s.CompletedDate ? <span className="text-[10px] text-[var(--ink-muted)]">{String(s.CompletedDate)}</span> : null}
                      <button
                        title="Remove step"
                        onClick={() => mutate(() => api.deleteRow("checklist", rowid))}
                        className="text-[var(--ink-muted)] opacity-0 transition-opacity hover:text-[var(--bad)] group-hover:opacity-100"
                      ><Trash2 size={12} /></button>
                    </span>
                  </div>
                );
              })}
            </div>
            <div className="mt-3 flex items-center gap-2 border-t border-[var(--grid-soft)] pt-3">
              <input
                value={newStep}
                onChange={(e) => setNewStep(e.target.value)}
                onKeyDown={(e) => {
                  if (e.key === "Enter" && newStep.trim())
                    mutate(async () => {
                      await api.addRow("checklist", { CaseMasterID: Number(id), ChecklistID: Math.floor(Date.now() / 1000), StepName: newStep.trim(), IsCompleted: false });
                      setNewStep("");
                    });
                }}
                placeholder="Add investigation step (e.g. Dog Squad Report)…"
                className="inp flex-1"
              />
              <button
                onClick={() => {
                  if (!newStep.trim()) return;
                  mutate(async () => {
                    await api.addRow("checklist", { CaseMasterID: Number(id), ChecklistID: Math.floor(Date.now() / 1000), StepName: newStep.trim(), IsCompleted: false });
                    setNewStep("");
                  });
                }}
                className="inline-flex items-center gap-1 rounded-lg bg-[var(--s1)] px-3 py-1.5 text-[11px] font-semibold text-white"
              ><Plus size={12} /> Add step</button>
            </div>
          </div>
        </Item>

        {detail && (
          <Item className="mt-4">
            <CaseTimeline detail={detail} />
          </Item>
        )}
      </Stagger>

      {/* ============ right: co-pilot ============ */}
      <motion.div
        initial={{ opacity: 0, x: 20 }}
        animate={{ opacity: 1, x: 0 }}
        transition={{ duration: 0.5, ease: [0.22, 1, 0.36, 1] }}
        className="card sticky top-6 overflow-hidden"
      >
        <div className="border-b border-[var(--grid)] bg-gradient-to-r from-[var(--s1-soft)] to-transparent p-5">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-3">
              <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-[var(--s1-soft)]">
                <Sparkles size={16} className="text-[var(--s1)]" />
              </div>
              <div>
                <div className="text-[14px] font-bold">Investigation Co-pilot</div>
                <div className="text-[10px] text-[var(--ink-muted)]">Evidence-cited reasoning · GLM-4.7-Flash</div>
              </div>
            </div>
            <div className="flex items-center gap-2">
            {copilot && (
              <button
                onClick={() => window.print()}
                title="Export formal Investigation Brief as PDF"
                className="inline-flex items-center gap-1.5 rounded-lg border border-[var(--grid)] bg-[var(--surface-2)] px-3 py-2 text-[12px] font-semibold text-[var(--ink-2)] transition-all hover:border-[var(--baseline)] hover:text-[var(--ink)] active:scale-[0.98]"
              >
                <Printer size={13} /> Brief
              </button>
            )}
            <button
              onClick={runCopilot}
              disabled={loading || !detail}
              className="inline-flex items-center gap-1.5 rounded-lg bg-[var(--s1)] px-4 py-2 text-[12px] font-semibold text-white transition-all hover:brightness-110 active:scale-[0.98] disabled:opacity-50"
            >
              {loading ? <Loader2 size={13} className="animate-spin" /> : <Sparkles size={13} />}
              {loading ? "Analyzing…" : copilot ? "Re-analyze" : "Analyze case"}
            </button>
            </div>
          </div>
        </div>

        <div className="max-h-[calc(100vh-160px)] space-y-5 overflow-y-auto p-5">
          {err && <div className="text-xs text-[var(--bad)]">{err}</div>}

          {!copilot && !loading && (
            <div className="py-6 text-center text-[12.5px] leading-relaxed text-[var(--ink-muted)]">
              The co-pilot reviews this case against all 400+ FIRs:
              <br />investigation gaps · similar cases · repeat offenders · next actions.
              <br />
              <span className="text-[var(--ink-2)]">Every claim is backed by evidence.</span>
            </div>
          )}

          {loading && (
            <div className="space-y-3 py-2">
              <div className="flex items-center gap-2 text-[12px] text-[var(--ink-muted)]">
                <span className="dot" /><span className="dot" /><span className="dot" />
                <span className="ml-1">Reasoning over case evidence…</span>
              </div>
              <Skeleton className="h-16" /><Skeleton className="h-24" /><Skeleton className="h-16" />
            </div>
          )}

          <AnimatePresence>
            {copilot && !loading && (
              <Stagger delay={0.08}>
                {copilot.investigationScore !== null && (
                  <Item>
                    <div className="flex items-center gap-4">
                      <ScoreRing score={Number(copilot.investigationScore)} />
                      <div className="min-w-0">
                        <div className="text-[12px] font-semibold">Investigation completeness</div>
                        {copilot.missingSteps?.length > 0 && (
                          <div className="mt-1 flex flex-wrap gap-1.5">
                            {copilot.missingSteps.map((m: string) => (
                              <span key={m} className="chip" style={{ color: "var(--bad)", borderColor: "var(--bad-soft)" }}>{m}</span>
                            ))}
                          </div>
                        )}
                      </div>
                    </div>
                  </Item>
                )}

                {copilot.repeatOffenderSignals?.length > 0 && (
                  <Item>
                    <div className="rounded-xl border border-[var(--bad-soft)] bg-[var(--bad-soft)] p-3.5">
                      <div className="mb-1.5 flex items-center gap-2 text-[11px] font-bold uppercase tracking-wider text-[var(--bad)]">
                        <ShieldAlert size={13} /> Repeat offender signals
                      </div>
                      {copilot.repeatOffenderSignals.map((r: Dict) => (
                        <div key={String(r.name)} className="flex items-center justify-between py-1 text-[12.5px]">
                          <Link href={`${navUrl("/accused")}?name=${encodeURIComponent(String(r.name))}`} className="font-medium text-[var(--s1)] hover:underline">
                            {String(r.name)}
                          </Link>
                          <span className="text-[11px] text-[var(--ink-2)]">{String(r.priorCases)} prior case(s)</span>
                        </div>
                      ))}
                    </div>
                  </Item>
                )}

                {copilot.ai?.recommendations && (
                  <Item>
                    <div className="mb-2 flex items-center gap-2 text-[11px] font-bold uppercase tracking-wider text-[var(--ink-2)]">
                      <Sparkles size={12} className="text-[var(--s1)]" /> Recommended actions
                    </div>
                    <div className="space-y-2.5">
                      {copilot.ai.recommendations.map((r: Dict, i: number) => (
                        <motion.div
                          key={i}
                          initial={{ opacity: 0, y: 10 }}
                          animate={{ opacity: 1, y: 0 }}
                          transition={{ delay: 0.15 + i * 0.1 }}
                          className="rounded-xl border border-[var(--grid)] bg-[var(--surface-2)] p-3.5 transition-colors hover:border-[var(--baseline)]"
                        >
                          <div className="flex items-start gap-2.5">
                            <PriorityBadge p={String(r.priority)} />
                            <span className="text-[12.5px] font-medium leading-relaxed">{String(r.action)}</span>
                          </div>
                          <ul className="mt-2 space-y-1 border-l-2 border-[var(--grid)] pl-3">
                            {(r.because || []).map((b: string, j: number) => (
                              <li key={j} className="text-[11px] leading-relaxed text-[var(--ink-muted)]">{b}</li>
                            ))}
                          </ul>
                        </motion.div>
                      ))}
                    </div>
                  </Item>
                )}

                {copilot.similarCases?.length > 0 && (
                  <Item>
                    <div className="mb-2 flex items-center gap-2 text-[11px] font-bold uppercase tracking-wider text-[var(--ink-2)]">
                      <Link2 size={12} className="text-[var(--s4)]" /> Similar cases
                    </div>
                    <div className="space-y-2">
                      {copilot.similarCases.map((s: Dict) => (
                        <Link
                          key={String(s.caseId)}
                          href={caseUrl(String(s.caseId))}
                          className="block rounded-xl border border-[var(--grid)] p-3 transition-colors hover:border-[var(--s4)] hover:bg-[var(--surface-2)]"
                        >
                          <div className="flex items-center justify-between">
                            <span className="text-[12px] font-semibold text-[var(--s1)]">{String(s.crimeNo)}</span>
                            <span className="chip">{Math.round(Number(s.score) * 100)}% match</span>
                          </div>
                          <div className="mt-1 flex flex-wrap gap-1">
                            {(s.reasons || []).map((r: string, i: number) => (
                              <span key={i} className="text-[10px] text-[var(--ink-muted)]">• {r}</span>
                            ))}
                          </div>
                        </Link>
                      ))}
                    </div>
                  </Item>
                )}

                {copilot.ai?.riskIndicators?.length > 0 && (
                  <Item>
                    <div className="mb-2 flex items-center gap-2 text-[11px] font-bold uppercase tracking-wider text-[var(--ink-2)]">
                      <AlertTriangle size={12} className="text-[var(--s3)]" /> Risk indicators
                    </div>
                    {copilot.ai.riskIndicators.map((r: string, i: number) => (
                      <div key={i} className="py-1 text-[11.5px] leading-relaxed text-[var(--ink-muted)]">• {r}</div>
                    ))}
                  </Item>
                )}

                {copilot.aiError && (
                  <div className="text-[11px] text-[var(--bad)]">
                    AI layer degraded (rule-based results shown): {String(copilot.aiError)}
                  </div>
                )}

                <Item>
                  <div className="space-y-1.5 border-t border-[var(--grid)] pt-3">
                    {copilot.audit?.id && (
                      <div className="flex items-center gap-1.5 text-[10.5px] text-[var(--good)]">
                        <FileCheck2 size={12} />
                        Logged to audit trail · Ref CAL-{String(copilot.audit.id)} — every AI recommendation is accountable
                      </div>
                    )}
                    <div className="text-[10px] leading-relaxed text-[var(--ink-muted)]">
                      Bias safeguard: protected attributes (caste, religion) are excluded from all AI reasoning by design.
                      Recommendations are advisory; decisions rest with the Investigating Officer.
                    </div>
                  </div>
                </Item>
              </Stagger>
            )}
          </AnimatePresence>
        </div>
      </motion.div>
    </div>
    </>
  );
}

export default function Page() {
  return (
    <Suspense fallback={<div className="p-6 text-sm text-[var(--ink-muted)]">Loading…</div>}>
      <CasePage />
    </Suspense>
  );
}
