# PRAHARI — Hackathon Submission Content
### Predictive Risk & Anticipation Hub for AI-Driven Investigation
**Problem Statement: PS1 — Intelligent Conversational AI for KSP Crime Database**

---

## 1. Brief About the Solution

PRAHARI is an **AI Investigation Co-pilot** for the Karnataka State Police — not a chatbot, not a dashboard, but a continuously-reasoning assistant that sits beside every investigator and proactively surfaces what a senior detective would notice: missing evidence, hidden criminal links, and repeat-offender patterns, before anyone asks.

### Opportunities

- **KSP's own crime data is an untapped intelligence asset.** Thousands of FIRs contain hidden patterns — repeat offenders, gang networks, cross-station crime series — invisible to manual review but computable at scale.
- **Investigators lose hours to manual cross-referencing**: checking if a suspect has priors, searching for similar MOs in other stations, tracking investigation completeness — all currently manual, station-siloed, and undiscoverable across jurisdictions.
- **Zoho Catalyst + QuickML removes the infrastructure barrier** — a state police force can deploy a full AI intelligence layer without standing up ML infrastructure, using a platform already available under government/enterprise agreements.
- **Kannada-language support is a genuine gap** in existing law-enforcement tools, which are almost universally English-only, excluding a large share of ground-level officers.

### How different is it from existing ideas?

| Existing crime record systems | PRAHARI |
|---|---|
| Passive record stores — answer only when queried | **Proactive** — surfaces gaps, links, and risks unprompted |
| Keyword/field search only | **Semantic + explainable similarity** (MO, geography, time, shared accused) |
| Single-station view | **Cross-station pattern stitching** — detects series spanning jurisdictions |
| Black-box "AI" scores (if any) | **Every recommendation cites its evidence** — no unexplained black-box output |
| No accountability trail for AI-assisted decisions | **Immutable audit log** of every AI recommendation, tied to officer identity |
| English-only | **English + Kannada**, including voice input |

### How will it solve the problem?

1. Ingests the existing KSP FIR schema **without modification** — schema-exact tables (CaseMaster, Accused, Victim, ArrestSurrender, etc.) mean it deploys onto real data with zero remapping.
2. A **reasoning pipeline** (rule-based gap detection → explainable similarity retrieval → GLM-based synthesis) turns raw records into investigator-ready recommendations in under 15 seconds.
3. A **conversational layer** lets any officer — regardless of technical skill — ask questions in plain English or Kannada, by typing or speaking.
4. **Aggregate intelligence views** (Offender Risk Registry, Crime Pulse, Network Graph) give supervisors and SCRB-level users the pattern-of-patterns view that individual FIRs can never show.

### USP of the Proposed Solution

> **"An experienced senior detective beside every investigator — one who never forgets a case, cites every claim, and is accountable for every word."**

1. ⭐ **Proactive Investigation Co-pilot** — reasons over the full case context unprompted, the core differentiator versus every "search my database" competitor.
2. ⭐ **Explainable-by-construction AI** — similarity scores and risk scores are never opaque numbers; every one carries a human-readable `reasons[]` array.
3. ⭐ **Accountable AI** — every AI action writes to an immutable audit trail tied to the signed-in officer's identity (Catalyst Authentication).
4. ⭐ **Bias-safe by design** — caste/religion fields exist for schema fidelity only; no AI code path reads them, structurally, not by policy.
5. ⭐ **Cross-station pattern stitching** — detects organized crime series invisible to any single station's view.
6. ⭐ **Bilingual, voice-enabled** — English and Kannada, typed or spoken, matching KSP's actual operating language.

---

## 2. List of Features Offered

