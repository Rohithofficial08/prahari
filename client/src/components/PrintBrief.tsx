"use client";

import { Dict } from "@/lib/api";

/** Formal print-only Investigation Brief. Rendered hidden on screen; becomes
 *  the whole document via @media print (see print: classes + globals). */
export default function PrintBrief({ detail, copilot }: { detail: Dict; copilot: Dict | null }) {
  const c = detail.case;
  const now = new Date().toLocaleString("en-IN");
  const S: React.CSSProperties = { color: "#000" };

  return (
    <div className="hidden print:block" style={{ ...S, fontSize: 12, lineHeight: 1.5 }}>
      {/* letterhead */}
      <div style={{ borderBottom: "2px solid #000", paddingBottom: 10, marginBottom: 14 }}>
        <div style={{ display: "flex", justifyContent: "space-between", alignItems: "flex-end" }}>
          <div>
            <div style={{ fontSize: 20, fontWeight: 800, letterSpacing: 1 }}>PRAHARI</div>
            <div style={{ fontSize: 11 }}>Predictive Risk & Anticipation Hub for AI-Driven Investigation</div>
            <div style={{ fontSize: 11, fontWeight: 600 }}>Karnataka State Police — Investigation Brief</div>
          </div>
          <div style={{ textAlign: "right", fontSize: 10 }}>
            Generated: {now}
            {copilot?.audit?.id && <div>Audit Ref: CAL-{String(copilot.audit.id)}</div>}
            <div>CONFIDENTIAL — For official use only</div>
          </div>
        </div>
      </div>

      {/* case facts */}
      <table style={{ width: "100%", borderCollapse: "collapse", marginBottom: 12, fontSize: 11 }}>
        <tbody>
          {[
            ["Crime No", String(c.CrimeNo)],
            ["Case No", String(c.CaseNo)],
            ["Registered", String(c.CrimeRegisteredDate)],
            ["Incident", `${String(c.IncidentFromDate)} — ${String(c.IncidentToDate)}`],
            ["Location", `${String(c.latitude)}, ${String(c.longitude)}`],
            ["Sections invoked", detail.sections.map((s: Dict) => `${s.ActID} §${s.SectionID}`).join(", ")],
          ].map(([k, v]) => (
            <tr key={k}>
              <td style={{ border: "1px solid #999", padding: "4px 8px", fontWeight: 700, width: 140 }}>{k}</td>
              <td style={{ border: "1px solid #999", padding: "4px 8px" }}>{v}</td>
            </tr>
          ))}
        </tbody>
      </table>

      <div style={{ fontWeight: 700, marginBottom: 2 }}>1. Brief Facts</div>
      <p style={{ marginBottom: 10 }}>{String(c.BriefFacts)}</p>

      <div style={{ fontWeight: 700, marginBottom: 2 }}>2. Persons</div>
      <p style={{ marginBottom: 2 }}>
        <b>Accused:</b>{" "}
        {detail.accused.length
          ? detail.accused.map((a: Dict) => `${a.AccusedName} (${a.PersonID}, ${a.AgeYear} yrs)`).join("; ")
          : "Unknown / not yet identified"}
      </p>
      <p style={{ marginBottom: 10 }}>
        <b>Victim(s):</b> {detail.victims.map((v: Dict) => `${v.VictimName} (${v.AgeYear} yrs)`).join("; ")}
      </p>

      <div style={{ fontWeight: 700, marginBottom: 2 }}>3. Investigation Status</div>
      <table style={{ width: "100%", borderCollapse: "collapse", marginBottom: 10, fontSize: 11 }}>
        <thead>
          <tr>
            <th style={{ border: "1px solid #999", padding: "3px 8px", textAlign: "left" }}>Step</th>
            <th style={{ border: "1px solid #999", padding: "3px 8px", textAlign: "left", width: 90 }}>Status</th>
            <th style={{ border: "1px solid #999", padding: "3px 8px", textAlign: "left", width: 100 }}>Completed</th>
          </tr>
        </thead>
        <tbody>
          {detail.checklist.map((s: Dict) => {
            const done = String(s.IsCompleted) === "true";
            return (
              <tr key={String(s.ChecklistID)}>
                <td style={{ border: "1px solid #999", padding: "3px 8px" }}>{String(s.StepName)}</td>
                <td style={{ border: "1px solid #999", padding: "3px 8px", fontWeight: done ? 400 : 700 }}>
                  {done ? "Completed" : "PENDING"}
                </td>
                <td style={{ border: "1px solid #999", padding: "3px 8px" }}>{done ? String(s.CompletedDate || "—") : "—"}</td>
              </tr>
            );
          })}
        </tbody>
      </table>

      {copilot && (
        <>
          <div style={{ fontWeight: 700, marginBottom: 2 }}>
            4. AI Co-pilot Analysis{" "}
            {copilot.investigationScore !== null && (
              <span style={{ fontWeight: 400 }}>— Investigation completeness: {String(copilot.investigationScore)}%</span>
            )}
          </div>

          {copilot.repeatOffenderSignals?.length > 0 && (
            <p style={{ marginBottom: 6 }}>
              <b>Repeat offender signals:</b>{" "}
              {copilot.repeatOffenderSignals.map((r: Dict) => `${r.name} (${r.priorCases} prior cases)`).join("; ")}
            </p>
          )}

          {copilot.ai?.recommendations && (
            <ol style={{ marginBottom: 8, paddingLeft: 18 }}>
              {copilot.ai.recommendations.map((r: Dict, i: number) => (
                <li key={i} style={{ marginBottom: 5 }}>
                  <b>[{String(r.priority)}]</b> {String(r.action)}
                  <ul style={{ paddingLeft: 14, fontSize: 10.5 }}>
                    {(r.because || []).map((b: string, j: number) => (
                      <li key={j}>Evidence: {b}</li>
                    ))}
                  </ul>
                </li>
              ))}
            </ol>
          )}

          {copilot.similarCases?.length > 0 && (
            <>
              <div style={{ fontWeight: 700, marginBottom: 2 }}>5. Linked Similar Cases</div>
              <table style={{ width: "100%", borderCollapse: "collapse", marginBottom: 10, fontSize: 10.5 }}>
                <thead>
                  <tr>
                    <th style={{ border: "1px solid #999", padding: "3px 8px", textAlign: "left", width: 160 }}>Crime No</th>
                    <th style={{ border: "1px solid #999", padding: "3px 8px", textAlign: "left", width: 60 }}>Match</th>
                    <th style={{ border: "1px solid #999", padding: "3px 8px", textAlign: "left" }}>Why linked</th>
                  </tr>
                </thead>
                <tbody>
                  {copilot.similarCases.map((s: Dict) => (
                    <tr key={String(s.caseId)}>
                      <td style={{ border: "1px solid #999", padding: "3px 8px" }}>{String(s.crimeNo)}</td>
                      <td style={{ border: "1px solid #999", padding: "3px 8px" }}>{Math.round(Number(s.score) * 100)}%</td>
                      <td style={{ border: "1px solid #999", padding: "3px 8px" }}>{(s.reasons || []).join("; ")}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </>
          )}
        </>
      )}

      <div style={{ borderTop: "1px solid #000", marginTop: 14, paddingTop: 8, fontSize: 9.5 }}>
        <p>
          <b>Accountability:</b> This analysis was generated by PRAHARI and logged to the immutable audit trail
          {copilot?.audit?.id ? ` (ref CAL-${String(copilot.audit.id)})` : ""}. AI recommendations are advisory; investigative
          decisions rest with the Investigating Officer.
        </p>
        <p>
          <b>Bias safeguard:</b> Protected attributes (caste, religion) are excluded from all AI reasoning and risk scoring by design.
        </p>
      </div>
    </div>
  );
}
