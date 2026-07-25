"use client";

import { useMemo } from "react";
import { motion } from "framer-motion";
import { Clock, PhoneIncoming, FileText, CheckCircle2, Lock, History } from "lucide-react";
import { Dict } from "@/lib/api";

type Ev = { at: string; sortKey: number; title: string; sub?: string; Icon: any; color: string };

function ts(s: string) {
  const d = new Date(String(s).replace(" ", "T"));
  return isNaN(d.getTime()) ? null : d.getTime();
}

/** AI Case Timeline — every event from the case record, chronologically. */
export default function CaseTimeline({ detail }: { detail: Dict }) {
  const events: Ev[] = useMemo(() => {
    const c = detail.case;
    const out: Ev[] = [];
    const push = (at: string, title: string, sub: string | undefined, Icon: any, color: string) => {
      const k = ts(at);
      if (k) out.push({ at: String(at), sortKey: k, title, sub, Icon, color });
    };
    push(c.IncidentFromDate, "Incident occurred", undefined, Clock, "var(--bad)");
    push(c.InfoReceivedPSDate, "Information received at police station", undefined, PhoneIncoming, "var(--s3)");
    push(c.CrimeRegisteredDate, "FIR registered", `Crime No ${c.CrimeNo}`, FileText, "var(--s1)");
    for (const s of detail.checklist || []) {
      if (String(s.IsCompleted) === "true" && s.CompletedDate)
        push(String(s.CompletedDate), String(s.StepName), "Investigation step completed", CheckCircle2, "var(--good)");
    }
    for (const a of detail.arrests || []) {
      const acc = (detail.accused || []).find((x: Dict) => String(x.AccusedMasterID) === String(a.AccusedMasterID));
      push(
        String(a.ArrestSurrenderDate),
        Number(a.ArrestSurrenderTypeID) === 2 ? "Surrender" : "Arrest",
        acc ? String(acc.AccusedName) : undefined,
        Lock,
        "var(--s4)"
      );
    }
    return out.sort((a, b) => a.sortKey - b.sortKey);
  }, [detail]);

  if (events.length < 2) return null;

  return (
    <div className="card p-5">
      <div className="mb-4 flex items-center gap-2 text-[11px] font-semibold uppercase tracking-[0.08em] text-[var(--ink-muted)]">
        <History size={13} /> Case timeline
      </div>
      <div className="relative ml-2 border-l border-[var(--grid)] pl-5">
        {events.map((e, i) => (
          <motion.div
            key={i}
            initial={{ opacity: 0, x: -8 }}
            animate={{ opacity: 1, x: 0 }}
            transition={{ delay: i * 0.05 }}
            className="relative pb-4 last:pb-0"
          >
            <span
              className="absolute -left-[27px] flex h-4 w-4 items-center justify-center rounded-full border-2 border-[var(--surface)]"
              style={{ background: e.color }}
            />
            <div className="text-[12.5px] font-medium leading-tight">{e.title}</div>
            {e.sub && <div className="text-[11px] text-[var(--ink-muted)]">{e.sub}</div>}
            <div className="text-[10px] text-[var(--ink-muted)]">{e.at}</div>
          </motion.div>
        ))}
      </div>
    </div>
  );
}
