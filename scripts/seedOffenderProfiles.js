/**
 * Seeds OffenderProfile rows for every accused name that appears in >=2 cases
 * (repeat offenders / gang members already planted in the dataset).
 * Run AFTER the OffenderProfile table + columns exist.
 *   export $(grep -v '^#' .env | xargs)
 *   node scripts/seedOffenderProfiles.js
 */
let _seed = 271828;
const rand = () => ((_seed = (_seed * 1103515245 + 12345) % 2147483648), _seed / 2147483648);
const ri = (a, b) => Math.floor(rand() * (b - a + 1)) + a;
const pick = (x) => x[Math.floor(rand() * x.length)];

const PID = process.env.CATALYST_PROJECT_ID, ORG = process.env.CATALYST_ORG;
let tok = null;
async function token() {
  if (tok) return tok;
  const p = new URLSearchParams({ grant_type: "refresh_token", client_id: process.env.ZOHO_CLIENT_ID, client_secret: process.env.ZOHO_CLIENT_SECRET, refresh_token: process.env.ZOHO_REFRESH_TOKEN });
  tok = (await (await fetch(`https://accounts.zoho.in/oauth/v2/token?${p}`, { method: "POST" })).json()).access_token;
  return tok;
}
async function api(method, path, body) {
  const res = await fetch(`https://api.catalyst.zoho.in/baas/v1/project/${PID}${path}`, {
    method, headers: { "Content-Type": "application/json", "CATALYST-ORG": ORG, Authorization: `Zoho-oauthtoken ${await token()}` },
    body: body ? JSON.stringify(body) : undefined,
  });
  const j = await res.json();
  if (j.status !== "success") throw new Error(`${method} ${path}: ${JSON.stringify(j).slice(0, 300)}`);
  return j.data;
}
async function allRows(table, cols) {
  const out = [];
  let more = true, next = null;
  while (more) {
    const url = `/table/${table}/row?max_rows=300${next ? `&next_token=${next}` : ""}`;
    const res = await fetch(`https://api.catalyst.zoho.in/baas/v1/project/${PID}${url}`, {
      headers: { Authorization: `Zoho-oauthtoken ${await token()}`, "CATALYST-ORG": ORG },
    });
    const j = await res.json();
    if (j.status !== "success") throw new Error(JSON.stringify(j).slice(0, 200));
    out.push(...j.data);
    more = !!j.more_records;
    next = j.next_token;
  }
  return out;
}

const localities = ["Rajajinagar 2nd Block", "Whitefield Kadugodi", "Jayanagar 9th Block", "Koramangala 5th Block", "Yeshwanthpur Sanjaynagar", "KR Puram Ramamurthy Nagar", "Vijayanagar Attiguppe", "Electronic City Neeladri", "Mysuru Kuvempunagar", "Mangaluru Bejai"];
const builds = ["Lean", "Medium", "Stout", "Athletic"];
const marks = ["Scar above left eyebrow", "Mole on right cheek", "Tattoo on left forearm", "Burn mark on right hand", "None recorded", "Scar on chin", "Tattoo on neck"];
const colors = ["#3987e5", "#e66767", "#199e70", "#c98500", "#9085e9", "#d95926"];

(async () => {
  console.log("Fetching Accused rows to find repeat offenders...");
  const accused = await allRows("Accused");
  const counts = new Map();
  for (const a of accused) counts.set(a.AccusedName, (counts.get(a.AccusedName) || 0) + 1);
  const repeat = [...counts.entries()].filter(([, n]) => n >= 2).sort((a, b) => b[1] - a[1]);
  console.log(`Found ${repeat.length} repeat offenders (>=2 cases). Building profiles...`);

  const rows = [];
  let pid = 1000;
  for (const [name, caseCount] of repeat) {
    pid++;
    const isGang = /alias/i.test(name);
    const riskScore = Math.min(97, 40 + caseCount * 8 + (isGang ? 12 : 0) + ri(-5, 5));
    const reasons = [`${caseCount} linked case${caseCount > 1 ? "s" : ""} in the FIR database`];
    if (isGang) reasons.push("Known gang association (shared modus operandi with associates)");
    if (caseCount >= 5) reasons.push("High case frequency indicates active/serial offender pattern");
    reasons.push("Recent activity within the last 12 months");

    rows.push({
      OffenderProfileID: pid,
      Name: name.split(" alias ")[0],
      Alias: (name.match(/alias (.+)/) || [, ""])[1],
      DOB: `19${ri(75, 2004 - 1975 < 0 ? 99 : 99)}`.slice(0, 4) + `-0${ri(1, 9)}-1${ri(0, 9)}`,
      Age: ri(22, 48),
      Gender: "M",
      MaritalStatus: pick(["Married", "Unmarried", "Married", "Divorced"]),
      Address: `${pick(localities)}, Bengaluru`,
      PhoneNumber: `9${ri(400000000, 899999999)}`,
      PrahariID: `PID-KA-${String(pid).padStart(6, "0")}`,
      Height: `${ri(155, 182)} cm`,
      Build: pick(builds),
      IdentificationMarks: pick(marks),
      VehicleNumber: `KA-${String(ri(1, 65)).padStart(2, "0")}-${String.fromCharCode(65 + ri(0, 25))}${String.fromCharCode(65 + ri(0, 25))}-${ri(1000, 9999)}`,
      RiskScore: riskScore,
      RiskReasonsJSON: JSON.stringify(reasons),
      PhotoColor: pick(colors),
    });
  }

  for (let i = 0; i < rows.length; i += 100) {
    await api("POST", "/table/OffenderProfile/row", rows.slice(i, i + 100));
    console.log(`  inserted ${Math.min(i + 100, rows.length)}/${rows.length}`);
  }
  console.log(`\nDone: ${rows.length} offender profiles seeded.`);
})();
