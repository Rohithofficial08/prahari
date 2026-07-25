/**
 * PRAHARI — Synthetic KSP FIR dataset generator
 *
 * Mirrors the official "Police FIR System — ER Diagram" schema exactly
 * (table + column names), plus two PRAHARI-owned tables:
 *   - InvestigationChecklist (gap detection)
 *
 * Deterministic (seeded RNG) so re-runs produce the same dataset.
 * Outputs: seed-output/<Table>.csv  +  seed-output/all.json
 *
 * Run: node scripts/generateSeedData.js
 */

const fs = require("fs");
const path = require("path");

// ---------- deterministic RNG ----------
let _seed = 20260714;
function rand() {
  _seed = (_seed * 1103515245 + 12345) % 2147483648;
  return _seed / 2147483648;
}
const ri = (min, max) => Math.floor(rand() * (max - min + 1)) + min;
const pick = (arr) => arr[Math.floor(rand() * arr.length)];
const chance = (p) => rand() < p;

// ---------- lookup / master data ----------
const states = [{ StateID: 1, StateName: "Karnataka", NationalityID: 1, Active: 1 }];

const districts = [
  { DistrictID: 4401, DistrictName: "Bengaluru City", StateID: 1, Active: 1 },
  { DistrictID: 4402, DistrictName: "Mysuru City", StateID: 1, Active: 1 },
  { DistrictID: 4403, DistrictName: "Mangaluru City", StateID: 1, Active: 1 },
];

// Police stations with real-ish coordinates (demo geography)
const stations = [
  { UnitID: 6001, UnitName: "Rajajinagar PS", DistrictID: 4401, lat: 12.9911, lng: 77.5546 },
  { UnitID: 6002, UnitName: "Whitefield PS", DistrictID: 4401, lat: 12.9698, lng: 77.7499 },
  { UnitID: 6003, UnitName: "Jayanagar PS", DistrictID: 4401, lat: 12.9308, lng: 77.5838 },
  { UnitID: 6004, UnitName: "Koramangala PS", DistrictID: 4401, lat: 12.9352, lng: 77.6245 },
  { UnitID: 6005, UnitName: "Yeshwanthpur PS", DistrictID: 4401, lat: 13.0243, lng: 77.5538 },
  { UnitID: 6006, UnitName: "KR Puram PS", DistrictID: 4401, lat: 13.0076, lng: 77.6953 },
  { UnitID: 6007, UnitName: "Vijayanagar PS", DistrictID: 4401, lat: 12.9719, lng: 77.5302 },
  { UnitID: 6008, UnitName: "Electronic City PS", DistrictID: 4401, lat: 12.8452, lng: 77.6602 },
  { UnitID: 6009, UnitName: "Devaraja PS", DistrictID: 4402, lat: 12.3117, lng: 76.6497 },
  { UnitID: 6010, UnitName: "VV Puram PS (Mysuru)", DistrictID: 4402, lat: 12.2958, lng: 76.6394 },
  { UnitID: 6011, UnitName: "Barke PS (Mangaluru)", DistrictID: 4403, lat: 12.8703, lng: 74.8425 },
  { UnitID: 6012, UnitName: "Kadri PS (Mangaluru)", DistrictID: 4403, lat: 12.8898, lng: 74.8636 },
];

const unitTypes = [
  { UnitTypeID: 1, UnitTypeName: "Police Station", CityDistState: "City", Hierarchy: 5, Active: 1 },
  { UnitTypeID: 2, UnitTypeName: "Circle Office", CityDistState: "City", Hierarchy: 4, Active: 1 },
  { UnitTypeID: 3, UnitTypeName: "District Office", CityDistState: "District", Hierarchy: 3, Active: 1 },
];

const ranks = [
  { RankID: 1, RankName: "DSP", Hierarchy: 1, Active: 1 },
  { RankID: 2, RankName: "Inspector", Hierarchy: 2, Active: 1 },
  { RankID: 3, RankName: "Sub-Inspector", Hierarchy: 3, Active: 1 },
  { RankID: 4, RankName: "Head Constable", Hierarchy: 4, Active: 1 },
  { RankID: 5, RankName: "Constable", Hierarchy: 5, Active: 1 },
];

const designations = [
  { DesignationID: 1, DesignationName: "SHO", Active: 1, SortOrder: 1 },
  { DesignationID: 2, DesignationName: "Investigating Officer", Active: 1, SortOrder: 2 },
  { DesignationID: 3, DesignationName: "Station Writer", Active: 1, SortOrder: 3 },
];

