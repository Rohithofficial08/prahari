/**
 * PRAHARI backend — Catalyst Advanced I/O function (Express).
 * Routes:
 *   GET  /cases?station=&subhead=&status=&q=&limit=   — case list
 *   GET  /cases/:id                                   — full case detail
 *   POST /copilot        {caseId}                     — AI Investigation Co-pilot ⭐
 *   POST /chat           {query, history[]}           — conversational crime search
 *   GET  /graph?minCases=2                            — criminal network graph
 *   GET  /heatmap                                     — GIS heatmap points
 *   POST /admin/seed                                  — bulk-load seed data (one-time)
 *   GET  /health
 */
const express = require("express");
const catalyst = require("zcatalyst-sdk-node");
const { glmChat, glmJSON, withTimeout } = require("./lib/glm");
const { similarCases } = require("./lib/similarity");

const app = express();
app.use(express.json({ limit: "10mb" }));
app.use((req, res, next) => {
  res.set("Access-Control-Allow-Origin", "*");
  res.set("Access-Control-Allow-Methods", "GET,POST,PUT,DELETE,OPTIONS");
  res.set("Access-Control-Allow-Headers", "Content-Type");
  if (req.method === "OPTIONS") return res.sendStatus(204);
  next();
});

// ---------- helpers ----------
function capp(req) {
  return catalyst.initialize(req);
}
/** Writes need admin scope: signed-in app users lack table privileges. */
function cappAdmin(req) {
  return catalyst.initialize(req, { scope: "admin" });
}
/** Flatten ZCQL rows: [{Table:{col:v}}] -> [{col:v}] (merges joined tables) */
async function zcql(req, query) {
  const rows = await capp(req).zcql().executeZCQLQuery(query);
  return rows.map((r) => Object.assign({}, ...Object.values(r)));
}
const esc = (s) => String(s).replace(/'/g, "''");

/** ZCQL caps LIMIT at 300 — page with OFFSET until `want` rows or exhaustion. */
async function zcqlPaged(req, baseQuery, want) {
  const out = [];
  let offset = 0;
  while (out.length < want) {
    const page = Math.min(300, want - out.length);
    let rows;
    try {
      rows = await zcql(req, `${baseQuery} LIMIT ${page} OFFSET ${offset}`);
    } catch (e) {
      if (offset === 0) rows = await zcql(req, `${baseQuery} LIMIT ${page}`); // OFFSET unsupported fallback
      else break;
    }
    out.push(...rows);
    if (rows.length < page) break;
    offset += rows.length;
  }
  return out;
}

async function accusedNameMap(req, caseIds) {
  if (!caseIds.length) return new Map();
  const rows = await zcql(
    req,
    `SELECT CaseMasterID, AccusedName FROM Accused WHERE CaseMasterID IN (${caseIds.join(",")})`
  );
  const m = new Map();
  for (const r of rows) {
    const id = Number(r.CaseMasterID);
    if (!m.has(id)) m.set(id, []);
    m.get(id).push(r.AccusedName);
  }
  return m;
}

const num = (r, k) => (r && r[k] != null ? Number(r[k]) : null);

async function currentUser(req) {
  try {
    const u = await capp(req).userManagement().getCurrentUser();
    return { email: u.email_id, name: [u.first_name, u.last_name].filter(Boolean).join(" ") };
  } catch {
    return null;
  }
}

// ---------- routes ----------
app.get("/health", (_req, res) => res.json({ ok: true, service: "prahari_api" }));

app.get("/whoami", async (req, res) => {
  res.json({ user: await currentUser(req) });
});

app.get("/meta", async (req, res) => {
  try {
    const [units, subheads, statuses, heads] = await Promise.all([
      zcql(req, "SELECT UnitID, UnitName, DistrictID FROM Unit"),
      zcql(req, "SELECT CrimeSubHeadID, CrimeHeadID, CrimeHeadName FROM CrimeSubHead"),
      zcql(req, "SELECT CaseStatusID, CaseStatusName FROM CaseStatusMaster"),
      zcql(req, "SELECT CrimeHeadID, CrimeGroupName FROM CrimeHead"),
    ]);
    res.json({ units, subheads, statuses, heads });
  } catch (e) {
    res.status(500).json({ error: e.message });
  }
});

// ---------- Aggregate stats (scales regardless of row count — no full table fetch) ----------
app.get("/stats", async (req, res) => {
  try {
    const { station, subhead, status } = req.query;
    const where = [];
    if (station) where.push(`PoliceStationID = ${Number(station)}`);
    if (subhead) where.push(`CrimeMinorHeadID = ${Number(subhead)}`);
    if (status) where.push(`CaseStatusID = ${Number(status)}`);
    const wsql = where.length ? "WHERE " + where.join(" AND ") : "";

    const [totalR, byMonthR, byTypeR, byStatusR] = await Promise.all([
      zcql(req, `SELECT COUNT(CaseMasterID) FROM CaseMaster ${wsql}`),
      zcqlPaged(req, `SELECT CrimeRegisteredDate, CaseMasterID FROM CaseMaster ${wsql}`, 5000),
      zcqlPaged(req, `SELECT CrimeMinorHeadID, CaseMasterID FROM CaseMaster ${wsql}`, 5000),
      zcqlPaged(req, `SELECT CaseStatusID, CaseMasterID FROM CaseMaster ${wsql}`, 5000),
    ]);
    // ZCQL ignores column aliases on aggregates — read the raw "COUNT(...)" key
    const total = Number(Object.values(totalR[0] || {})[0] || 0);

    const monthMap = new Map();
    for (const r of byMonthR) {
      const k = String(r.CrimeRegisteredDate || "").slice(0, 7);
      if (k) monthMap.set(k, (monthMap.get(k) || 0) + 1);
    }
    const byMonth = [...monthMap.entries()].sort().map(([month, count]) => ({ month, count }));

    const typeMap = new Map();
    for (const r of byTypeR) {
      const k = Number(r.CrimeMinorHeadID);
      typeMap.set(k, (typeMap.get(k) || 0) + 1);
    }
    const byType = [...typeMap.entries()].map(([subheadId, count]) => ({ subheadId, count }));

    const statusMap = new Map();
    for (const r of byStatusR) {
      const k = Number(r.CaseStatusID);
      statusMap.set(k, (statusMap.get(k) || 0) + 1);
    }
    const byStatus = [...statusMap.entries()].map(([statusId, count]) => ({ statusId, count }));

    res.json({ total, sampledForBreakdown: byMonthR.length, byMonth, byType, byStatus });
  } catch (e) {
    res.status(500).json({ error: e.message });
  }
});

app.get("/cases", async (req, res) => {
  try {
    const { station, subhead, status, q: search, limit = 200 } = req.query;
    const where = [];
    if (station) where.push(`PoliceStationID = ${Number(station)}`);
    if (subhead) where.push(`CrimeMinorHeadID = ${Number(subhead)}`);
    if (status) where.push(`CaseStatusID = ${Number(status)}`);
    const wantN = Math.min(Number(limit), 500);
    const sql = `SELECT * FROM CaseMaster ${where.length ? "WHERE " + where.join(" AND ") : ""} ORDER BY CrimeRegisteredDate DESC`;

    if (!search) {
      return res.json({ cases: await zcqlPaged(req, sql, wantN) });
    }
    // ZCQL has no LIKE/CONTAINS — pull a bounded superset and substring-match in JS
    const s = String(search).toLowerCase();
    const superset = await zcqlPaged(req, sql, 3000);
    const matches = superset.filter(
      (c) => String(c.BriefFacts).toLowerCase().includes(s) || String(c.CrimeNo).includes(search)
    );
    res.json({ cases: matches.slice(0, wantN) });
  } catch (e) {
    res.status(500).json({ error: e.message });
  }
});

app.get("/cases/:id", async (req, res) => {
  try {
    const id = Number(req.params.id);
    const [caseRows, accused, victimsR, compl, sectionsR, arrests, checklist] = await Promise.all([
      zcql(req, `SELECT * FROM CaseMaster WHERE CaseMasterID = ${id}`),
      zcql(req, `SELECT * FROM Accused WHERE CaseMasterID = ${id}`),
      zcql(req, `SELECT * FROM Victim WHERE CaseMasterID = ${id}`),
      zcql(req, `SELECT * FROM ComplainantDetails WHERE CaseMasterID = ${id}`),
      zcql(req, `SELECT * FROM ActSectionAssociation WHERE CaseMasterID = ${id}`),
      zcql(req, `SELECT * FROM ArrestSurrender WHERE CaseMasterID = ${id}`),
      zcql(req, `SELECT * FROM InvestigationChecklist WHERE CaseMasterID = ${id}`),
    ]);
    if (!caseRows.length) return res.status(404).json({ error: "case not found" });
    res.json({ case: caseRows[0], accused, victims: victimsR, complainants: compl, sections: sectionsR, arrests, checklist });
  } catch (e) {
    res.status(500).json({ error: e.message });
  }
});

// ---------- record editing (CRUD for case-linked records) ----------
const EDIT_TABLES = {
  checklist: { table: "InvestigationChecklist", cols: ["CaseMasterID", "ChecklistID", "StepName", "IsCompleted", "CompletedDate"] },
  accused: { table: "Accused", cols: ["CaseMasterID", "AccusedMasterID", "AccusedName", "AgeYear", "GenderID", "PersonID"] },
  victims: { table: "Victim", cols: ["CaseMasterID", "VictimMasterID", "VictimName", "AgeYear", "GenderID", "VictimPolice"] },
};
const pickCols = (obj, cols) => {
  const o = {};
  for (const c of cols) if (obj[c] !== undefined && obj[c] !== "") o[c] = obj[c];
  return o;
};

app.put("/cases/:id/brief", async (req, res) => {
  try {
    const id = Number(req.params.id);
    const rows = await zcql(req, `SELECT ROWID FROM CaseMaster WHERE CaseMasterID = ${id}`);
    if (!rows.length) return res.status(404).json({ error: "case not found" });
    await cappAdmin(req).datastore().table("CaseMaster").updateRow({ ROWID: rows[0].ROWID, BriefFacts: String(req.body.BriefFacts || "") });
    res.json({ ok: true });
  } catch (e) {
    res.status(500).json({ error: e.message });
  }
});

app.post("/edit/:kind", async (req, res) => {
  try {
    const k = EDIT_TABLES[req.params.kind];
    if (!k) return res.status(400).json({ error: "unknown record type" });
    const row = await cappAdmin(req).datastore().table(k.table).insertRow(pickCols(req.body, k.cols));
    res.json({ ok: true, row });
  } catch (e) {
    res.status(500).json({ error: e.message });
  }
});

app.put("/edit/:kind/:rowid", async (req, res) => {
  try {
    const k = EDIT_TABLES[req.params.kind];
    if (!k) return res.status(400).json({ error: "unknown record type" });
    await cappAdmin(req).datastore().table(k.table).updateRow({ ROWID: req.params.rowid, ...pickCols(req.body, k.cols) });
    res.json({ ok: true });
  } catch (e) {
    res.status(500).json({ error: e.message });
  }
});

app.delete("/edit/:kind/:rowid", async (req, res) => {
  try {
    const k = EDIT_TABLES[req.params.kind];
    if (!k) return res.status(400).json({ error: "unknown record type" });
    await cappAdmin(req).datastore().table(k.table).deleteRow(req.params.rowid);
    res.json({ ok: true });
  } catch (e) {
    res.status(500).json({ error: e.message });
  }
});

// ---------- ⭐ AI Investigation Co-pilot ----------
app.post("/copilot", async (req, res) => {
  const t0 = Date.now();
  const timing = {};
  const mark = (label) => { timing[label] = Date.now() - t0; };
  try {
    const caseId = Number(req.body.caseId);
    const lang = req.body.lang === "kn" ? "kn" : "en";
    const [caseRows, checklist] = await Promise.all([
      zcql(req, `SELECT * FROM CaseMaster WHERE CaseMasterID = ${caseId}`),
      zcql(req, `SELECT * FROM InvestigationChecklist WHERE CaseMasterID = ${caseId}`),
    ]);
    if (!caseRows.length) return res.status(404).json({ error: "case not found" });
    mark("caseAndChecklist");
    const target = caseRows[0];
    ["latitude", "longitude", "CrimeMinorHeadID", "CrimeMajorHeadID", "PoliceStationID", "CaseMasterID"].forEach(
      (k) => (target[k] = num(target, k))
    );

    // 1) Investigation gaps + score (rule-based, always works)
    const done = checklist.filter((c) => String(c.IsCompleted) === "true" || Number(c.IsCompleted) === 1);
    const missing = checklist.filter((c) => !done.includes(c)).map((c) => c.StepName);
    const invScore = checklist.length ? Math.round((done.length / checklist.length) * 100) : null;

    // 2) Candidate pool for similarity (same major head, single bounded query — dataset may be 10k+)
    const candidates = (
      await zcql(
        req,
        `SELECT * FROM CaseMaster WHERE CrimeMajorHeadID = ${target.CrimeMajorHeadID} AND CaseMasterID != ${caseId} LIMIT 300`
      )
    ).map((c) => ({
      ...c,
      CaseMasterID: num(c, "CaseMasterID"),
      CrimeMinorHeadID: num(c, "CrimeMinorHeadID"),
      CrimeMajorHeadID: num(c, "CrimeMajorHeadID"),
      PoliceStationID: num(c, "PoliceStationID"),
      latitude: num(c, "latitude"),
      longitude: num(c, "longitude"),
    }));
    mark("candidatesFetched");
    const accMap = await accusedNameMap(req, [caseId, ...candidates.map((c) => c.CaseMasterID)]);
    mark("accMapFetched");
    const similar = similarCases(target, candidates, accMap, 5);
    mark("similarityScored");

    // 3) Repeat-offender signals on this case's accused — bulk queries, not one per name
    const myAccused = accMap.get(caseId) || [];
    const repeatSignals = [];
    if (myAccused.length) {
      const nameList = myAccused.map((n) => `'${esc(n)}'`).join(",");
      const hits = await zcql(req, `SELECT AccusedName, CaseMasterID FROM Accused WHERE AccusedName IN (${nameList}) AND CaseMasterID != ${caseId}`);
      const byName = new Map();
      for (const h of hits) {
        if (!byName.has(h.AccusedName)) byName.set(h.AccusedName, []);
        byName.get(h.AccusedName).push(Number(h.CaseMasterID));
      }
      const allIds = [...new Set(hits.map((h) => Number(h.CaseMasterID)))].slice(0, 100);
      const crimeRows = allIds.length ? await zcql(req, `SELECT CaseMasterID, CrimeNo FROM CaseMaster WHERE CaseMasterID IN (${allIds.join(",")})`) : [];
      const crimeNoById = new Map(crimeRows.map((r) => [Number(r.CaseMasterID), r.CrimeNo]));
      for (const name of myAccused) {
        const ids = byName.get(name) || [];
        if (ids.length) repeatSignals.push({ name, priorCases: ids.length, crimeNos: ids.slice(0, 6).map((id) => crimeNoById.get(id)).filter(Boolean) });
      }
    }
    mark("repeatSignalsDone");

    // 4) GLM reasoning layer (graceful degradation if AI call fails)
    let ai = null, aiError = null;
    const evidencePayload = JSON.stringify({
      case: { crimeNo: target.CrimeNo, briefFacts: target.BriefFacts, incidentTime: target.IncidentFromDate, status: target.CaseStatusID },
      missingInvestigationSteps: missing,
      similarCases: similar.map((s) => ({ crimeNo: s.crimeNo, reasons: s.reasons, briefFacts: s.briefFacts })),
      repeatOffenderSignals: repeatSignals,
    });
    // Always reason in English first (fast, proven ~10-15s) — Kannada reasoning
    // from scratch is unreliably slow on this model and risks the platform's
    // execution ceiling. Kannada output is a short second translation pass.
    // Output length varies run-to-run and occasionally truncates past the
    // token budget; one shorter retry recovers most of those cases.
    for (const [maxRecs, maxBullets, maxTokens] of [[4, 2, 2200], [3, 1, 1400]]) {
      try {
        ai = await glmJSON(
          `You are PRAHARI, an investigation co-pilot for Karnataka State Police. You reason ONLY over the evidence provided. Never invent facts. Every recommendation must cite which evidence supports it. Be concise: max ${maxRecs} recommendations, max ${maxBullets} evidence bullet(s) each under 18 words, max 3 risk indicators under 15 words each. Output JSON:
{"caseSummary": string, "recommendations": [{"action": string, "priority": "HIGH"|"MEDIUM"|"LOW", "because": [string]}], "riskIndicators": [string]}`,
          evidencePayload,
          { maxTokens }
        );
        aiError = null;
        break;
      } catch (e) {
        aiError = e.message;
      }
    }
    mark("glmDone");

    if (ai && lang === "kn") {
      // Translate only the short headline strings — the verbose evidence
      // bullets stay in English. Full-JSON Kannada translation reliably
      // exceeds the platform's execution ceiling; this slim payload doesn't.
      const slim = {
        caseSummary: ai.caseSummary,
        actions: (ai.recommendations || []).slice(0, 4).map((r) => r.action),
        riskIndicators: (ai.riskIndicators || []).slice(0, 3),
      };
      let translateErr = null;
      const translated = await withTimeout(
        glmJSON(
          "Translate every string value into natural, fluent Kannada (ಕನ್ನಡ) script, not transliteration. Keep the exact same JSON shape (same keys, same array lengths). Output ONLY the translated JSON.",
          JSON.stringify(slim),
          { maxTokens: 700, temperature: 0 }
        ).catch((e) => { translateErr = `threw: ${e.message}`; return null; }),
        18000,
        "TIMED_OUT"
      );
      if (translated === "TIMED_OUT") {
        translateErr = translateErr || "internal 18s race timeout";
      }
      if (translated && translated !== "TIMED_OUT" && translated.actions) {
        ai = {
          ...ai,
          caseSummary: translated.caseSummary || ai.caseSummary,
          recommendations: ai.recommendations.map((r, i) => ({ ...r, action: translated.actions?.[i] || r.action })),
          riskIndicators: translated.riskIndicators?.length ? translated.riskIndicators : ai.riskIndicators,
        };
      } else {
        aiError = `Kannada translation unavailable (${translateErr || "empty result"}); showing English.`;
      }
    }
    mark("translateDone");

    // Audit trail: every AI recommendation is logged for accountability
    let audit = null;
    try {
      const who = await currentUser(req);
      const row = await cappAdmin(req).datastore().table("CopilotAuditLog").insertRow({
        LogID: Math.floor(Date.now() / 1000),
        CaseMasterID: caseId,
        UserID: who?.email || "officer.demo@ksp.gov.in",
        RecommendationType: ai ? "ai_copilot_analysis" : "rule_based_analysis",
        RecommendationText: ai ? JSON.stringify(ai).slice(0, 30000) : "rule-based gaps/similarity only",
        EvidenceJSON: JSON.stringify({
          investigationScore: invScore,
          missingSteps: missing,
          similarCases: similar.map((s) => ({ crimeNo: s.crimeNo, score: s.score })),
          repeatOffenderSignals: repeatSignals,
        }).slice(0, 30000),
        CreatedAt: new Date().toISOString().slice(0, 19).replace("T", " "),
      });
      audit = { id: String(row.ROWID), at: row.CREATEDTIME };
    } catch (e) {
      audit = { error: e.message };
    }
    mark("auditDone");

    res.json({
      caseId,
      investigationScore: invScore,
      missingSteps: missing,
      similarCases: similar,
      repeatOffenderSignals: repeatSignals,
      timing,
      ai,
      aiError,
      audit,
    });
  } catch (e) {
    res.status(500).json({ error: e.message, timing });
  }
});

// ---------- Conversational crime search ----------
app.post("/chat", async (req, res) => {
  try {
    const { query, history = [] } = req.body;
    const lang = req.body.lang === "kn" ? "kn" : "en";
    const [stations, subheads] = await Promise.all([
      zcql(req, "SELECT UnitID, UnitName FROM Unit"),
      zcql(req, "SELECT CrimeSubHeadID, CrimeHeadName FROM CrimeSubHead"),
    ]);

    const filter = await glmJSON(
      `Convert the user's crime-search question into a JSON filter. Use conversation history for context (follow-up questions refine previous filters).
Stations: ${JSON.stringify(stations)}
Crime types: ${JSON.stringify(subheads)}
Output: {"stationIds": int[]|null, "subheadIds": int[]|null, "dateFrom": "YYYY-MM-DD"|null, "dateTo": "YYYY-MM-DD"|null, "repeatOffendersOnly": bool, "sectionCode": string|null, "answerStyle": string}
Today is ${new Date().toISOString().slice(0, 10)}.`,
      JSON.stringify({ history, question: query })
    );

    const where = [];
    if (filter.stationIds?.length) where.push(`PoliceStationID IN (${filter.stationIds.map(Number).join(",")})`);
    if (filter.subheadIds?.length) where.push(`CrimeMinorHeadID IN (${filter.subheadIds.map(Number).join(",")})`);
    if (filter.dateFrom) where.push(`CrimeRegisteredDate >= '${esc(filter.dateFrom)}'`);
    if (filter.dateTo) where.push(`CrimeRegisteredDate <= '${esc(filter.dateTo)}'`);
    let cases = await zcql(
      req,
      `SELECT * FROM CaseMaster ${where.length ? "WHERE " + where.join(" AND ") : ""} ORDER BY CrimeRegisteredDate DESC LIMIT 200`
    );

    if (filter.sectionCode) {
      const withSec = new Set(
        (await zcql(req, `SELECT CaseMasterID FROM ActSectionAssociation WHERE SectionID = '${esc(filter.sectionCode)}'`)).map((r) => String(r.CaseMasterID))
      );
      cases = cases.filter((c) => withSec.has(String(c.CaseMasterID)));
    }
    if (filter.repeatOffendersOnly) {
      const accMap = await accusedNameMap(req, cases.map((c) => Number(c.CaseMasterID)));
      const counts = {};
      const all = await zcql(req, "SELECT AccusedName FROM Accused");
      for (const a of all) counts[a.AccusedName] = (counts[a.AccusedName] || 0) + 1;
      cases = cases.filter((c) => (accMap.get(Number(c.CaseMasterID)) || []).some((n) => counts[n] >= 2));
    }

    let answer;
    try {
      answer = await glmChat([
        { role: "system", content: `You are PRAHARI. Answer the officer's question in 2-4 crisp sentences using ONLY the case data provided. Mention counts and notable patterns.${lang === "kn" ? " Respond entirely in natural, fluent Kannada (ಕನ್ನಡ)." : ""}` },
        { role: "user", content: JSON.stringify({ question: query, matchedCases: cases.slice(0, 30).map((c) => ({ crimeNo: c.CrimeNo, date: c.CrimeRegisteredDate, facts: c.BriefFacts })) }) },
      ]);
    } catch {
      answer = `Found ${cases.length} matching cases.`;
    }
    res.json({ answer, filter, count: cases.length, cases: cases.slice(0, 50) });
  } catch (e) {
    res.status(500).json({ error: e.message });
  }
});

// ---------- Audit trail ----------
app.get("/audit", async (req, res) => {
  try {
    const caseId = Number(req.query.caseId);
    const where = caseId ? `WHERE CaseMasterID = ${caseId}` : "";
    const rows = await zcql(
      req,
      `SELECT LogID, CaseMasterID, UserID, RecommendationType, CreatedAt FROM CopilotAuditLog ${where} ORDER BY LogID DESC LIMIT 25`
    );
    res.json({ logs: rows });
  } catch (e) {
    res.status(500).json({ error: e.message });
  }
});

// ---------- Offender Risk Registry (aggregate view across all offenders) ----------
app.get("/offenders", async (req, res) => {
  try {
    const profiles = await zcqlPaged(req, "SELECT * FROM OffenderProfile ORDER BY RiskScore DESC", 2000);
    const list = profiles.map((p) => {
      let riskReasons = [];
      try { riskReasons = JSON.parse(p.RiskReasonsJSON || "[]"); } catch {}
      return { ...p, RiskScore: Number(p.RiskScore), riskReasons };
    });
    const total = list.length;
    const highRisk = list.filter((p) => p.RiskScore >= 75).length;
    const avgRisk = total ? Math.round(list.reduce((s, p) => s + p.RiskScore, 0) / total) : 0;
    const distribution = Array.from({ length: 10 }, (_, i) => {
      const lo = i * 10, hi = lo + 10;
      return { bucket: `${lo}-${hi}`, count: list.filter((p) => p.RiskScore >= lo && p.RiskScore < (hi === 100 ? 101 : hi)).length };
    });
    res.json({ total, highRisk, avgRisk, distribution, offenders: list.slice(0, 200) });
  } catch (e) {
    res.status(500).json({ error: e.message });
  }
});

// ---------- Offender profile ----------
app.get("/offender", async (req, res) => {
  try {
    const name = String(req.query.name || "");
    if (!name) return res.status(400).json({ error: "name required" });

    const [profileRows, caseIdRows, associateRows] = await Promise.all([
      zcql(req, `SELECT * FROM OffenderProfile WHERE Name = '${esc(name)}' OR Alias = '${esc(name)}'`),
      zcql(req, `SELECT CaseMasterID FROM Accused WHERE AccusedName LIKE '${esc(name)}%'`),
      zcql(req, `SELECT DISTINCT AccusedName FROM Accused WHERE CaseMasterID IN (SELECT CaseMasterID FROM Accused WHERE AccusedName LIKE '${esc(name)}%')`).catch(() => []),
    ]);

    const caseIds = [...new Set(caseIdRows.map((r) => Number(r.CaseMasterID)))];
    const cases = caseIds.length
      ? await zcqlPaged(req, `SELECT * FROM CaseMaster WHERE CaseMasterID IN (${caseIds.join(",")})`, 200)
      : [];

    // associates: co-accused across the same cases (proper graph-style lookup)
    const coAccusedRows = caseIds.length
      ? await zcql(req, `SELECT DISTINCT AccusedName FROM Accused WHERE CaseMasterID IN (${caseIds.join(",")})`)
      : [];
    const associates = [...new Set(coAccusedRows.map((r) => r.AccusedName))].filter(
      (n) => n !== name && !n.startsWith(name.split(" ")[0] + " " + name.split(" ")[1])
    );

    const profile = profileRows[0] || null;
    let riskReasons = [];
    try { riskReasons = JSON.parse(profile?.RiskReasonsJSON || "[]"); } catch {}

    res.json({
      name,
      profile: profile
        ? { ...profile, riskReasons }
        : { Name: name, RiskScore: null, riskReasons: [`${cases.length} linked case(s) in the FIR database`] },
      cases: cases.sort((a, b) => new Date(b.CrimeRegisteredDate).getTime() - new Date(a.CrimeRegisteredDate).getTime()),
      associates,
    });
  } catch (e) {
    res.status(500).json({ error: e.message });
  }
});

// ---------- Criminal network graph ----------
app.get("/graph", async (req, res) => {
  try {
    const minCases = Number(req.query.minCases || 2);
    const accused = await zcql(req, "SELECT AccusedName, CaseMasterID FROM Accused");
    const byName = new Map();
    for (const a of accused) {
      if (!byName.has(a.AccusedName)) byName.set(a.AccusedName, new Set());
      byName.get(a.AccusedName).add(String(a.CaseMasterID));
    }
    const repeat = [...byName.entries()].filter(([, s]) => s.size >= minCases);
    const caseIds = [...new Set(repeat.flatMap(([, s]) => [...s]))];
    const caseRows = caseIds.length
      ? await zcql(req, `SELECT CaseMasterID, CrimeNo, CrimeMinorHeadID, PoliceStationID FROM CaseMaster WHERE CaseMasterID IN (${caseIds.join(",")})`)
      : [];
    const nodes = [
      ...repeat.map(([name, s]) => ({ id: `p:${name}`, type: "person", label: name, cases: s.size })),
      ...caseRows.map((c) => ({ id: `c:${c.CaseMasterID}`, type: "case", label: c.CrimeNo, subhead: c.CrimeMinorHeadID, station: c.PoliceStationID })),
    ];
    const edges = repeat.flatMap(([name, s]) => [...s].map((cid) => ({ source: `p:${name}`, target: `c:${cid}` })));
    res.json({ nodes, edges });
  } catch (e) {
    res.status(500).json({ error: e.message });
  }
});

// ---------- Heatmap ----------
app.get("/heatmap", async (req, res) => {
  try {
    const rows = await zcqlPaged(
      req,
      "SELECT CaseMasterID, latitude, longitude, CrimeMinorHeadID, CrimeRegisteredDate, PoliceStationID FROM CaseMaster",
      500
    );
    res.json({ points: rows });
  } catch (e) {
    res.status(500).json({ error: e.message });
  }
});

// ---------- one-time seed loader ----------
app.post("/admin/seed", async (req, res) => {
  try {
    const all = require("./seed/all.json");
    const ds = capp(req).datastore();
    const report = {};
    for (const [table, rows] of Object.entries(all)) {
      if (!rows.length) continue;
      try {
        const t = ds.table(table);
        for (let i = 0; i < rows.length; i += 100) {
          await t.insertRows(rows.slice(i, i + 100));
        }
        report[table] = rows.length;
      } catch (e) {
        report[table] = "ERROR: " + e.message;
      }
    }
    res.json({ seeded: report });
  } catch (e) {
    res.status(500).json({ error: e.message });
  }
});

module.exports = app;
