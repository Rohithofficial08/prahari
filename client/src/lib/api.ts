// PRAHARI frontend API client.
// Local dev: run the mock/local API or `catalyst serve` and set NEXT_PUBLIC_API_BASE.
export const API_BASE =
  process.env.NEXT_PUBLIC_API_BASE || "http://localhost:3000/server/prahari_api";

async function req(path: string, init?: RequestInit) {
  const res = await fetch(`${API_BASE}${path}`, {
    ...init,
    headers: { "Content-Type": "application/json", ...(init?.headers || {}) },
  });
  if (!res.ok) throw new Error(`${path} -> ${res.status}: ${(await res.text()).slice(0, 200)}`);
  return res.json();
}

export const api = {
  meta: () => req("/meta"),
  cases: (params = "") => req(`/cases?limit=200${params}`),
  caseDetail: (id: number | string) => req(`/cases/${id}`),
  copilot: (caseId: number | string, lang: string = "en") =>
    req("/copilot", { method: "POST", body: JSON.stringify({ caseId, lang }) }),
  chat: (query: string, history: unknown[], lang: string = "en") =>
    req("/chat", { method: "POST", body: JSON.stringify({ query, history, lang }) }),
  graph: () => req("/graph?minCases=2"),
  heatmap: () => req("/heatmap"),
  stats: (params = "") => req(`/stats${params}`),
  offender: (name: string) => req(`/offender?name=${encodeURIComponent(name)}`),
  offenders: () => req("/offenders"),
  // record editing
  updateBrief: (caseId: number | string, text: string) =>
    req(`/cases/${caseId}/brief`, { method: "PUT", body: JSON.stringify({ BriefFacts: text }) }),
  addRow: (kind: "checklist" | "accused" | "victims", row: Record<string, unknown>) =>
    req(`/edit/${kind}`, { method: "POST", body: JSON.stringify(row) }),
  updateRow: (kind: "checklist" | "accused" | "victims", rowid: string, updates: Record<string, unknown>) =>
    req(`/edit/${kind}/${rowid}`, { method: "PUT", body: JSON.stringify(updates) }),
  deleteRow: (kind: "checklist" | "accused" | "victims", rowid: string) =>
    req(`/edit/${kind}/${rowid}`, { method: "DELETE" }),
};

// ---- static-hosting-safe URLs (Catalyst serves only real files: /case.html, not /case) ----
const STATIC_HOST = !!process.env.NEXT_PUBLIC_BASE_PATH;
export const navUrl = (p: string) => (STATIC_HOST ? (p === "/" ? "/index.html" : `${p}.html`) : p);
export const caseUrl = (id: number | string) => (STATIC_HOST ? `/case.html?id=${id}` : `/case?id=${id}`);

// ---- shared display helpers ----
export type Dict = Record<string, unknown> & { [k: string]: any };

export function indexBy<T extends Dict>(rows: T[], key: string): Map<number, T> {
  const m = new Map<number, T>();
  for (const r of rows || []) m.set(Number(r[key]), r);
  return m;
}

export const STATUS_COLORS: Record<string, string> = {
  "Under Investigation": "#c98500",
  "Charge Sheeted": "#0ca30c",
  Closed: "#898781",
  Undetected: "#e66767",
};
