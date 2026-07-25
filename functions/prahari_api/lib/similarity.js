/**
 * Explainable similar-case scoring: lexical TF-IDF cosine over BriefFacts
 * combined with structured bonuses (crime type, geography, time-of-day,
 * shared accused). Every score comes with human-readable reasons —
 * this feeds the "Explainable AI" requirement directly.
 */

const STOP = new Set(
  "the a an of and or to in on at near was were is are by with from for his her their this that unknown accused complainant victim towards about rs before after while when who".split(" ")
);

function tokens(text) {
  return String(text || "")
    .toLowerCase()
    .replace(/[^a-z0-9\s]/g, " ")
    .split(/\s+/)
    .filter((t) => t.length > 2 && !STOP.has(t) && !/^\d+$/.test(t));
}

function tfidfVectors(docs) {
  const df = new Map();
  const tokenized = docs.map((d) => {
    const tf = new Map();
    for (const t of tokens(d)) tf.set(t, (tf.get(t) || 0) + 1);
    for (const t of tf.keys()) df.set(t, (df.get(t) || 0) + 1);
    return tf;
  });
  const N = docs.length;
  return tokenized.map((tf) => {
    const vec = new Map();
    let norm = 0;
    for (const [t, f] of tf) {
      const w = f * Math.log(1 + N / (df.get(t) || 1));
      vec.set(t, w);
      norm += w * w;
    }
    return { vec, norm: Math.sqrt(norm) || 1 };
  });
}

function cosine(a, b) {
  let dot = 0;
  const [small, big] = a.vec.size < b.vec.size ? [a, b] : [b, a];
  for (const [t, w] of small.vec) {
    const w2 = big.vec.get(t);
    if (w2) dot += w * w2;
  }
  return dot / (a.norm * b.norm);
}

function haversineKm(lat1, lng1, lat2, lng2) {
  const R = 6371, toRad = (d) => (d * Math.PI) / 180;
  const dLat = toRad(lat2 - lat1), dLng = toRad(lng2 - lng1);
  const h =
    Math.sin(dLat / 2) ** 2 +
    Math.cos(toRad(lat1)) * Math.cos(toRad(lat2)) * Math.sin(dLng / 2) ** 2;
  return 2 * R * Math.asin(Math.sqrt(h));
}

/**
 * target: case row; candidates: case rows; accusedByCase: Map<CaseMasterID, string[]>
 * Returns top-k [{caseId, score, reasons: [...]}]
 */
function similarCases(target, candidates, accusedByCase, k = 5) {
  const docs = [target, ...candidates].map((c) => c.BriefFacts);
  const vecs = tfidfVectors(docs);
  const tAccused = new Set(accusedByCase.get(target.CaseMasterID) || []);
  const tHour = target.IncidentFromDate ? new Date(target.IncidentFromDate).getHours() : null;

  const scored = candidates.map((c, i) => {
    const reasons = [];
    let score = 0;

    const textSim = cosine(vecs[0], vecs[i + 1]);
    score += textSim * 0.45;
    if (textSim > 0.25) reasons.push(`Similar modus operandi in FIR narrative (${Math.round(textSim * 100)}% text match)`);

    if (c.CrimeMinorHeadID === target.CrimeMinorHeadID) {
      score += 0.2;
      reasons.push("Same crime sub-head");
    } else if (c.CrimeMajorHeadID === target.CrimeMajorHeadID) {
      score += 0.08;
      reasons.push("Same major crime head");
    }

    if (target.latitude && c.latitude) {
      const km = haversineKm(target.latitude, target.longitude, c.latitude, c.longitude);
      if (km < 1) { score += 0.15; reasons.push(`Within ${(km * 1000).toFixed(0)} m of the incident spot`); }
      else if (km < 3) { score += 0.08; reasons.push(`Within ${km.toFixed(1)} km of the incident spot`); }
    }
    if (c.PoliceStationID !== target.PoliceStationID && score > 0.3)
      reasons.push("Cross-station link (different jurisdiction)");

    if (tHour !== null && c.IncidentFromDate) {
      const diff = Math.abs(new Date(c.IncidentFromDate).getHours() - tHour);
      if (Math.min(diff, 24 - diff) <= 2) { score += 0.07; reasons.push("Same time-of-day window"); }
    }

    const shared = (accusedByCase.get(c.CaseMasterID) || []).filter((n) => tAccused.has(n));
    if (shared.length) {
      score += 0.35;
      reasons.push(`Shared accused: ${shared.join(", ")}`);
    }

    return { caseId: c.CaseMasterID, crimeNo: c.CrimeNo, score: +score.toFixed(3), reasons, briefFacts: c.BriefFacts };
  });

  return scored.sort((a, b) => b.score - a.score).slice(0, k).filter((s) => s.score > 0.15);
}

module.exports = { similarCases, haversineKm, tokens };