| # | Feature | Status |
|---|---|---|
| 1 | AI Investigation Co-pilot (proactive gap detection + recommendations) | ✅ Built |
| 2 | Explainable similar-case retrieval (MO + geo + time + shared-accused) | ✅ Built |
| 3 | Conversational crime search (NL → structured query), context-aware follow-ups | ✅ Built |
| 4 | Voice input (Web Speech API, English + Kannada) | ✅ Built |
| 5 | Criminal network graph (auto-detected gangs/repeat offenders) | ✅ Built |
| 6 | Cross-station pattern-stitching alerts | ✅ Built |
| 7 | Offender Risk Registry (aggregate risk scoring, distribution, dossiers) | ✅ Built |
| 8 | Individual offender profile pages (identity, associates, linked cases) | ✅ Built |
| 9 | Live GIS crime heatmap with type/station/year filters | ✅ Built |
| 10 | Crime Pulse — day × hour incident-density forecasting | ✅ Built |
| 11 | AI Case Timeline (incident → report → FIR → steps → arrests) | ✅ Built |
| 12 | Investigation checklist with live completeness scoring | ✅ Built |
| 13 | In-app record editing (brief facts, accused, victims, checklist) — CRUD | ✅ Built |
| 14 | Formal Investigation Brief PDF export | ✅ Built |
| 15 | Immutable AI audit trail | ✅ Built |
| 16 | Officer authentication (Catalyst Auth), identity-linked actions | ✅ Built |
| 17 | English / Kannada bilingual UI + AI-generated content | ✅ Built |
| 18 | Dark/Light theme (validated-contrast dual palette) | ✅ Built |
| 19 | Command palette (⌘K quick search across cases and pages) | ✅ Built |
| 20 | Executive KPI dashboard with trend deltas | ✅ Built |
| 21 | Financial/transaction link analysis | 🔜 Roadmap |
| 22 | Role-based portals (Investigator/SHO/DSP/SCRB) | 🔜 Roadmap |
| 23 | Scheduled early-warning scans (Catalyst Circuits) | 🔜 Roadmap |
| 24 | Handwritten FIR OCR digitization (Zia OCR) | 🔜 Roadmap |

---

## 3. Process Flow / Use-Case Diagram

**Use-case diagram (actors and interactions):**

```mermaid
graph LR
  IO[Investigating Officer]
  SHO[SHO / Supervisor]
  SCRB[SCRB Analyst]

  IO -->|Opens a case| UC1[View Case + Run Co-pilot Analysis]
  IO -->|Asks in English/Kannada, typed or voice| UC2[Conversational Crime Search]
  IO -->|Edits| UC3[Update Brief Facts / Checklist / Accused]
  IO -->|Exports| UC4[Print Investigation Brief PDF]
  SHO -->|Reviews| UC5[Network Graph / Cross-Station Alerts]
  SHO -->|Reviews| UC6[Offender Risk Registry]
  SCRB -->|Monitors| UC7[Executive Dashboard + Crime Pulse]
  SCRB -->|Audits| UC8[AI Audit Trail]

  UC1 --> SYS[PRAHARI Reasoning Engine]
  UC2 --> SYS
  UC5 --> SYS
  UC6 --> SYS
  SYS --> GLM[QuickML GLM-4.7-Flash]
  SYS --> DB[(Catalyst Data Store)]
```

**Process flow (co-pilot request lifecycle):**

```mermaid
sequenceDiagram
  participant O as Officer
  participant UI as PRAHARI Web Client
  participant API as Catalyst Function (prahari_api)
  participant DS as Data Store (ZCQL)
  participant AI as QuickML GLM-4.7-Flash
  participant AL as Audit Log

  O->>UI: Open case / Click "Analyze case"
  UI->>API: POST /copilot {caseId}
  API->>DS: Fetch case, checklist, candidate cases, accused links
  DS-->>API: Rows (gaps, similarity inputs)
  API->>API: Rule-based gap detection + explainable similarity scoring
  API->>AI: Evidence-grounded prompt (case + gaps + similar cases + repeat offenders)
  AI-->>API: Recommendations + risk indicators (evidence-cited)
  API->>AL: Write audit record (officer identity, evidence, output)
  API-->>UI: Score, gaps, similar cases, recommendations, audit ref
  UI-->>O: Rendered Co-pilot panel (with "why" for every claim)
```

---

## 4. Wireframes / Mock Diagrams *(optional — screenshots recommended instead, see §8)*

Key screens already built (use live screenshots rather than wireframes — see the Snapshots section):
Dashboard → Case Detail + Co-pilot panel → Ask PRAHARI (chat) → Network Graph → Crime Map → Offender Risk Registry → Accused Profile.