const caseCategories = [
  { CaseCategoryID: 1, LookupValue: "FIR" },
  { CaseCategoryID: 3, LookupValue: "UDR" },
  { CaseCategoryID: 4, LookupValue: "PAR" },
  { CaseCategoryID: 8, LookupValue: "Zero FIR" },
];

const gravityOffences = [
  { GravityOffenceID: 1, LookupValue: "Heinous" },
  { GravityOffenceID: 2, LookupValue: "Non-Heinous" },
];

const caseStatuses = [
  { CaseStatusID: 1, CaseStatusName: "Under Investigation" },
  { CaseStatusID: 2, CaseStatusName: "Charge Sheeted" },
  { CaseStatusID: 3, CaseStatusName: "Closed" },
  { CaseStatusID: 4, CaseStatusName: "Undetected" },
];

const courts = [
  { CourtID: 1, CourtName: "City Civil & Sessions Court, Bengaluru", DistrictID: 4401, StateID: 1, Active: 1 },
  { CourtID: 2, CourtName: "JMFC Court, Mysuru", DistrictID: 4402, StateID: 1, Active: 1 },
  { CourtID: 3, CourtName: "JMFC Court, Mangaluru", DistrictID: 4403, StateID: 1, Active: 1 },
];

const occupations = [
  { OccupationID: 1, OccupationName: "Private Employee" },
  { OccupationID: 2, OccupationName: "Government Employee" },
  { OccupationID: 3, OccupationName: "Student" },
  { OccupationID: 4, OccupationName: "Business" },
  { OccupationID: 5, OccupationName: "Homemaker" },
  { OccupationID: 6, OccupationName: "Driver" },
  { OccupationID: 7, OccupationName: "Retired" },
];

// Present for schema completeness; deliberately NOT used by any AI feature.
const religions = [{ ReligionID: 0, ReligionName: "Not Recorded" }];
const castes = [{ caste_master_id: 0, caste_master_name: "Not Recorded" }];

const acts = [
  { ActCode: "IPC", ActDescription: "Indian Penal Code, 1860", ShortName: "IPC", Active: 1 },
  { ActCode: "BNS", ActDescription: "Bharatiya Nyaya Sanhita, 2023", ShortName: "BNS", Active: 1 },
  { ActCode: "ITACT", ActDescription: "Information Technology Act, 2000", ShortName: "IT Act", Active: 1 },
  { ActCode: "MVACT", ActDescription: "Motor Vehicles Act, 1988", ShortName: "MV Act", Active: 1 },
  { ActCode: "ARMS", ActDescription: "Arms Act, 1959", ShortName: "Arms Act", Active: 1 },
];

const crimeHeads = [
  { CrimeHeadID: 1, CrimeGroupName: "Crimes Against Property", Active: 1 },
  { CrimeHeadID: 2, CrimeGroupName: "Crimes Against Body", Active: 1 },
  { CrimeHeadID: 3, CrimeGroupName: "Economic Offences", Active: 1 },
  { CrimeHeadID: 4, CrimeGroupName: "Crimes Against Women", Active: 1 },
];

