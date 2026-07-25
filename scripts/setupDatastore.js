/**
 * PRAHARI — one-shot Data Store setup via Catalyst REST API.
 * Creates all tables AND bulk-inserts the seed data. No console clicking.
 *
 * Auth (either works):
 *   A) ZOHO_ACCESS_TOKEN  — quick: paste a fresh access token (valid ~1h)
 *   B) ZOHO_CLIENT_ID + ZOHO_CLIENT_SECRET + ZOHO_REFRESH_TOKEN — auto-refresh
 * Self Client scopes needed:
 *   ZohoCatalyst.tables.ALL, ZohoCatalyst.rows.ALL
 *   (add QuickML.deployment.READ to the same client for the GLM calls later)
 *
 * Run:
 *   set ZOHO_ACCESS_TOKEN=xxxx   (or the 3 refresh-token vars)
 *   node scripts/setupDatastore.js            -> create tables + insert data
 *   node scripts/setupDatastore.js --tables   -> create tables only
 *   node scripts/setupDatastore.js --data     -> insert data only
 */

const PROJECT_ID = process.env.CATALYST_PROJECT_ID || "48036000000027001";
const ORG = process.env.CATALYST_ORG || "60074831331";
const BASE = `https://api.catalyst.zoho.in/baas/v1/project/${PROJECT_ID}`;

const all = require("../seed-output/all.json");

// column schema: [name, type, maxLength?]  types: int|bigint|varchar|text|double|date|datetime|boolean
const V = (n, len = 100) => [n, "varchar", len];
const I = (n) => [n, "int"];
const B = (n) => [n, "boolean"];
const D = (n) => [n, "date"];
const DT = (n) => [n, "datetime"];

const SCHEMA = {
  State: [I("StateID"), V("StateName"), I("NationalityID"), B("Active")],
  District: [I("DistrictID"), V("DistrictName"), I("StateID"), B("Active")],
  UnitType: [I("UnitTypeID"), V("UnitTypeName"), V("CityDistState", 20), I("Hierarchy"), B("Active")],
  Rank: [I("RankID"), V("RankName"), I("Hierarchy"), B("Active")],
  Designation: [I("DesignationID"), V("DesignationName"), B("Active"), I("SortOrder")],
  CaseCategory: [I("CaseCategoryID"), V("LookupValue", 50)],
  GravityOffence: [I("GravityOffenceID"), V("LookupValue", 50)],
  CaseStatusMaster: [I("CaseStatusID"), V("CaseStatusName")],
  CrimeHead: [I("CrimeHeadID"), V("CrimeGroupName", 150), B("Active")],
  Act: [V("ActCode", 20), V("ActDescription", 255), V("ShortName", 50), B("Active")],
  OccupationMaster: [I("OccupationID"), V("OccupationName")],
  ReligionMaster: [I("ReligionID"), V("ReligionName")],
  CasteMaster: [I("caste_master_id"), V("caste_master_name")],
  Unit: [I("UnitID"), V("UnitName", 150), I("TypeID"), I("ParentUnit"), I("NationalityID"), I("StateID"), I("DistrictID"), B("Active")],
  Court: [I("CourtID"), V("CourtName", 200), I("DistrictID"), I("StateID"), B("Active")],
  CrimeSubHead: [I("CrimeSubHeadID"), I("CrimeHeadID"), V("CrimeHeadName", 150), I("SeqID")],
  Section: [V("ActCode", 20), V("SectionCode", 20), V("SectionDescription", 255), B("Active")],
  CrimeHeadActSection: [I("CrimeHeadID"), V("ActCode", 20), V("SectionCode", 20)],
  Employee: [I("EmployeeID"), I("DistrictID"), I("UnitID"), I("RankID"), I("DesignationID"), V("KGID", 20), V("FirstName"), D("EmployeeDOB"), I("GenderID"), I("BloodGroupID"), B("PhysicallyChallenged"), D("AppointmentDate")],
  CaseMaster: [I("CaseMasterID"), V("CrimeNo", 30), V("CaseNo", 15), D("CrimeRegisteredDate"), I("PolicePersonID"), I("PoliceStationID"), I("CaseCategoryID"), I("GravityOffenceID"), I("CrimeMajorHeadID"), I("CrimeMinorHeadID"), I("CaseStatusID"), I("CourtID"), DT("IncidentFromDate"), DT("IncidentToDate"), DT("InfoReceivedPSDate"), ["latitude", "double"], ["longitude", "double"], ["BriefFacts", "text"]],
  ComplainantDetails: [I("ComplainantID"), I("CaseMasterID"), V("ComplainantName"), I("AgeYear"), I("OccupationID"), I("ReligionID"), I("CasteID"), I("GenderID")],
  Victim: [I("VictimMasterID"), I("CaseMasterID"), V("VictimName"), I("AgeYear"), I("GenderID"), V("VictimPolice", 2)],
  Accused: [I("AccusedMasterID"), I("CaseMasterID"), V("AccusedName"), I("AgeYear"), I("GenderID"), V("PersonID", 5)],
  ActSectionAssociation: [I("CaseMasterID"), V("ActID", 20), V("SectionID", 20), I("ActOrderID"), I("SectionOrderID")],
  ArrestSurrender: [I("ArrestSurrenderID"), I("CaseMasterID"), I("ArrestSurrenderTypeID"), D("ArrestSurrenderDate"), I("ArrestSurrenderStateId"), I("ArrestSurrenderDistrictId"), I("PoliceStationID"), I("IOID"), I("CourtID"), I("AccusedMasterID"), B("IsAccused"), B("IsComplainantAccused")],
  ChargesheetDetails: [I("CSID"), I("CaseMasterID"), DT("csdate"), V("cstype", 1), I("PolicePersonID")],
  InvestigationChecklist: [I("ChecklistID"), I("CaseMasterID"), V("StepName", 60), B("IsCompleted"), D("CompletedDate")],
  CaseEmbeddings: [I("CaseMasterID"), ["Embedding", "text"], V("ModelName", 50)],
  OffenderProfile: [
    I("OffenderProfileID"), V("Name"), V("Alias", 60), D("DOB"), I("Age"), V("Gender", 5),
    V("MaritalStatus", 20), V("Address", 255), V("PhoneNumber", 15), V("PrahariID", 20),
    V("Height", 10), V("Build", 20), V("IdentificationMarks", 150), V("VehicleNumber", 20),
    I("RiskScore"), ["RiskReasonsJSON", "text"], V("PhotoColor", 10),
  ],
  CopilotAuditLog: [I("LogID"), I("CaseMasterID"), V("UserID"), V("RecommendationType", 50), ["RecommendationText", "text"], ["EvidenceJSON", "text"], DT("CreatedAt")],
};