---

## 5. Architecture Diagram

```mermaid
graph TB
  subgraph Client["Web Client — Next.js 14 (static export)"]
    A1[Dashboard]
    A2[Case + Co-pilot Panel]
    A3[Ask PRAHARI — Chat + Voice]
    A4[Network Graph]
    A5[Crime Map]
    A6[Offender Risk Registry]
  end

  subgraph Auth["Catalyst Authentication"]
    B1[Embedded Sign-in]
  end

  subgraph Function["Catalyst Advanced I/O Function — prahari_api (Node/Express)"]
    C1["/copilot ⭐"]
    C2["/chat"]
    C3["/graph /heatmap /stats"]
    C4["/offender /offenders"]
    C5["/edit/* (CRUD, admin-scoped writes)"]
    C6["/audit /whoami"]
  end

  subgraph Data["Catalyst Data Store — 29+ tables"]
    D1[(CaseMaster, Accused, Victim, ArrestSurrender...)]
    D2[(InvestigationChecklist)]
    D3[(OffenderProfile)]
    D4[(CopilotAuditLog)]
  end

  subgraph AI["Catalyst QuickML"]
    E1[GLM-4.7-Flash — reasoning + NL2Query + translation]
  end

  Client --> Auth
  Client -->|HTTPS| Function
  Function --> Data
  Function --> AI
  Function --> Auth
```

**Design principle carried through the architecture:** the Function is the sole write gatekeeper (officers never get raw table access); every AI call degrades gracefully to rule-based output on failure; every AI action is logged.

---

## 6. Technologies Used

| Layer | Technology |
|---|---|
| Frontend framework | Next.js 14 (App Router), React 18, TypeScript |
| Styling / UI | Tailwind CSS, custom dual-theme design system, Framer Motion (animation), Lucide icons |
| Data visualization | Recharts (charts), Leaflet (GIS map), Cytoscape.js (network graph) |
| Voice | Web Speech API (browser-native STT) |
| Backend runtime | Node.js 18, Express (Catalyst Advanced I/O function) |
| Database access | ZCQL (Zoho Catalyst Query Language), Catalyst Data Store REST API |
| AI / LLM | Zoho Catalyst QuickML — GLM-4.7-Flash (30B MoE, 3B active) |
| Authentication | Zoho Catalyst embedded Authentication |
| Hosting | Zoho Catalyst Web Client Hosting (static), Catalyst Serverless Functions |
| Tooling | Zoho Catalyst CLI, Git |

---

## 7. Catalyst Services Used

| Catalyst Service | Role in PRAHARI |
|---|---|
| **Data Store** | Primary database — 29+ tables mirroring the official KSP FIR schema plus PRAHARI intelligence tables (InvestigationChecklist, OffenderProfile, CopilotAuditLog) |
| **Advanced I/O Functions** | The entire backend API (`prahari_api`) — Express app handling all business logic, reasoning pipeline, and CRUD |
| **QuickML** | GLM-4.7-Flash model serving — investigation recommendations, NL-to-query translation, conversational answers, Kannada translation |
| **Authentication** | Officer sign-in (embedded auth widget), identity propagation into the audit trail |
| **Web Client Hosting** | Serves the static Next.js frontend build |
| **ZCQL** | Query layer for all read operations against Data Store |
| *(Roadmap)* Circuits | Scheduled early-warning scans / periodic pattern re-evaluation |
| *(Roadmap)* Zia OCR | Digitizing handwritten FIR forms into structured records |
| *(Roadmap)* Cron | Scheduled patrol-recommendation refresh, nightly aggregate rebuilds |

---

## 8. Estimated Implementation Cost *(optional)*

Illustrative estimate for a pilot deployment (one district/city, ~6-month build):

| Item | Estimate |
|---|---|
| Development team (4–6 engineers: backend, frontend, ML/prompt, QA) × 5–6 months | ₹18–28 lakh |
| Zoho Catalyst platform (Data Store, Functions, Auth, Hosting) — pay-as-you-go tier | ₹15,000–40,000/month depending on usage |
| QuickML / GLM inference costs | Usage-based; ballpark ₹0.50–2/request at moderate volume |
| UAT, security review, data migration from existing KSP systems | ₹4–8 lakh (one-time) |
| **Total pilot estimate** | **≈ ₹25–40 lakh** for a single-district pilot, scaling sub-linearly per additional district (shared infrastructure) |