// Crime types drive everything: sub-head, sections, gravity, MO templates
const crimeTypes = [
  {
    CrimeSubHeadID: 101, CrimeHeadID: 1, name: "Chain Snatching", gravity: 2,
    sections: [["IPC", "379"], ["IPC", "356"]],
    hotStations: [6001, 6005, 6007, 6009],
    nightBias: 0.7,
    mo: [
      "Two unidentified men on a {bike} approached the victim from behind near {landmark} and snatched her gold chain weighing approximately {grams} grams before speeding away towards {escape}.",
      "The accused riding pillion on a {bike} snatched the gold chain of the complainant who was walking near {landmark} at about {time}. The riders escaped towards {escape}.",
      "While the victim was returning home from {landmark}, a {bike}-borne duo snatched her mangalsutra and fled. A partial registration number {reg} was noted by a passerby.",
    ],
  },
  {
    CrimeSubHeadID: 102, CrimeHeadID: 1, name: "Robbery", gravity: 1,
    sections: [["IPC", "392"], ["IPC", "397"]],
    hotStations: [6001, 6006, 6008],
    nightBias: 0.8,
    mo: [
      "The complainant was intercepted by {n} men armed with a knife near {landmark} at {time}. They snatched his mobile phone, wallet containing Rs.{cash} and fled towards {escape}.",
      "A group of {n} unknown persons assaulted the victim near {landmark} and robbed him of cash Rs.{cash} and a mobile phone at knifepoint before escaping on foot towards {escape}.",
      "The accused threatened an auto driver with a machete near {landmark}, robbed the day's collection of Rs.{cash} and escaped on a {bike} towards {escape}.",
    ],
  },
  {
    CrimeSubHeadID: 103, CrimeHeadID: 1, name: "Vehicle Theft", gravity: 2,
    sections: [["IPC", "379"]],
    hotStations: [6002, 6004, 6006],
    nightBias: 0.85,
    mo: [
      "The complainant parked his {vehicle} bearing registration {reg} in front of his residence near {landmark} at night. On the next morning the vehicle was found missing.",
      "A {vehicle} bearing registration {reg} parked at the {landmark} parking lot was stolen by unknown accused between {time} and early morning.",
    ],
  },
  {
    CrimeSubHeadID: 104, CrimeHeadID: 1, name: "House Burglary", gravity: 2,
    sections: [["IPC", "454"], ["IPC", "380"]],
    hotStations: [6003, 6004, 6002],
    nightBias: 0.75,
    mo: [
      "Unknown accused broke open the lock of the complainant's house near {landmark} while the family was away and committed theft of gold ornaments weighing {grams} grams and cash Rs.{cash}.",
      "During the night the accused gained entry by breaking the rear window of the house near {landmark} and stole valuables worth Rs.{cash}. Neighbours reported seeing a suspicious {bike} nearby.",
    ],
  },
  {
    CrimeSubHeadID: 201, CrimeHeadID: 2, name: "Assault", gravity: 2,
    sections: [["IPC", "323"], ["IPC", "324"], ["IPC", "504"]],
    hotStations: [6005, 6009, 6011],
    nightBias: 0.6,
    mo: [
      "Following a wordy altercation over {reason}, the accused assaulted the complainant with hands and a wooden club near {landmark} causing simple injuries.",
      "The accused, known to the victim, picked a quarrel over {reason} near {landmark} at {time} and assaulted him causing bleeding injuries.",
    ],
  },
  {
    CrimeSubHeadID: 202, CrimeHeadID: 2, name: "Murder", gravity: 1,
    sections: [["IPC", "302"]],
    hotStations: [6006, 6008],
    nightBias: 0.8,
    mo: [
      "The deceased was found with fatal stab injuries near {landmark}. Investigation revealed a dispute over {reason} with the accused, who absconded after the incident.",
      "Due to previous enmity over {reason}, the accused assaulted the deceased with a lethal weapon near {landmark} at about {time}, causing death on the spot.",
    ],
  },
  {
    CrimeSubHeadID: 301, CrimeHeadID: 3, name: "ATM/Online Fraud", gravity: 2,
    sections: [["IPC", "420"], ["ITACT", "66C"], ["ITACT", "66D"]],
    hotStations: [6002, 6004, 6008],
    nightBias: 0.2,
    mo: [
      "The complainant received a call from a person posing as a bank official and was induced to share his OTP, following which Rs.{cash} was fraudulently debited from his account.",
      "An unknown fraudster skimmed the complainant's debit card at an ATM near {landmark} and withdrew Rs.{cash} in multiple transactions.",
      "The complainant was lured through a fake online investment scheme and cheated of Rs.{cash} transferred via UPI to unknown accounts.",
    ],
  },
  {
    CrimeSubHeadID: 401, CrimeHeadID: 4, name: "Harassment / Eve Teasing", gravity: 2,
    sections: [["IPC", "354"], ["IPC", "509"]],
    hotStations: [6003, 6009, 6010],
    nightBias: 0.5,
    mo: [
      "The accused repeatedly followed and passed lewd remarks at the complainant near {landmark} despite warnings, outraging her modesty.",
      "While the complainant was waiting at the bus stop near {landmark} at {time}, the accused misbehaved with her and fled when passersby intervened.",
    ],
  },
];

// Build Section + CrimeHeadActSection rows from crimeTypes
const sectionSet = new Map();
for (const ct of crimeTypes)
  for (const [act, sec] of ct.sections) sectionSet.set(`${act}|${sec}`, { ActCode: act, SectionCode: sec });
