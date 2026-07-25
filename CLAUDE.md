# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

## What this is

PRAHARI — an AI Investigation Co-pilot for Karnataka State Police, built for a Zoho Catalyst hackathon (see `ideaReadme.md` for the full vision; only a subset is being built). Everything runs against a **live Catalyst project** ("PRAHARI", project id `48036000000027001`, org `60074831331`, **India DC** — all URLs are `*.zoho.in`). Live app: `https://prahari-60074831331.development.catalystserverless.in/app/index.html`.

The dataset is **synthetic** (no real data was provided) but mirrors the official KSP FIR schema PDF exactly — table/column names must stay faithful to it (`docs/datastore-schema.md`). Repeat offenders and gangs are deliberately planted in the seed data so the graph/similar-case/offender-profile demos work. Dataset is ~10,400+ FIRs (300 original + 120 variety-template + 10,000 scaled-up via `scripts/generateScale.js`).

## Layout

- `functions/prahari_api/` — the whole backend: one Catalyst Advanced I/O (Express) function. Routes: `/cases`, `/cases/:id`, `/copilot` ⭐, `/chat`, `/graph`, `/heatmap`, `/meta`, `/stats`, `/offender`, `/audit`, `/whoami`, `/edit/:kind` (CRUD), `/cases/:id/brief` (PUT). Uses `zcatalyst-sdk-node` + ZCQL when deployed.
  - `lib/glm.js` — QuickML GLM-4.7-Flash client. Model name is `crm-di-glm47b_30b_it`; response shape is `{response, tool_calls, usage}` (NOT OpenAI-style). Auth = Zoho Self Client refresh-token flow against `accounts.zoho.in`. Exports `withTimeout()` for racing slow GLM calls against a deadline with a graceful fallback.
  - `lib/similarity.js` — explainable similar-case scoring (TF-IDF cosine over BriefFacts + crime-type/geo/time/shared-accused bonuses). Every score carries human-readable `reasons[]` — keep it that way; explainability is a core requirement.
- `client/` — Next.js 14 app router frontend, all pages `"use client"`, fully static export (`output: "export"` in `next.config.mjs`, no dynamic routes — case detail is `/case?id=N` by design). Pages: `/` (dashboard), `/case`, `/search` (chat + voice), `/graph`, `/map`, `/accused` (offender profile).
  - `src/components/theme.tsx` — dark/light theme context with two full validated palettes (not an inverted hack); toggle lives in `Sidebar.tsx`.
  - `src/components/lang.tsx` — English/Kannada UI dictionary + `useLang()`. AI-generated content (co-pilot, chat) is translated by GLM itself, not the dictionary — see Gotchas.
  - `public/login.html`, `public/logout.html`, `public/postlogin.html` — Catalyst embedded-auth pages (plain HTML, outside the Next app, since the SDK needs a real `<script>` tag context). `public/client-package.json` sets `homepage`/`login_redirect` for Catalyst web hosting.
  - `src/lib/api.ts` — API client; `navUrl()`/`caseUrl()` exist because Catalyst static hosting only serves real files (`/case.html?id=N`), not extensionless Next routes — **always use these helpers for internal links/redirects, never a raw path**.
- `scripts/generateSeedData.js` — original 300-case deterministic generator → `seed-output/*.csv` + `all.json`.
- `scripts/generateScale.js [count]` — scale-up generator (default 10,000), token-refresh-safe for long runs, inserts directly via REST (IDs 20000+).
- `scripts/addVarietyData.js` — 120-case variety pass with distinct narrative templates (IDs 5000+).
- `scripts/setupDatastore.js` — creates columns / bulk-inserts rows via Catalyst REST (`--tables | --columns | --data`, no flag = both). Table *creation* via `POST /table` reliably fails (400) — tables must be made empty in the console UI first, then this script adds all columns via `POST /table/{name}/column` (array body).
- `scripts/seedOffenderProfiles.js` — seeds `OffenderProfile` rows for every accused name appearing in ≥2 cases (run after the table exists).
- `scripts/testCopilot.js` — end-to-end smoke test of the co-pilot pipeline (Data Store REST → gaps → similarity → GLM). Run this to verify the AI layer.
- `.env` — real credentials (Zoho client id/secret/refresh token, project/org ids). Loaded manually: `export $(grep -v '^#' .env | xargs)`.