// ---------- auth ----------
let cachedToken = process.env.ZOHO_ACCESS_TOKEN || null;
async function token() {
  if (cachedToken) return cachedToken;
  const params = new URLSearchParams({
    grant_type: "refresh_token",
    client_id: process.env.ZOHO_CLIENT_ID,
    client_secret: process.env.ZOHO_CLIENT_SECRET,
    refresh_token: process.env.ZOHO_REFRESH_TOKEN,
  });
  const res = await fetch(`https://accounts.zoho.in/oauth/v2/token?${params}`, { method: "POST" });
  const data = await res.json();
  if (!data.access_token) throw new Error("OAuth failed: " + JSON.stringify(data));
  cachedToken = data.access_token;
  return cachedToken;
}

async function api(method, path, body) {
  const res = await fetch(`${BASE}${path}`, {
    method,
    headers: {
      "Content-Type": "application/json",
      "CATALYST-ORG": ORG,
      Authorization: `Zoho-oauthtoken ${await token()}`,
    },
    body: body ? JSON.stringify(body) : undefined,
  });
  const text = await res.text();
  let data;
  try { data = JSON.parse(text); } catch { data = { raw: text }; }
  if (!res.ok) throw new Error(`${method} ${path} -> ${res.status}: ${text.slice(0, 400)}`);
  return data;
}

// ---------- steps ----------
async function addColumns() {
  for (const [table, cols] of Object.entries(SCHEMA)) {
    try {
      const existing = await api("GET", `/table/${table}/column`);
      const have = new Set(existing.data.map((c) => c.column_name.toLowerCase()));
      const missing = cols.filter(([n]) => !have.has(n.toLowerCase()));
      if (!missing.length) {
        console.log(`- ${table}: all columns present`);
        continue;
      }
      const body = missing.map(([name, type, len]) => {
        const c = { column_name: name, data_type: type };
        if (type === "varchar") c.max_length = len || 100;
        return c;
      });
      await api("POST", `/table/${table}/column`, body);
      console.log(`✔ ${table}: added ${missing.length} columns`);
    } catch (e) {
      console.error(`✘ ${table}: ${e.message}`);
    }
  }
}

async function createTables() {
  for (const [table, cols] of Object.entries(SCHEMA)) {
    const columns = cols.map(([name, type, len]) => {
      const c = { column_name: name, data_type: type };
      if (type === "varchar") c.max_length = String(len || 100);
      return c;
    });
    try {
      await api("POST", "/table", { table_name: table, columns });
      console.log(`✔ created table ${table}`);
    } catch (e) {
      if (/already exists|duplicate/i.test(e.message)) console.log(`- table ${table} exists, skipping`);
      else console.error(`✘ ${table}: ${e.message}`);
    }
  }
}

function cleanRow(table, row) {
  const boolCols = new Set(SCHEMA[table].filter(([, t]) => t === "boolean").map(([n]) => n));
  const out = {};
  for (const [k, v] of Object.entries(row)) {
    if (v === "" || v === null || v === undefined) continue; // omit empties (dates etc.)
    out[k] = boolCols.has(k) ? v === 1 || v === "1" || v === true : v;
  }
  return out;
}

async function insertData() {
  for (const [table, rows] of Object.entries(all)) {
    if (!SCHEMA[table] || !rows.length) continue;
    let inserted = 0;
    try {
      for (let i = 0; i < rows.length; i += 100) {
        const batch = rows.slice(i, i + 100).map((r) => cleanRow(table, r));
        await api("POST", `/table/${table}/row`, batch);
        inserted += batch.length;
        process.stdout.write(`\r  ${table}: ${inserted}/${rows.length}`);
      }
      console.log(`\r✔ ${table}: ${inserted} rows            `);
    } catch (e) {
      console.error(`\n✘ ${table} after ${inserted} rows: ${e.message}`);
    }
  }
}

(async () => {
  const arg = process.argv[2];
  if (!process.env.ZOHO_ACCESS_TOKEN && !process.env.ZOHO_REFRESH_TOKEN) {
    console.error("Set ZOHO_ACCESS_TOKEN (or ZOHO_CLIENT_ID/SECRET/REFRESH_TOKEN) first.");
    process.exit(1);
  }
  if (arg === "--tables") await createTables();
  else if (arg === "--columns") await addColumns();
  else if (arg === "--data") await insertData();
  else {
    await addColumns();
    await insertData();
  }
  console.log("\nDone.");
})();
