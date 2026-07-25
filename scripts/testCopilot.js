/**
 * Local end-to-end smoke test of the PRAHARI co-pilot pipeline:
 * Data Store REST -> gap detection -> similarity engine -> GLM reasoning.
 * Run: node scripts/testCopilot.js [caseId]
 */
const { similarCases } = require("../functions/prahari_api/lib/similarity");
const { glmJSON } = require("../functions/prahari_api/lib/glm");

const PID = process.env.CATALYST_PROJECT_ID;
const ORG = process.env.CATALYST_ORG;

let tok = null;
async function token() {
  if (tok) return tok;
  const p = new URLSearchParams({
    grant_type: "refresh_token",
    client_id: process.env.ZOHO_CLIENT_ID,
    client_secret: process.env.ZOHO_CLIENT_SECRET,
    refresh_token: process.env.ZOHO_REFRESH_TOKEN,
  });
  const r = await (await fetch(`https://accounts.zoho.in/oauth/v2/token?${p}`, { method: "POST" })).json();
  tok = r.access_token;
  return tok;
}

async function allRows(table) {
  const rows = [];
  let next = null;
  do {
    const url = `https://api.catalyst.zoho.in/baas/v1/project/${PID}/table/${table}/row?max_rows=200${next ? `&next_token=${next}` : ""}`;
    const res = await (
      await fetch(url, { headers: { Authorization: `Zoho-oauthtoken ${await token()}`, "CATALYST-ORG": ORG } })
    ).json();
    if (res.status !== "success") throw new Error(table + ": " + JSON.stringify(res).slice(0, 200));
    rows.push(...res.data);
    next = res.more_records ? res.next_token : null;
  } while (next);
  return rows;
}

(async () => {
  console.log("Fetching data from Catalyst Data Store...");
  const [cases, accused, checklist] = await Promise.all([
    allRows("CaseMaster"),
    allRows("Accused"),
    allRows("InvestigationChecklist"),
  ]);
  console.log(`cases=${cases.length} accused=${accused.length} checklist=${checklist.length}`);

  const accMap = new Map();
  for (const a of accused) {
    const id = Number(a.CaseMasterID);
    if (!accMap.has(id)) accMap.set(id, []);
    accMap.get(id).push(a.AccusedName);
  }

  // pick target: arg, or an under-investigation case whose accused has priors
  let targetId = Number(process.argv[2]);
  if (!targetId) {
    const counts = {};
    for (const a of accused) counts[a.AccusedName] = (counts[a.AccusedName] || 0) + 1;
    const cand = cases.find(
      (c) => Number(c.CaseStatusID) === 1 && (accMap.get(Number(c.CaseMasterID)) || []).some((n) => counts[n] >= 3)
    );
    targetId = Number((cand || cases[0]).CaseMasterID);
  }
  const target = cases.find((c) => Number(c.CaseMasterID) === targetId);
  ["latitude", "longitude", "CrimeMinorHeadID", "CrimeMajorHeadID", "PoliceStationID", "CaseMasterID"].forEach(
    (k) => (target[k] = Number(target[k]))
  );
  console.log(`\n=== TARGET CASE ${target.CrimeNo} (id ${targetId}) ===\n${target.BriefFacts}\n`);

  const chk = checklist.filter((c) => Number(c.CaseMasterID) === targetId);
  const missing = chk.filter((c) => String(c.IsCompleted) !== "true").map((c) => c.StepName);
  const score = chk.length ? Math.round(((chk.length - missing.length) / chk.length) * 100) : null;
  console.log(`Investigation score: ${score}%  Missing: ${missing.join(", ") || "none"}\n`);

  const candidates = cases
    .filter((c) => Number(c.CaseMasterID) !== targetId && Number(c.CrimeMajorHeadID) === target.CrimeMajorHeadID)
    .map((c) => ({
      ...c,
      CaseMasterID: Number(c.CaseMasterID),
      CrimeMinorHeadID: Number(c.CrimeMinorHeadID),
      CrimeMajorHeadID: Number(c.CrimeMajorHeadID),
      PoliceStationID: Number(c.PoliceStationID),
      latitude: Number(c.latitude),
      longitude: Number(c.longitude),
    }));
  const similar = similarCases(target, candidates, accMap, 5);
  console.log("=== SIMILAR CASES ===");
  for (const s of similar) console.log(`  ${s.crimeNo} (score ${s.score})\n    - ${s.reasons.join("\n    - ")}`);

  const myAccused = accMap.get(targetId) || [];
  const repeatSignals = [];
  for (const name of myAccused) {
    const others = accused.filter((a) => a.AccusedName === name && Number(a.CaseMasterID) !== targetId);
    if (others.length) repeatSignals.push({ name, priorCases: others.length });
  }
  console.log("\n=== REPEAT OFFENDER SIGNALS ===");
  console.log(repeatSignals.length ? JSON.stringify(repeatSignals) : "  none");

  console.log("\n=== GLM RECOMMENDATIONS ===");
  const ai = await glmJSON(
    `You are PRAHARI, an investigation co-pilot for Karnataka State Police. Reason ONLY over the evidence provided. Never invent facts. Every recommendation must cite its supporting evidence. Output JSON:
{"caseSummary": string, "recommendations": [{"action": string, "priority": "HIGH"|"MEDIUM"|"LOW", "because": [string]}], "riskIndicators": [string]}`,
    JSON.stringify({
      case: { crimeNo: target.CrimeNo, briefFacts: target.BriefFacts, incidentTime: target.IncidentFromDate },
      missingInvestigationSteps: missing,
      similarCases: similar.map((s) => ({ crimeNo: s.crimeNo, reasons: s.reasons, briefFacts: s.briefFacts })),
      repeatOffenderSignals: repeatSignals,
    }),
    { maxTokens: 1500 }
  );
  console.log(JSON.stringify(ai, null, 2));
})();
