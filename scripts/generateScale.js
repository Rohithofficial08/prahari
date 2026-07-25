/**
 * PRAHARI — scale-up seed generator.
 * Generates N additional FIRs (default 10,000) reusing the variety templates
 * from addVarietyData.js, and bulk-inserts via Data Store REST with
 * automatic OAuth token refresh (long runs outlive a 1-hour access token).
 *
 * Usage:
 *   export $(grep -v '^#' .env | xargs)
 *   node scripts/generateScale.js [count]     # default 10000
 */
let _seed = 314159265;
const rand = () => ((_seed = (_seed * 1103515245 + 12345) % 2147483648), _seed / 2147483648);
const ri = (a, b) => Math.floor(rand() * (b - a + 1)) + a;
const pick = (x) => x[Math.floor(rand() * x.length)];
const chance = (p) => rand() < p;

const stations = [
  { id: 6001, d: 4401, lat: 12.9911, lng: 77.5546, lm: ["Rajajinagar 1st Block park", "ESI Hospital signal", "Star Circle market lane", "Mahalakshmi Layout metro"] },
  { id: 6002, d: 4401, lat: 12.9698, lng: 77.7499, lm: ["ITPL back gate", "Hope Farm junction", "Nallurhalli metro stairs", "Whitefield main road"] },
  { id: 6003, d: 4401, lat: 12.9308, lng: 77.5838, lm: ["Jayanagar 4th Block complex", "Ashoka Pillar signal", "Ragigudda temple road", "South End Circle"] },
  { id: 6004, d: 4401, lat: 12.9352, lng: 77.6245, lm: ["Sony World junction", "80 Feet Road cafe strip", "ST Bed park gate", "Jyoti Nivas college road"] },
  { id: 6005, d: 4401, lat: 13.0243, lng: 77.5538, lm: ["Yeshwanthpur APMC yard", "Soap Factory metro exit", "Goraguntepalya underpass", "Orion Mall rear gate"] },
  { id: 6006, d: 4401, lat: 13.0076, lng: 77.6953, lm: ["Tin Factory stop", "KR Puram cable bridge", "Devasandra lake road", "Basavanapura main road"] },
  { id: 6007, d: 4401, lat: 12.9719, lng: 77.5302, lm: ["Vijayanagar bus stand", "Attiguppe metro exit", "RPC Layout cross", "Maruthi Mandir circle"] },
  { id: 6008, d: 4401, lat: 12.8452, lng: 77.6602, lm: ["E-City Phase 1 toll", "Neeladri Road junction", "Hebbagodi service road", "Infosys gate 2"] },
  { id: 6009, d: 4402, lat: 12.3117, lng: 76.6497, lm: ["Devaraja Market east gate", "KR Circle", "Sayyaji Rao road", "Mysuru Palace north gate"] },
  { id: 6010, d: 4402, lat: 12.2958, lng: 76.6394, lm: ["Kuvempunagar water tank", "Ballal Circle", "JSS college road", "VV Puram complex"] },
  { id: 6011, d: 4403, lat: 12.8703, lng: 74.8425, lm: ["Hampankatta circle", "City Centre rear exit", "Barke market", "Rao & Rao circle"] },
  { id: 6012, d: 4403, lat: 12.8898, lng: 74.8636, lm: ["Kadri park gate", "Mallikatte junction", "Bejai new road", "Nanthoor circle"] },
];

const gangByCrime = {
  101: ["Dinesh Reddy alias Bullet Ravi", "Manju Gowda alias Chikka"],
  102: ["Dinesh Setty alias Dagger", "Prakash Naik alias Auto Sena"],
  103: ["Kiran Hegde alias Spanner", "Umesh Naik"],
};
const namePool = ["Ramesh Byrappa", "Syed Imran", "Venkatesh D", "Muniraju S", "Abdul Khader", "Ravi Teja N", "Somashekar B", "Ganesh Acharya", "Praveen Kotian", "Nagesh Hanumanthu", "Chandru M", "Yogesh Poojary", "Faisal Ahmed", "Basavaraj Hiremath", "Sunil Kumar T", "Manoj Shetty", "Ibrahim Sait", "Halappa Bhajantri", "Dayanand Achar", "Rajesh Naidu"];

