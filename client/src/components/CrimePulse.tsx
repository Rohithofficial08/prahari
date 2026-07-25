"use client";

import { useMemo, useState } from "react";
import { Activity, TrendingUp } from "lucide-react";
import { Dict } from "@/lib/api";
import { useTheme } from "@/components/theme";

const DAYS = ["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"];
// 12 two-hour bins
const BINS = Array.from({ length: 12 }, (_, i) => i);
const binLabel = (b: number) => {
  const h = b * 2;
  const fmt = (x: number) => `${x % 12 === 0 ? 12 : x % 12}${x < 12 ? "AM" : "PM"}`;
  return `${fmt(h)}–${fmt((h + 2) % 24)}`;
};

export default function CrimePulse({
  cases,
  subheads,
}: {
  cases: Dict[];
  subheads: Map<number, Dict>;
}) {
  const { c: T } = useTheme();
  const [hover, setHover] = useState<{ d: number; b: number } | null>(null);

  const { grid, max, callouts } = useMemo(() => {
    // grid[day][bin] = { count, types: Map }
    const grid = DAYS.map(() => BINS.map(() => ({ count: 0, types: new Map<number, number>() })));
    for (const c of cases) {
      const raw = String(c.IncidentFromDate || "").replace(" ", "T");
      const d = new Date(raw);
      if (isNaN(d.getTime())) continue;
      const day = (d.getDay() + 6) % 7; // Mon=0
      const bin = Math.floor(d.getHours() / 2);
      const cell = grid[day][bin];
      cell.count++;
      const t = Number(c.CrimeMinorHeadID);
      cell.types.set(t, (cell.types.get(t) || 0) + 1);
    }
    let max = 1;
    const flat: { d: number; b: number; count: number; topType: number }[] = [];
    grid.forEach((row, d) =>
      row.forEach((cell, b) => {
        max = Math.max(max, cell.count);
        if (cell.count > 0) {
          const topType = [...cell.types.entries()].sort((a, z) => z[1] - a[1])[0][0];
          flat.push({ d, b, count: cell.count, topType });
        }
      })
    );
    const callouts = flat.sort((a, z) => z.count - a.count).slice(0, 3);
    return { grid, max, callouts };
  }, [cases]);

  const typeName = (id: number) => String(subheads.get(id)?.CrimeHeadName || "Crime");

  return (
    <div className="card p-5">
      <div className="mb-1 flex items-center gap-2 text-[13px] font-semibold text-[var(--ink-2)]">
        <Activity size={14} className="text-[var(--s1)]" /> Crime Pulse — when crime happens
      </div>
      <p className="mb-4 text-[11px] text-[var(--ink-muted)]">
        Incident density by day of week × time of day. Darker = more incidents. Patrol deployment should follow the pulse.
      </p>

      <div className="grid gap-4 lg:grid-cols-[1fr_260px]">
        {/* heatmap grid */}
        <div className="overflow-x-auto">
          <div className="min-w-[520px]">
            <div className="grid" style={{ gridTemplateColumns: `44px repeat(12, 1fr)` }}>
              <div />
              {BINS.map((b) => (
                <div key={b} className="pb-1 text-center text-[9px] text-[var(--ink-muted)]">
                  {b * 2}
                </div>
              ))}
              {DAYS.map((day, d) => (
                <>
                  <div key={day} className="flex items-center pr-2 text-[10px] font-medium text-[var(--ink-muted)]">
                    {day}
                  </div>
                  {BINS.map((b) => {
                    const cell = grid[d][b];
                    const alpha = cell.count === 0 ? 0.04 : 0.12 + 0.85 * (cell.count / max);
                    const isHover = hover?.d === d && hover?.b === b;
                    return (
                      <div
                        key={`${d}-${b}`}
                        onMouseEnter={() => setHover({ d, b })}
                        onMouseLeave={() => setHover(null)}
                        className="relative m-[1.5px] aspect-auto h-7 cursor-default rounded-[3px] transition-transform duration-100"
                        style={{
                          background: `rgba(${T.s1 === "#3987e5" ? "57,135,229" : "42,120,214"}, ${alpha})`,
                          outline: isHover ? `1.5px solid ${T.s1}` : "none",
                          transform: isHover ? "scale(1.12)" : undefined,
                          zIndex: isHover ? 2 : 1,
                        }}
                      >
                        {isHover && (
                          <div className="pointer-events-none absolute bottom-full left-1/2 z-50 mb-1 -translate-x-1/2 whitespace-nowrap rounded-md border border-[var(--baseline)] bg-[var(--surface-2)] px-2.5 py-1.5 text-[10px] shadow-xl">
                            <span className="font-semibold text-[var(--ink)]">{day} {binLabel(b)}</span>
                            <span className="text-[var(--ink-muted)]"> · {cell.count} incident{cell.count === 1 ? "" : "s"}</span>
                            {cell.count > 0 && (
                              <span className="block text-[var(--ink-muted)]">
                                mostly {typeName([...cell.types.entries()].sort((a, z) => z[1] - a[1])[0][0])}
                              </span>
                            )}
                          </div>
                        )}
                      </div>
                    );
                  })}
                </>
              ))}
            </div>
            <div className="mt-2 flex items-center justify-end gap-1.5 text-[9px] text-[var(--ink-muted)]">
              less
              {[0.08, 0.3, 0.55, 0.8, 1].map((a) => (
                <span key={a} className="h-2.5 w-4 rounded-[2px]" style={{ background: `rgba(${T.s1 === "#3987e5" ? "57,135,229" : "42,120,214"}, ${a})` }} />
              ))}
              more
            </div>
          </div>
        </div>

        {/* risk callouts */}
        <div className="space-y-2">
          <div className="flex items-center gap-1.5 text-[11px] font-bold uppercase tracking-wider text-[var(--ink-2)]">
            <TrendingUp size={12} className="text-[var(--s3)]" /> Peak risk windows
          </div>
          {callouts.map((c, i) => (
            <div key={i} className="rounded-lg border border-[var(--grid)] bg-[var(--surface-2)] p-3">
              <div className="text-[12px] font-semibold">
                {DAYS[c.d]} {binLabel(c.b)}
              </div>
              <div className="text-[11px] text-[var(--ink-muted)]">
                {typeName(c.topType)} risk <span style={{ color: T.bad }}>↑</span> · {c.count} incidents in window
              </div>
            </div>
          ))}
          <p className="pt-1 text-[10px] leading-relaxed text-[var(--ink-muted)]">
            Recommendation: weight patrol rosters toward these windows in affected station limits.
          </p>
        </div>
      </div>
    </div>
  );
}