const sections = [...sectionSet.values()].map((s) => ({
  ...s,
  SectionDescription: `Section ${s.SectionCode} of ${s.ActCode}`,
  Active: 1,
}));
const crimeHeadActSections = [];
for (const ct of crimeTypes)
  for (const [act, sec] of ct.sections)
    crimeHeadActSections.push({ CrimeHeadID: ct.CrimeHeadID, ActCode: act, SectionCode: sec });

// ---------- name pools ----------
const maleFirst = ["Ravi", "Suresh", "Manju", "Kiran", "Prakash", "Santosh", "Naveen", "Harish", "Girish", "Mahesh", "Lokesh", "Umesh", "Raghav", "Vinod", "Shankar", "Anand", "Basavaraj", "Chetan", "Dinesh", "Ganesh"];
const femaleFirst = ["Lakshmi", "Savitha", "Rekha", "Anitha", "Kavya", "Deepa", "Shobha", "Manjula", "Geetha", "Sunitha", "Radha", "Pushpa", "Vani", "Bhavya", "Meena"];
const lastNames = ["Kumar", "Gowda", "Reddy", "Shetty", "Naik", "Rao", "Hegde", "Patil", "Murthy", "Swamy", "Achar", "Poojary", "Bhat", "Setty"];
const landmarksByStation = {
  6001: ["Rajajinagar 1st Block park", "Navrang Theatre", "ESI Hospital Rajajinagar", "Mahalakshmi Layout metro station"],
  6002: ["Whitefield ITPL main gate", "Forum Neighbourhood Mall", "Hope Farm junction", "Whitefield railway station"],
  6003: ["Jayanagar 4th Block complex", "South End Circle", "Madhavan Park", "Cool Joint junction"],
  6004: ["Koramangala Sony World signal", "Forum Mall Koramangala", "Jyoti Nivas College road", "ST Bed Layout park"],
  6005: ["Yeshwanthpur railway station", "Orion Mall rear gate", "Soap Factory metro station", "APMC yard"],
  6006: ["KR Puram hanging bridge", "Tin Factory bus stop", "KR Puram railway station", "Basavanapura main road"],
  6007: ["Vijayanagar bus stand", "Maruthi Mandir circle", "Attiguppe metro station", "RPC Layout park"],
  6008: ["Electronic City Phase 1 gate", "Infosys gate 2", "Neeladri Road junction", "Hebbagodi lake road"],
  6009: ["Devaraja Market", "Mysuru Palace north gate", "KR Circle Mysuru", "Sayyaji Rao road"],
  6010: ["VV Puram water tank Mysuru", "Kuvempunagar complex", "Ballal Circle", "JSS Hospital road"],
  6011: ["Hampankatta circle", "Barke market road", "City Centre Mall Mangaluru", "Rao & Rao circle"],
  6012: ["Kadri temple road", "Mallikatte junction", "Nanthoor circle", "Bejai new road"],
};
const bikes = ["black Pulsar motorcycle", "red Splendor motorcycle", "blue Activa scooter", "grey Apache motorcycle", "white Access scooter"];
const vehicles = ["Honda Activa scooter", "Hero Splendor motorcycle", "Bajaj Pulsar motorcycle", "Maruti Swift car", "Royal Enfield motorcycle", "TVS Jupiter scooter"];
const escapes = ["the ring road", "the railway underpass", "the market lane", "the service road", "the flyover", "the bus depot side road"];
const reasons = ["money lending", "a property dispute", "an old rivalry", "a parking dispute", "gambling dues"];
const regs = () => `KA-0${ri(1, 9)}-${String.fromCharCode(65 + ri(0, 25))}${String.fromCharCode(65 + ri(0, 25))}-${ri(1000, 9999)}`;

// ---------- employees ----------
const employees = [];
let empId = 9000;
for (const st of stations) {
  for (const [rankId, desigId] of [[2, 1], [3, 2], [3, 2], [4, 3]]) {
    empId++;
    employees.push({
      EmployeeID: empId,
      DistrictID: st.DistrictID,
      UnitID: st.UnitID,
      RankID: rankId,
      DesignationID: desigId,
      KGID: `KGID${empId}`,
      FirstName: pick(maleFirst.concat(femaleFirst)) + " " + pick(lastNames),
      EmployeeDOB: `19${ri(70, 95)}-0${ri(1, 9)}-1${ri(0, 9)}`,
      GenderID: ri(1, 2),
      BloodGroupID: ri(1, 8),
      PhysicallyChallenged: 0,
      AppointmentDate: `20${String(ri(5, 20)).padStart(2, "0")}-06-01`,
    });
  }
}
const iosByStation = {};
for (const e of employees) {
  if (e.DesignationID === 2) (iosByStation[e.UnitID] ||= []).push(e.EmployeeID);
}