const crimeTypes = [
  { sub: 101, head: 1, gravity: 2, sections: [["IPC", "379"], ["IPC", "356"]], hot: [6001, 6005, 6007], night: 0.7, mo: [
    "Complainant, a homemaker aged {age}, reported that while she was buying vegetables near {lm}, a pillion rider on a dark coloured motorcycle yanked her {grams} gram gold chain and the riders vanished into the evening traffic within seconds.",
    "At about {time} the victim was talking on her phone outside {lm} when two helmeted men slowed their two-wheeler beside her, the pillion snatched her chain and thaali, and the vehicle accelerated against the one-way towards the flyover.",
    "The complainant states she had just alighted from a city bus near {lm} when an unknown person walking behind her pulled her gold chain, jumped onto a waiting scooter and escaped. A torn chain link was recovered at the spot.",
    "While returning from the temple near {lm} in the early morning, the elderly complainant was pushed by a man who snatched her mangalya chain weighing about {grams} grams and fled on a motorcycle without a number plate.",
    "The victim was walking her child to school near {lm} when a motorcycle-borne duo snatched her chain from behind. The child was unhurt but the mother sustained a scratch injury on the neck.",
  ]},
  { sub: 102, head: 1, gravity: 1, sections: [["IPC", "392"], ["IPC", "397"]], hot: [6001, 6006, 6008], night: 0.8, mo: [
    "The complainant, a delivery executive, was waylaid near {lm} by {n} persons who threatened him with a long knife, took his mobile phone, Rs.{cash} in cash and the ignition key of his motorcycle, and fled through the service lane.",
    "At around {time}, unknown persons in an autorickshaw intercepted the complainant near {lm}, assaulted him with fist blows, forcibly removed his gold ring and wallet containing Rs.{cash}, and drove away towards the highway.",
    "The victim, a bar employee returning home with the day's tips, was surrounded near {lm} by {n} men who threatened him with a broken bottle and robbed Rs.{cash}. One assailant addressed another as '{alias}'.",
    "A group of {n} men blocked the complainant's path near {lm}, snatched his laptop bag containing Rs.{cash} worth of equipment, and fled on foot towards the railway tracks.",
  ]},
  { sub: 103, head: 1, gravity: 2, sections: [["IPC", "379"]], hot: [6002, 6004, 6006], night: 0.85, mo: [
    "The complainant had secured his {vehicle} ({reg}) with a handle lock outside his PG accommodation near {lm}. Between {time} and 6 AM unknown persons removed the vehicle. Scratch marks suggesting a master key were found where it stood.",
    "A {vehicle} bearing registration {reg} left in the paid parking area of {lm} was found missing when the complainant returned from night shift. The parking attendant noticed two strangers loitering near the two-wheeler section around midnight.",
    "The complainant parked his {vehicle} ({reg}) outside a wedding hall near {lm}. CCTV of a neighbouring shop shows two persons pushing the vehicle away at {time} without starting the engine.",
    "The complainant's {vehicle} ({reg}) was stolen from the basement parking of his apartment near {lm}. The security guard on duty reported dozing off between {time} and 4 AM.",
  ]},
  { sub: 104, head: 1, gravity: 2, sections: [["IPC", "454"], ["IPC", "380"]], hot: [6003, 6004], night: 0.75, mo: [
    "During the family's absence for a village function, unknown persons scaled the compound wall of the house near {lm}, broke the kitchen window grill and committed theft of {grams} grams of gold ornaments and Rs.{cash} kept in the bedroom almirah.",
    "The complainant returned from a two-day trip to find the main door lock of his flat near {lm} broken. Gold ornaments, a laptop and Rs.{cash} cash were stolen. Neighbours heard a vehicle around 2 AM but assumed it was a resident.",
    "Unknown accused broke the rear grill of the house near {lm} while the occupants were asleep in the front room and decamped with cash Rs.{cash} and gold ornaments from the puja room.",
  ]},
  { sub: 201, head: 2, gravity: 2, sections: [["IPC", "323"], ["IPC", "324"]], hot: [6005, 6009], night: 0.6, mo: [
    "Following an argument about {reason}, the accused, who is known to the complainant, abused him in filthy language near {lm} and assaulted him with a cricket stump causing injury to his left forearm.",
    "A quarrel over {reason} between two neighbours near {lm} escalated when the accused threw a stone hitting the complainant on the forehead, causing a bleeding injury. Locals separated the two.",
  ]},
  { sub: 202, head: 2, gravity: 1, sections: [["IPC", "302"]], hot: [6006, 6008], night: 0.8, mo: [
    "The deceased was found with fatal stab injuries near {lm}. Investigation revealed a dispute over {reason} with the accused, who absconded after the incident.",
  ]},
  { sub: 301, head: 3, gravity: 2, sections: [["IPC", "420"], ["ITACT", "66D"]], hot: [6002, 6008], night: 0.2, mo: [
    "The complainant received a WhatsApp message from a number displaying his relative's photo requesting urgent money for a hospital emergency; believing it genuine he transferred Rs.{cash} by UPI, after which the number became unreachable.",
    "A caller claiming to be from the electricity board threatened disconnection over an unpaid bill and made the complainant install a screen-sharing app, following which Rs.{cash} was withdrawn from his bank account in three transactions.",
    "The complainant, searching online for a courier helpline, called a number shown in a search result; the fraudster made him pay a Rs.10 'verification fee' and subsequently siphoned Rs.{cash} using the captured card details.",
    "The complainant was lured through a fake online part-time job offer requiring an upfront 'registration fee', and was progressively cheated of Rs.{cash} across several transactions before the recruiter went silent.",
  ]},
  { sub: 401, head: 4, gravity: 2, sections: [["IPC", "354"], ["IPC", "509"]], hot: [6003, 6010], night: 0.5, mo: [
    "The complainant, a college student, states that the accused has been following her from the bus stop near {lm} for the past week, passing objectionable comments despite her warnings, and today attempted to grab her hand.",
    "While the complainant was waiting at the bus stop near {lm} at {time}, the accused misbehaved with her and fled when passersby intervened.",
  ]},
];