*(Numbers are illustrative for a hackathon pitch, not a vendor quote — flag them as such if asked.)*

---

## 9. Snapshots of the Prototype

Recommended screenshots to include (all live, not mockups):
1. **Dashboard** — KPI tiles with 30-day trend, cross-station alert strip, Crime Pulse heatmap
2. **Case Detail + Co-pilot panel** — investigation score ring, evidence-cited recommendations, similar cases with match %
3. **Ask PRAHARI** — a conversational exchange with a follow-up query
4. **Network Graph** — an isolated gang cluster (hover state)
5. **Crime Map** — filtered by crime type
6. **Offender Risk Registry** — distribution chart + high-risk table + dossier panel
7. **Accused Profile page** — full identity + risk reasons + linked cases
8. **Printed Investigation Brief** — the PDF output
9. **Kannada mode** — dashboard or co-pilot panel with the language toggled

*(Live app: `https://prahari-60074831331.development.catalystserverless.in/app/index.html`)*

---

## 10. Prototype Performance Report / Benchmarking

Measured against the live deployed instance (not simulated):

| Metric | Result |
|---|---|
| Dataset scale | 10,420+ FIRs, 29 Data Store tables, faithful to the official KSP schema |
| Co-pilot analysis — DB stage (gap detection + similarity retrieval over candidate pool) | **< 500 ms** consistently, regardless of dataset size (server-side aggregate queries, not full-table fetch) |
| Co-pilot analysis — GLM reasoning stage | **~7–15 s** (English), evidence-cited recommendations + risk indicators |
| Co-pilot analysis — end-to-end (English) | **~9–16 s** total |
| Co-pilot analysis — Kannada (two-stage: reason in English, then translate headline strings) | **~20–30 s** total — engineered specifically to stay inside the platform's execution ceiling |
| Conversational search (NL → filtered results) | **< 2 s** for filter resolution + result set; ~3–5 s including GLM-authored answer |
| Dashboard aggregate stats (COUNT/GROUP BY equivalent over 10,000+ rows) | **< 2 s**, computed server-side — scales independent of dataset size |
| Text search across 10,000+ FIRs (ZCQL has no native LIKE — substring-matched over a bounded superset) | **< 1 s** for a 3,000-row superset scan |
| Frontend bundle size (per route, static export) | 87.5 KB shared + 2–15 KB per route (First Load JS ~90–260 KB) |
| Reliability safeguard | Every AI call has a rule-based fallback; co-pilot never returns empty-handed even if GLM fails |
| Explainability coverage | 100% of similarity scores and risk scores carry human-readable evidence reasons |

**Known engineering constraints (worth stating honestly in Q&A):**
- ZCQL caps a single query at 300 rows and has no `LIKE`/`CONTAINS` operator — handled via pagination and bounded-superset substring matching.
- The serverless function has a hard execution-time ceiling (~30s) — the Kannada translation pipeline was specifically re-architected (English reasoning → slim second-pass translation, timeout-raced) to stay reliably inside it.

---

## 11. Additional Details / Future Development

- **Financial crime & transaction link analysis** — extend the graph model to bank accounts/UPI trails (PS1 §7).
- **Role-based portals** — distinct views for Investigator, SHO, DSP, SCRB Analyst, Administrator, using Catalyst Authentication's role system already wired into the audit trail.
- **Catalyst Circuits** for scheduled early-warning scans (recurring re-evaluation of emerging patterns without a user request).
- **Zia OCR** to digitize handwritten FIRs directly into the schema, closing the "Excel-reliant" gap named in PS2.
- **Hindi, Tamil, Telugu** language expansion, using the same translate-pass architecture proven for Kannada.
- **Socio-economic overlay analytics** (urbanization, migration, seasonal/event correlation) — statistical layer on top of the existing Crime Pulse engine.
- **Embeddings-based semantic search** as an optional upgrade path to the current explainable TF-IDF retrieval, for larger-than-district scale deployments.