// ---------- offender pool (repeat offenders + gangs planted deliberately) ----------
// gangs: members co-offend -> network graph clusters
const offenderPool = [];
let offSeq = 0;
function mkOffender(tag) {
  offSeq++;
  return {
    key: `OFF${offSeq}`,
    name: pick(maleFirst) + " " + pick(lastNames) + (tag ? ` alias ${tag}` : ""),
    age: ri(19, 45),
  };
}
const gangs = [
  { name: "Chain gang (Rajajinagar-Yeshwanthpur)", crime: 101, members: [mkOffender("Chikka"), mkOffender("Bullet Ravi"), mkOffender()] },
  { name: "KR Puram robbery gang", crime: 102, members: [mkOffender("Dagger"), mkOffender(), mkOffender("Auto Sena")] },
  { name: "Vehicle lifting gang (Whitefield)", crime: 103, members: [mkOffender("Spanner"), mkOffender()] },
  { name: "Cyber fraud ring", crime: 301, members: [mkOffender(), mkOffender()] },
];
for (const g of gangs) offenderPool.push(...g.members);
const soloRepeat = Array.from({ length: 10 }, () => mkOffender()); // repeat offenders, not in gangs
offenderPool.push(...soloRepeat);

// ---------- generate cases ----------
const NUM_CASES = 300;
const caseMaster = [];
const complainants = [];
const victims = [];
const accusedRows = [];
const actSectionAssoc = [];
const arrestSurrender = [];
const chargesheets = [];
const checklist = [];

const serialByKey = {}; // per station+category+year running serial
let caseId = 2000;
let victimId = 5000, accusedId = 7000, complId = 3000, arrestId = 4000, csId = 1000, chkId = 100;

const CHECK_STEPS = ["Scene of Crime Visit", "Witness Statements", "CCTV Footage Collection", "Mobile Tower Dump (CDR)", "Forensic / FSL Report", "Accused Interrogation", "Bank / Financial Records", "Seizure Mahazar"];

function fmt(d) {
  return d.toISOString().slice(0, 19).replace("T", " ");
}