const vehicles = ["Honda Activa scooter", "Hero Splendor Plus motorcycle", "Bajaj Pulsar 150", "Ola S1 electric scooter", "Honda Shine motorcycle", "TVS XL moped", "Royal Enfield Classic", "TVS Jupiter scooter"];
const reasons = ["water sharing", "a cricket bet", "an old loan of Rs.5000", "parking in front of the gate", "loud music at night", "a boundary wall dispute", "unpaid rent"];
const reg = () => `KA-${String(ri(1, 65)).padStart(2, "0")}-${String.fromCharCode(65 + ri(0, 25))}${String.fromCharCode(65 + ri(0, 25))}-${ri(1000, 9999)}`;

const PID = process.env.CATALYST_PROJECT_ID, ORG = process.env.CATALYST_ORG;
let tok = null, tokExp = 0;
async function token() {
  if (tok && Date.now() < tokExp - 120000) return tok;
  const p = new URLSearchParams({ grant_type: "refresh_token", client_id: process.env.ZOHO_CLIENT_ID, client_secret: process.env.ZOHO_CLIENT_SECRET, refresh_token: process.env.ZOHO_REFRESH_TOKEN });
  const r = await (await fetch(`https://accounts.zoho.in/oauth/v2/token?${p}`, { method: "POST" })).json();
  tok = r.access_token;
  tokExp = Date.now() + (r.expires_in || 3600) * 1000;
  return tok;
}
async function insert(table, rows, retry = 0) {
  for (let i = 0; i < rows.length; i += 100) {
    const batch = rows.slice(i, i + 100);
    let res, j;
    try {
      res = await fetch(`https://api.catalyst.zoho.in/baas/v1/project/${PID}/table/${table}/row`, {
        method: "POST",
        headers: { "Content-Type": "application/json", "CATALYST-ORG": ORG, Authorization: `Zoho-oauthtoken ${await token()}` },
        body: JSON.stringify(batch),
      });
      j = await res.json();
    } catch (e) {
      if (retry < 3) { await new Promise((r) => setTimeout(r, 1500)); return insert(table, rows.slice(i), retry + 1); }
      throw e;
    }
    if (j.status !== "success") throw new Error(table + ": " + JSON.stringify(j).slice(0, 200));
    process.stdout.write(`\r  ${table}: ${Math.min(i + 100, rows.length)}/${rows.length}`);
  }
  console.log(`\r✔ ${table}: +${rows.length}                    `);
}

