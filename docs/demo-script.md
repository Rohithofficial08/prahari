# PRAHARI — 3-Minute Demo Script (rehearse this exactly)

## Before you go on stage (T-minus 5 min, non-negotiable)
1. Open `https://prahari-60074831331.development.catalystserverless.in/app/index.html` in **Chrome**, hard-refresh.
2. Open case **2110** (Ctrl+K → type `2110` → Enter), click **Analyze case**, wait for it to finish. This warms GLM — your on-stage run will be fast.
3. Go back to Dashboard. Set theme to **dark** (reads better on projectors).
4. Test the mic once on Ask PRAHARI (browser will ask permission — grant it now, not on stage).
5. Close every other tab. Full-screen the browser (F11).

---

## The script (2:50, leaves 10s buffer)

### 0:00 — Open (Dashboard on screen)
> "Every police system today is a filing cabinet — it answers questions only after an investigator asks. **PRAHARI is an investigation co-pilot: it reasons over every case continuously and tells the officer what to do next — with evidence.** Built entirely on Zoho Catalyst."

*Point at the red strip:* 
> "Before I click anything — PRAHARI has already detected an organized series operating across multiple police jurisdictions. No one asked it to."

### 0:30 — The money moment (co-pilot)
Press **Ctrl+K**, type `2110`, Enter. *(Say: "any officer, any case, two keystrokes.")*
Click **Analyze case**.
> "A stolen Royal Enfield. Watch what a senior detective would see: the investigation is only 50% complete — CCTV, tower dump, interrogation still pending. It has linked five similar thefts — **across different police stations** — same MO, same time window. And it flags that the accused, 'Spanner', has five prior cases."

*Point at one recommendation's "because" lines:* 
> "Every recommendation cites its evidence. **No black box.** And—" *point at green audit line* "—every AI output is written to an immutable audit log with the officer's identity. Accountability is built in, and caste and religion are structurally excluded from all reasoning."

Click **Brief** → the print dialog shows the formal PDF:
> "One click — a court-ready investigation brief." *(Cancel the dialog.)*

### 1:40 — Conversational intelligence
Go to **Ask PRAHARI**. Click the **mic**, say clearly: *"Find robberies near Rajajinagar."*
> "Plain speech, no forms."
Then **type**: `now show only repeat offenders` 
> "It keeps context — like talking to a colleague, not a database."

### 2:10 — The intelligence layer
Go to **Network Graph**, hover the biggest red node:
> "Repeat offenders and gangs, discovered automatically from FIR data. Hover isolates a network; this cluster spans three stations — that's a gang no single station could see."

Go to **Dashboard**, scroll to **Crime Pulse**:
> "And it's predictive: this is when crime actually happens, by day and hour. Filter to one station—" *pick Rajajinagar PS* "—and PRAHARI tells that SHO exactly when to deploy patrols. Reactive policing becomes anticipatory."

### 2:45 — Close
> "Data Store, serverless Functions, QuickML's GLM model, Auth, web hosting — 100% Catalyst, live right now, 420 FIRs. PRAHARI doesn't replace the investigator. It makes every investigator senior. Thank you."

---

## Judge Q&A cheat sheet

**"Is the data real?"** → "Synthetic, deliberately — no real FIR data should ever be in a hackathon. But it's schema-exact to the official KSP FIR database design, so it deploys onto real data with zero remapping. We planted repeat offenders and gangs to prove the detection works — and it found them."

**"Where's the ML? Is similarity just keyword matching?"** → "Deliberate two-layer design: retrieval is deterministic and explainable — TF-IDF over FIR narratives plus geographic, temporal and shared-accused signals — because ranking suspects must never be a black box. The *reasoning* layer is generative: GLM-4.7-Flash on Catalyst QuickML. Explainable retrieval, generative reasoning, logged output."

**"How is this different from a dashboard?"** → "A dashboard answers questions. PRAHARI asks them first — missing CCTV, unquestioned associates, cross-station series — before the officer knows to look."

**"What about bias?"** → "Caste and religion tables exist for schema fidelity but hold no data and no AI code path reads them — structural, not policy. Plus full audit trail per recommendation."

**"Scale?"** → "Serverless functions scale horizontally; Data Store is managed; similarity is O(candidates) per case scoped by crime head. For state scale you'd add embedding search — the retrieval layer is one module, `similarity.js`, swappable."

**"What's not built?"** → Be honest: "Kannada voice, role-based portals, and scheduled early-warning scans via Catalyst Circuits are roadmap. Everything you saw is live."

## Disaster recovery
- Co-pilot slow/fails on stage → the panel still shows gaps/similar/repeat (rule-based) — say "even with the AI degraded, the deterministic layer keeps working — resilience by design" and move on.
- Mic fails → type the query, don't fight it.
- Page 404s → go to `/app/index.html` and continue; never refresh mid-demo on inner pages.