for (let i = 0; i < NUM_CASES; i++) {
  caseId++;
  const ct = pick(crimeTypes);
  // 60% of a crime type's cases land in its hotspot stations -> visible hotspots
  const stId = chance(0.6) ? pick(ct.hotStations) : pick(stations).UnitID;
  const st = stations.find((s) => s.UnitID === stId);

  // date within last 24 months, time-of-day biased per crime type
  const daysAgo = ri(0, 730);
  const hour = chance(ct.nightBias) ? pick([20, 21, 22, 23, 0, 1, 5]) : ri(8, 19);
  const inc = new Date(Date.UTC(2026, 6, 13) - daysAgo * 86400000);
  inc.setUTCHours(hour, ri(0, 59), 0, 0);
  const incTo = new Date(inc.getTime() + ri(10, 90) * 60000);
  const reported = new Date(incTo.getTime() + ri(1, 24) * 3600000);
  const year = reported.getUTCFullYear();

  // CrimeNo: 1-digit cat + 4-digit district + 4-digit unit + 4-digit year + 5-digit serial
  const catCode = 1; // FIR
  const key = `${stId}|${catCode}|${year}`;
  serialByKey[key] = (serialByKey[key] || 0) + 1;
  const serial = String(serialByKey[key]).padStart(5, "0");
  const crimeNo = `${catCode}${st.DistrictID}${String(stId).padStart(4, "0")}${year}${serial}`;
  const caseNo = `${year}${serial}`;

  const lat = st.lat + (rand() - 0.5) * 0.03;
  const lng = st.lng + (rand() - 0.5) * 0.03;
  const landmark = pick(landmarksByStation[stId]);
  const timeStr = `${inc.getUTCHours() % 12 || 12}:${String(inc.getUTCMinutes()).padStart(2, "0")} ${inc.getUTCHours() >= 12 ? "PM" : "AM"}`;

  const brief = pick(ct.mo)
    .replaceAll("{landmark}", landmark)
    .replaceAll("{time}", timeStr)
    .replaceAll("{bike}", pick(bikes))
    .replaceAll("{vehicle}", pick(vehicles))
    .replaceAll("{escape}", pick(escapes))
    .replaceAll("{reason}", pick(reasons))
    .replaceAll("{grams}", String(ri(10, 60)))
    .replaceAll("{cash}", String(ri(3, 95) * 1000))
    .replaceAll("{reg}", regs())
    .replaceAll("{n}", String(ri(2, 4)));

  // status: older cases more likely resolved
  let statusId;
  if (daysAgo > 400) statusId = pick([2, 2, 3, 4]);
  else if (daysAgo > 120) statusId = pick([1, 1, 2, 4]);
  else statusId = 1;

  caseMaster.push({
    CaseMasterID: caseId,
    CrimeNo: crimeNo,
    CaseNo: caseNo,
    CrimeRegisteredDate: reported.toISOString().slice(0, 10),
    PolicePersonID: pick(iosByStation[stId]),
    PoliceStationID: stId,
    CaseCategoryID: catCode,
    GravityOffenceID: ct.gravity,
    CrimeMajorHeadID: ct.CrimeHeadID,
    CrimeMinorHeadID: ct.CrimeSubHeadID,
    CaseStatusID: statusId,
    CourtID: courts.find((c) => c.DistrictID === st.DistrictID).CourtID,
    IncidentFromDate: fmt(inc),
    IncidentToDate: fmt(incTo),
    InfoReceivedPSDate: fmt(reported),
    latitude: +lat.toFixed(6),
    longitude: +lng.toFixed(6),
    BriefFacts: brief,
  });

  // complainant (often = victim)
  const female = ct.CrimeSubHeadID === 101 || ct.CrimeSubHeadID === 401 ? true : chance(0.35);
  const cName = (female ? pick(femaleFirst) : pick(maleFirst)) + " " + pick(lastNames);
  complId++;
  complainants.push({
    ComplainantID: complId, CaseMasterID: caseId, ComplainantName: cName,
    AgeYear: ri(18, 70), OccupationID: pick(occupations).OccupationID,
    ReligionID: 0, CasteID: 0, GenderID: female ? 2 : 1,
  });
  victimId++;
  victims.push({
    VictimMasterID: victimId, CaseMasterID: caseId, VictimName: cName,
    AgeYear: ri(18, 70), GenderID: female ? 2 : 1, VictimPolice: "0",
  });

  // act-sections
  let ord = 0;
  for (const [act, sec] of ct.sections) {
    ord++;
    actSectionAssoc.push({ CaseMasterID: caseId, ActID: act, SectionID: sec, ActOrderID: 1, SectionOrderID: ord });
  }

  // accused: gang cases pull from the gang pool (repeat offenders across cases!)
  const gang = gangs.find((g) => g.crime === ct.CrimeSubHeadID);
  const knownAccused = statusId !== 4 && chance(0.65);
  const offenders = [];
  if (knownAccused) {
    if (gang && chance(0.55)) {
      const n = ri(1, gang.members.length);
      const shuffled = [...gang.members].sort(() => rand() - 0.5);
      offenders.push(...shuffled.slice(0, n));
    } else if (chance(0.3)) {
      offenders.push(pick(soloRepeat));
    } else {
      offenders.push(mkOffender());
      if (chance(0.25)) offenders.push(mkOffender());
    }
  }
  offenders.forEach((off, idx) => {
    accusedId++;
    accusedRows.push({
      AccusedMasterID: accusedId, CaseMasterID: caseId, AccusedName: off.name,
      AgeYear: off.age, GenderID: 1, PersonID: `A${idx + 1}`,
    });
    // arrests for chargesheeted cases (and some under-investigation)
    if (statusId === 2 || (statusId === 1 && chance(0.4))) {
      arrestId++;
      const ad = new Date(reported.getTime() + ri(2, 60) * 86400000);
      arrestSurrender.push({
        ArrestSurrenderID: arrestId, CaseMasterID: caseId, ArrestSurrenderTypeID: chance(0.85) ? 1 : 2,
        ArrestSurrenderDate: ad.toISOString().slice(0, 10),
        ArrestSurrenderStateId: 1, ArrestSurrenderDistrictId: st.DistrictID,
        PoliceStationID: stId, IOID: pick(iosByStation[stId]),
        CourtID: courts.find((c) => c.DistrictID === st.DistrictID).CourtID,
        AccusedMasterID: accusedId, IsAccused: 1, IsComplainantAccused: 0,
      });
    }
  });

  // chargesheet
  if (statusId === 2 || statusId === 3) {
    csId++;
    const cd = new Date(reported.getTime() + ri(60, 180) * 86400000);
    chargesheets.push({
      CSID: csId, CaseMasterID: caseId, csdate: fmt(cd),
      cstype: statusId === 2 ? "A" : pick(["A", "B"]), PolicePersonID: pick(iosByStation[stId]),
    });
  } else if (statusId === 4) {
    csId++;
    chargesheets.push({
      CSID: csId, CaseMasterID: caseId, csdate: fmt(new Date(reported.getTime() + 180 * 86400000)),
      cstype: "C", PolicePersonID: pick(iosByStation[stId]),
    });
  }

  // PRAHARI: investigation checklist (gaps for open cases -> co-pilot demo)
  const relevant = CHECK_STEPS.filter((s) => {
    if (s === "Bank / Financial Records") return ct.CrimeSubHeadID === 301 || ct.CrimeSubHeadID === 102;
    if (s === "Forensic / FSL Report") return ct.gravity === 1 || ct.CrimeSubHeadID === 104;
    return true;
  });
  for (const step of relevant) {
    chkId++;
    const done = statusId === 2 || statusId === 3 ? chance(0.95) : chance(0.55);
    checklist.push({
      ChecklistID: chkId, CaseMasterID: caseId, StepName: step,
      IsCompleted: done ? 1 : 0,
      CompletedDate: done ? new Date(reported.getTime() + ri(1, 45) * 86400000).toISOString().slice(0, 10) : "",
    });
  }
}