## Commands

```bash
# frontend
cd client && npm run build      # typecheck + static export to client/out
cd client && npm run dev        # dev server (needs API running; set NEXT_PUBLIC_API_BASE)

# deploy (from repo root, after catalyst login)
catalyst deploy                       # both function + client
catalyst deploy --only functions      # backend only (fast iteration)
catalyst deploy --only client         # frontend only

# data / AI smoke tests (need .env exported first)
node scripts/testCopilot.js [caseId]
node scripts/generateScale.js 10000   # long-running bulk insert, safe to background
node scripts/setupDatastore.js --columns   # add missing columns to existing empty tables
```

Catalyst CLI v1.26+ is installed. ZCQL is SELECT-only; there are no CLI commands for Data Store tables (create empty tables in the console, script the rest).

## Gotchas

- **ZCQL has no `LIKE`/`CONTAINS`** — a `WHERE col LIKE '%x%'` clause silently returns zero rows (no error). Text search is done by fetching a bounded superset (`zcqlPaged`, capped) and substring-matching in JS. Don't reintroduce LIKE.
- **ZCQL caps every query at 300 rows and ignores column aliases on aggregates** (`SELECT COUNT(x) as cnt` returns the row keyed as `"COUNT(x)"`, not `cnt`) — `zcqlPaged()` pages with LIMIT/OFFSET past 300; `/stats` reads the raw aggregate key via `Object.values(row)[0]`.
- **Writes need admin scope.** Signed-in app users (via Catalyst Auth) can read tables but not write them — every insert/update/delete in `index.js` uses `cappAdmin()` (`catalyst.initialize(req, {scope: "admin"})`), never `capp()`. The API is the sole write gatekeeper; officers never get raw table access.
- **GLM Kannada output is unreliably slow and prone to truncation.** Reasoning-from-scratch in Kannada risks the function's execution ceiling (~30s). The working pattern: reason in English first (retry once with a shorter/cheaper prompt if the JSON is truncated — output length varies run to run even at the same token budget), then run a *second, slim* translation-only call (headline strings only, not the full evidence bullets) raced against an internal timeout via `withTimeout()`. Don't try to make the primary reasoning call output Kannada directly.
- Reserved env var names: `CATALYST_*` prefixes are reserved on deployed functions — use `ZC_PROJECT_ID`/`ZC_ORG` (see `lib/glm.js`), not `CATALYST_PROJECT_ID`/`CATALYST_ORG`, inside deployed code.
- Zoho OAuth scopes are picky: rows scope is `ZohoCatalyst.tables.rows.ALL`; columns scope is `ZohoCatalyst.tables.columns.ALL`; `fullaccess.ALL` does NOT cover Data Store table/column-creation APIs.
- QuickML GLM rejects requests without the exact `model` value (`crm-di-glm47b_30b_it`); errors like `LESS_THAN_MIN_OCCURANCE`/`PATTERN_NOT_MATCHED` mean a request body-shape problem, not auth.
- Data Store rows: every table also has auto `ROWID`; our own IDs (`CaseMasterID` etc.) are plain int columns joined in ZCQL (no FK joins — do two queries instead, see `accusedNameMap()`).
- Boolean seed values are 0/1 in CSVs; insert scripts convert them to true/false, and empty strings (e.g. blank dates) must be omitted, not sent.
- Caste/Religion tables exist only for schema fidelity (single "Not Recorded" row); no AI feature may read them — this is a stated bias safeguard in the pitch. The offender ID field is deliberately named **"PRAHARI ID"**, not Aadhaar — don't model India's national ID system in this app.
- The co-pilot endpoint must degrade gracefully: if the GLM call fails it still returns rule-based gaps/similar-cases/repeat-offender output with an `aiError` field, and every run (success or not) writes to `CopilotAuditLog` via `cappAdmin`.
- Static hosting quirk: Catalyst serves `/app/case.html?id=N`, not `/app/case?id=N` or bare `/app`. Raw `window.location.href` navigation (command palette, logout) must prepend `NEXT_PUBLIC_BASE_PATH` manually — Next's `<Link>` does this automatically but bypassed navigation doesn't. `not-found.tsx` redirects any 404 back into a real page.