const fmt = (d) => d.toISOString().slice(0, 19).replace("T", " ");
const CHECK = ["Scene of Crime Visit", "Witness Statements", "CCTV Footage Collection", "Mobile Tower Dump (CDR)", "Forensic / FSL Report", "Accused Interrogation", "Bank / Financial Records", "Seizure Mahazar"];

const COUNT = Number(process.argv[2]) || 10000;
const START_ID = 20000; // well clear of base(2000s) + variety(5000s) ranges

(async () => {
  console.log(`Generating ${COUNT} additional FIRs (IDs ${START_ID}+)...`);
  const BATCH = 1000; // flush to API every BATCH cases to bound memory + limit token lifetime risk
  let caseId = START_ID;
  let compId = START_ID, vicId = START_ID, accId = START_ID, chkId = START_ID;
  const serial = {};
  let totalAcc = 0, totalChk = 0, totalAct = 0;

  for (let batchStart = 0; batchStart < COUNT; batchStart += BATCH) {
    const n = Math.min(BATCH, COUNT - batchStart);
    const caseRows = [], compRows = [], vicRows = [], accRows = [], actRows = [], chkRows = [];

    for (let i = 0; i < n; i++) {
      caseId++;
      const ct = pick(crimeTypes);
      const st = stations.find((s) => s.id === (chance(0.6) ? pick(ct.hot) : pick(stations).id)) || stations[0];
      const daysAgo = ri(0, 1095); // 3-year spread for a richer trend line
      const hour = chance(ct.night) ? pick([20, 21, 22, 23, 0, 1]) : ri(8, 19);
      const inc = new Date(Date.UTC(2026, 6, 15) - daysAgo * 86400000);
      inc.setUTCHours(hour, ri(0, 59), 0, 0);
      const rep = new Date(inc.getTime() + ri(2, 20) * 3600000);
      const year = rep.getUTCFullYear();
      const key = `${st.id}|${year}`;
      serial[key] = (serial[key] || 0) + 1;
      const ser = String(20000 + serial[key]).padStart(5, "0");
      const crimeNo = `1${st.d}${String(st.id).padStart(4, "0")}${year}${ser}`;
      const age = ri(19, 68);
      const timeStr = `${inc.getUTCHours() % 12 || 12}:${String(inc.getUTCMinutes()).padStart(2, "0")} ${inc.getUTCHours() >= 12 ? "PM" : "AM"}`;
      const gang = gangByCrime[ct.sub];
      const brief = pick(ct.mo)
        .replaceAll("{lm}", pick(st.lm)).replaceAll("{time}", timeStr).replaceAll("{age}", String(age))
        .replaceAll("{grams}", String(ri(8, 70))).replaceAll("{cash}", String(ri(2, 180) * 1000))
        .replaceAll("{vehicle}", pick(vehicles)).replaceAll("{reg}", reg()).replaceAll("{n}", String(ri(2, 4)))
        .replaceAll("{reason}", pick(reasons))
        .replaceAll("{alias}", gang ? pick(gang).split("alias ").pop() : "Anna");

      const statusId = daysAgo > 350 ? pick([2, 3, 4, 1]) : pick([1, 1, 1, 2, 4]);
      caseRows.push({
        CaseMasterID: caseId, CrimeNo: crimeNo, CaseNo: `${year}${ser}`,
        CrimeRegisteredDate: rep.toISOString().slice(0, 10),
        PolicePersonID: 9001, PoliceStationID: st.id, CaseCategoryID: 1,
        GravityOffenceID: ct.gravity, CrimeMajorHeadID: ct.head, CrimeMinorHeadID: ct.sub,
        CaseStatusID: statusId, CourtID: st.d === 4401 ? 1 : st.d === 4402 ? 2 : 3,
        IncidentFromDate: fmt(inc), IncidentToDate: fmt(new Date(inc.getTime() + ri(10, 80) * 60000)),
        InfoReceivedPSDate: fmt(rep),
        latitude: +(st.lat + (rand() - 0.5) * 0.03).toFixed(6),
        longitude: +(st.lng + (rand() - 0.5) * 0.03).toFixed(6),
        BriefFacts: brief,
      });

      const female = ct.sub === 101 || ct.sub === 401 || chance(0.3);
      compId++; vicId++;
      const name = pick(namePool);
      compRows.push({ ComplainantID: compId, CaseMasterID: caseId, ComplainantName: name, AgeYear: age, OccupationID: ri(1, 7), ReligionID: 0, CasteID: 0, GenderID: female ? 2 : 1 });
      vicRows.push({ VictimMasterID: vicId, CaseMasterID: caseId, VictimName: name, AgeYear: age, GenderID: female ? 2 : 1, VictimPolice: "0" });

      let ord = 0;
      for (const [a, s] of ct.sections) { ord++; actRows.push({ CaseMasterID: caseId, ActID: a, SectionID: s, ActOrderID: 1, SectionOrderID: ord }); }

      if (statusId !== 4 && chance(0.55)) {
        const offenders = gang && chance(0.4) ? [pick(gang)] : [pick(namePool)];
        offenders.forEach((nm, idx) => {
          accId++;
          accRows.push({ AccusedMasterID: accId, CaseMasterID: caseId, AccusedName: nm, AgeYear: ri(19, 45), GenderID: 1, PersonID: `A${idx + 1}` });
        });
      }

      for (const step of CHECK) {
        if (step === "Bank / Financial Records" && ct.sub !== 301 && ct.sub !== 102) continue;
        if (step === "Forensic / FSL Report" && ct.gravity !== 1 && ct.sub !== 104) continue;
        chkId++;
        const done = statusId >= 2 ? chance(0.9) : chance(0.5);
        chkRows.push({
          ChecklistID: chkId, CaseMasterID: caseId, StepName: step, IsCompleted: done,
          ...(done ? { CompletedDate: new Date(rep.getTime() + ri(1, 40) * 86400000).toISOString().slice(0, 10) } : {}),
        });
      }
    }

    console.log(`\n--- batch ${batchStart}-${batchStart + n} ---`);
    await insert("CaseMaster", caseRows);
    await insert("ComplainantDetails", compRows);
    await insert("Victim", vicRows);
    if (accRows.length) await insert("Accused", accRows);
    await insert("ActSectionAssociation", actRows);
    await insert("InvestigationChecklist", chkRows);
    totalAcc += accRows.length; totalChk += chkRows.length; totalAct += actRows.length;
  }

  console.log(`\nDone: +${COUNT} cases, +${totalAcc} accused, +${totalChk} checklist rows, +${totalAct} sections. IDs ${START_ID + 1}-${caseId}.`);
})();