// ---------- write output ----------
const outDir = path.join(__dirname, "..", "seed-output");
fs.mkdirSync(outDir, { recursive: true });

function toCSV(rows) {
  if (!rows.length) return "";
  const cols = Object.keys(rows[0]);
  const esc = (v) => {
    const s = String(v ?? "");
    return /[",\n]/.test(s) ? `"${s.replaceAll('"', '""')}"` : s;
  };
  return [cols.join(","), ...rows.map((r) => cols.map((c) => esc(r[c])).join(","))].join("\n");
}

const tables = {
  State: states,
  District: districts,
  UnitType: unitTypes,
  Unit: stations.map((s) => ({ UnitID: s.UnitID, UnitName: s.UnitName, TypeID: 1, ParentUnit: "", NationalityID: 1, StateID: 1, DistrictID: s.DistrictID, Active: 1 })),
  Rank: ranks,
  Designation: designations,
  Employee: employees,
  Act: acts,
  Section: sections,
  CrimeHead: crimeHeads,
  CrimeSubHead: crimeTypes.map((c) => ({ CrimeSubHeadID: c.CrimeSubHeadID, CrimeHeadID: c.CrimeHeadID, CrimeHeadName: c.name, SeqID: c.CrimeSubHeadID })),
  CrimeHeadActSection: crimeHeadActSections,
  CaseCategory: caseCategories,
  GravityOffence: gravityOffences,
  CaseStatusMaster: caseStatuses,
  Court: courts,
  OccupationMaster: occupations,
  ReligionMaster: religions,
  CasteMaster: castes,
  CaseMaster: caseMaster,
  ComplainantDetails: complainants,
  Victim: victims,
  Accused: accusedRows,
  ActSectionAssociation: actSectionAssoc,
  ArrestSurrender: arrestSurrender,
  ChargesheetDetails: chargesheets,
  InvestigationChecklist: checklist,
};

for (const [name, rows] of Object.entries(tables)) {
  fs.writeFileSync(path.join(outDir, `${name}.csv`), toCSV(rows));
}
fs.writeFileSync(path.join(outDir, "all.json"), JSON.stringify(tables, null, 1));

console.log("Seed data generated in seed-output/");
for (const [name, rows] of Object.entries(tables)) console.log(`  ${name}: ${rows.length} rows`);
const repeatNames = {};
for (const a of accusedRows) repeatNames[a.AccusedName] = (repeatNames[a.AccusedName] || 0) + 1;
const repeats = Object.entries(repeatNames).filter(([, n]) => n >= 3).sort((a, b) => b[1] - a[1]);
console.log(`\nPlanted repeat offenders (>=3 cases): ${repeats.length}`);
repeats.slice(0, 8).forEach(([n, c]) => console.log(`  ${n}: ${c} cases`));
