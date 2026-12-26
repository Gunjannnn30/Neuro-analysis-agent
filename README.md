# NeuroAnalysis Agent

> Enter symptoms to see possible explanations, urgent warning signs, and medicine-combination risks. An educational **symptom, medicine & image helper** built with **Next.js 15, React 19, TypeScript, Tailwind CSS v4, Recharts, Zod, and Jose** — featuring a **hard 85% confidence ceiling**, **optional session-only Google Gemini AI enhancement**, **14-pair class-aware medicine conflict checking**, **browser-only image quality inspection**, **sliding-window API rate limiting**, **CSP/HSTS security headers**, **SHA-256 LRU/TTL caching**, **7-layer HS256 JWT auth**, and **16-layer prompt-injection & XSS defense**.

**Live Demo:** [https://neuro-analysis-agent.vercel.app](https://neuro-analysis-agent.vercel.app)  
**Repository:** [Gunjannnn30/Neuro-analysis-agent](https://github.com/Gunjannnn30/Neuro-analysis-agent)  
**Test Suite:** Vitest — 53/53 passing (6 test files: clinical accuracy, FAST red-flag wording, 85% cap, drug class aliases, 16-layer security, 7-layer JWT, LRU cache, Gemini model discovery/redaction/fallback, rate limiting)  
**Status:** Production Ready · Live on Vercel · Educational Tool Only (Not a Medical Device)

---

## What changed in the December 2026 interface rebuild

The logic did not change shape; the way it is presented did. Three things were worth the work.

**1. The interface was rebuilt on one design system.** Before, every page was a single narrow column of white cards on a grey background, with the important number (urgency, confidence) sitting at the same visual weight as a helper label. Now there is one ink header, one warm paper body, one teal accent and three status colours used only for urgency: rose for emergency, amber for urgent, teal for routine. Everything else is neutral, so a red band on a results page means something.

- `src/app/globals.css` holds the whole system: colour tokens, type scale, buttons, fields, badges, meters, empty states, print rules.
- The component classes live in `@layer components`, so a Tailwind utility written next to them still wins. That ordering matters: without it, `display: flex` in a component class overrode `hidden` on the mobile nav and the header overflowed a 390px screen.

**2. The assessment page now has a shape.** Age and sex are step 01, the complaint and symptoms are step 02, and medicines, past conditions and vital signs are step 03, collapsed until they are used. Strength is a three-way segmented control instead of a dropdown, because three options should not cost a tap and a list. On a phone the remove button sits in the corner of the symptom row rather than at the end of a stacked column, and the submit button is full width.

**3. The report leads with the answer.** The old report put a chart above the warning signs. The new one puts the urgency band first, then the warning signs, then the ranked causes. Each cause row shows its score against the 85% ceiling and opens into the clues that matched your exact words and the tests a clinician may order. Loading, empty and error states are real states now, not blank space: a skeleton while the engine runs, an explanation when a medicine list is empty, a specific message when the server is unreachable.

### The bug this rebuild surfaced

While testing the new layout, a stroke presentation was scored **Routine**: chief complaint "Sudden weakness on the left side and slurred speech", symptom "Left arm weakness", two hours old.

The cause was a literal string match. The FAST detector looked for `left-sided weakness` and `right-sided weakness`, hyphenated, and nothing else:

```ts
(corpus.includes("left-sided weakness") || corpus.includes("right-sided weakness")) &&
  (corpus.includes("dysarthria") || corpus.includes("slurred") || corpus.includes("aphasia"))
```

Nobody writes that. They write "weakness on the left side", "left arm feels heavy", "can't move my right hand". The detector now matches the parts instead of one phrase: laterality (`left`, `right`, `one-sided`, `hemiparesis`), weakness (`weakness`, `cannot move`, `paralysis`, `droop`), speech (`slurr`, `dysarthria`, `aphasia`, `trouble speaking`) and sudden onset, then requires a plausible FAST combination. Two tests hold it in place: the plain-language stroke case must raise `RF-STROKE` and triage to emergency, and long-standing sensory symptoms must not.

The same pass widened the seizure rule from `seizure` to `seizure`, `seizures`, `convulsion` and `fit`.

### What This App Does (and Does NOT Do)

**How it works:** `1. Describe symptoms` → `2. Review possible causes & urgent signs` → `3. Discuss results with a clinician`

| Tool | What it does |
|------|--------------|
| **Symptom assessment** (`/assess`) | Enter symptoms to see up to 3 possible explanations (capped at 85%), urgency warnings, and medicine-combination risks. |
| **Medicine interaction check** (`/drugs`) | Check whether two or more medicines conflict using drug-family aliases (e.g., SSRIs, NSAIDs, opioids, triptans). |
| **Image quality check** (`/imaging`) | Checks brightness, contrast, sharpness, and left-right balance of a PNG/JPEG/WebP image in your browser — **not** disease detection. |
| **AI enhancement (optional)** (`/settings`) | Optional session-only Google Gemini API key (kept in memory only, never saved to `localStorage`, cookies, or URLs). Without a key, built-in rule-based analysis works completely. |

> **What it does NOT do:** This tool **does not diagnose**, **does not read MRI/CT scans**, and **does not replace a clinician**. Call emergency services immediately for sudden weakness, facial droop, speech trouble, or a seizure.

---

## Table of Contents

1. [Why I Made This Project](#why-i-made-this-project)
2. [Deep Analysis & Upgrades Over Reference (`thc1006/neuro-agent`)](#deep-analysis--upgrades-over-reference)
3. [Key Features at a Glance](#key-features-at-a-glance)
4. [Plain-English Guide: How the App Works](#plain-english-guide-how-the-app-works)
5. [System Architecture](#system-architecture)
6. [Tech Stack Explained in Detail](#tech-stack-explained-in-detail)
7. [Complete Dictionary of Terms & Definitions](#complete-dictionary-of-terms--definitions)
8. [Deep Dive: Security & Safety Engineering](#deep-dive-security--safety-engineering)
9. [Deep Dive: Drug Interaction Engine & Formulary](#deep-dive-drug-interaction-engine--formulary)
10. [API Reference](#api-reference)
11. [Getting Started Locally](#getting-started-locally)
12. [Environment Variables](#environment-variables)
13. [Testing Strategy](#testing-strategy)
14. [Deployment (Vercel)](#deployment-vercel)
15. [Frequently Asked Questions (FAQ)](#frequently-asked-questions-faq)
16. [Honest Limitations & Medical Disclaimer](#honest-limitations--medical-disclaimer)

---

## Why I Made This Project

Most healthcare AI demos fail in one of two ways:

1. **Black-box hype:** A single text box asks an LLM *"What disease does this patient have?"* and prints a confident 99% answer with zero medical safeguards, zero drug-safety checks, zero prompt-injection protection, and zero transparency into *why* the answer was chosen.
2. **Broken or incomplete prototypes:** Many hackathon repositories look impressive on a slide deck but ship hardcoded secrets, unstyled non-English forms, placeholder API responses that say *"Not implemented yet"*, or backends that crash the moment a cloud API key expires.

I built **NeuroAnalysis Agent** to demonstrate what **responsible, transparent, end-to-end AI engineering for clinical decision support** looks like in practice:

- **Never pretend to be certain:** Every diagnosis confidence score and overall weighted confidence is **hard-capped at 85% in code** (not merely mentioned in a footer), forcing human-in-the-loop clinical verification.
- **Safety before AI:** Every untrusted text field is validated with **Zod** and scrubbed through **16 prompt-injection & XSS defense layers** *before* it reaches the reasoning engine or renders in the browser.
- **Real medication safety:** Neurological patients often take multiple interacting drugs (e.g., anticoagulants, antiseizure drugs, triptans, SSRIs, levodopa). Built-in **class-aware drug interaction checking** flags contraindicated and severe pairs automatically.
- **Always works reliably:** Whether a live LLM key (`GEMINI_API_KEY`) is configured or not, the **deterministic neurological reasoning engine** produces reproducible, evidence-backed outputs with zero runtime failures and sub-millisecond cache hits.
- **Built for clarity:** Every page includes plain-English explanations, tooltips, quick-load peer-reviewed demo cases, and an interactive **Glossary** so even non-medical and non-technical visitors can understand every concept immediately.

---

## Deep Analysis & Upgrades Over Reference

This project was inspired by a deep code audit of [`thc1006/neuro-agent`](https://github.com/thc1006/neuro-agent) (AWS AI Agent Global Hackathon 2025). Reading every core file in its backend and frontend revealed several concrete engineering gaps that **NeuroAnalysis Agent** directly resolves:

| Area | Finding in Reference Repo (`thc1006/neuro-agent`) | How NeuroAnalysis Agent Fixes / Upgrades It |
|------|---------------------------------------------------|----------------------------------------------|
| **UI & Usability** | Basic MUI forms hardcoded in Traditional Chinese; no demo case loader, no drug checker UI, no imaging inspector, no security sandbox. | Clean, responsive, English-first clinical editorial UI across **6 dedicated pages** with one-click peer-reviewed demo loaders, Recharts visualizations, print/JSON export, and plain-English hints. |
| **Hardcoded Secrets** | README included a hardcoded JWT secret key; `ALLOWED_ORIGINS` was computed then ignored by `allow_origins=["*"]`. | Zero secrets in Git or docs. Runtime secret loads from `JWT_SECRET_KEY` env or falls back to a cryptographically random 32-byte ephemeral key (`crypto.randomBytes(32)`). |
| **Confidence Cap** | README promised confidence capped at 85%, but `neuro_agent.py` allowed up to `1.0` (100%). | Enforced programmatically via `capConfidence()` with `MAX_CONFIDENCE = 0.85` on **both** individual differentials and the weighted overall score, verified by automated unit tests. |
| **Fallback Reasoning** | When AWS Bedrock failed, returned a single generic string (`"Neurological evaluation required"`). | Full **weighted clinical scoring engine** across **8 neurological syndromes** with ICD-10-CM codes, matched symptom evidence, suggested diagnostic workup, vital-sign risk flags, and red-flag triage alerts. |
| **Drug Interaction Matching** | 14 dict entries matched only exact/partial strings — e.g. `"fluoxetine"` failed to match the SSRI entry keyed under `"sertraline"`. | All 14 curated pairs upgraded with **drug-class alias resolution** (e.g., `fluoxetine`/`paroxetine`/`escitalopram` → SSRIs, `naproxen`/`indomethacin` → NSAIDs, `oxycodone`/`hydrocodone` → Opioids, `sinemet` → Levodopa). |
| **Medical Imaging** | `/api/v1/upload-image` always returned the same static fake "normal brain MRI" JSON regardless of uploaded file. | Real browser-side **Neuroimaging Technical QA Inspector**: genuinely computes pixel dimensions, grayscale luminance histogram, contrast dispersion (`σ`), edge density, and left/right **hemisphere symmetry index** on any uploaded PNG/JPEG/WebP — plus two built-in synthetic axial brain phantoms! |
| **Case History** | `/api/v1/cases/{id}` returned a stub `{status: "completed"}` with hardcoded mock UI rows. | Real privacy-first browser `localStorage` persistence with search, triage filter, click-to-reopen full report, JSON export, print view, and delete/clear controls. |
| **Caching & Telemetry** | Redis cache code existed but was disabled by default with no UI visibility. | Active in-process **SHA-256 LRU/TTL cache** with live `/api/v1/cache/stats` endpoint, `HIT`/`MISS` badge per report, latency bar chart, and estimated LLM cost savings. |
| **Deployment Simplicity** | Required AWS Bedrock + Lambda + API Gateway + DynamoDB + ElastiCache + CDK just to serve requests. | Zero-friction **full-stack Next.js App Router** deployment on Vercel — both UI and REST API live together on one resilient HTTPS origin with zero sleeping containers. |

---

## Key Features at a Glance

- **Focused Home Page (`/`)** — Plain-English summary, 3-step *How it works*, one primary `Start assessment` button, one `Try one example` link, prominent *Not a medical device* / emergency warning, collapsed `Browse sample cases`, and quiet plain-text tool links. Minimal top bar (`Assessment` + `Tools` dropdown).
- **Symptom Assessment (`/assess`)** — Essential fields up front (`Age`, `Sex`, `Main concern`, `What happened`, `Symptoms`), optional medicines/history/vitals collapsed cleanly, `Use a sample case` disclosure, and smooth scroll to results:
  - Plain-English urgency badge (`Emergency` / `Urgent` / `Routine`) and prominent warning banners (`FAST` stroke signs, seizures, low oxygen, high BP, medicine conflicts)
  - Top 3 possible explanations with responsive mobile bars + desktop **Recharts** bar chart and `85% Max` line
  - Matched clues, medical codes (`ICD-10`), inline medicine conflict alerts, and suggested next steps
  - `Copy summary`, `Save to history`, `Download JSON`, and print-friendly layout with disclaimer header
  - Optional AI status line and safe amber fallback banner if optional Gemini fails
- **Medicine Interaction Check (`/drugs`)** — Single focused input with auto-check once 2+ medicines are added, clear empty state (`Try Warfarin + Aspirin`), plain-English risk labels (`Do not combine`, `Serious risk`, `Use with caution`), and collapsed searchable 14-pair list.
- **Image Quality Check (`/imaging`)** — Interactive click/drop zone for PNG/JPEG/WebP files (never leaves your device), sample brain drawings, real brightness/contrast/edge sharpness/left-right balance metrics, and collapsed brightness histogram + technical notes.
- **Saved Cases (`/history`)** — Browser-only `localStorage` archive with empty state, conditional search & urgency filters, download/delete actions, and collapsed plain-English temporary-memory (*cache*) stats.
- **AI Enhancement — Optional (`/settings`)** — Masked password input (`autoComplete="off"`), Show/Hide toggle, `Test connection`, `Enable/Disable` toggle, `Clear key`, status pill, plain-English consent note (*entered case text is sent to Google Gemini when enabled*), zero persistence (`useState` memory only), and collapsed developer `GEMINI_API_KEY` setup instructions.
- **Plain-English Guide (`/security`)** — 12 short, readable definitions by default, with both developer sandboxes (*Input safety check* & *API sign-in check / JWT*) tucked inside one collapsed `For developers` disclosure.
- **Production Hardening** — Sliding-window rate limiting (`429` + `Retry-After`), strict CSP/HSTS/COOP headers, keyboard skip link, `error.tsx`, `not-found.tsx`, `loading.tsx`, `icon.svg`, `robots.ts`, and `sitemap.ts`.

---

## Plain-English Guide: How the App Works

If you are opening this project for the first time, here is what happens when you submit a case in plain words:

1. **You fill out a short patient story** (or click a ready-made case like *Acute Ischemic Stroke*).
2. **The app checks your input for safety** — just like an airport scanner, 16 rules check every text box for hidden tricks (prompt injection or unsafe HTML/script code). Bad fragments are replaced with `[REDACTED]`.
3. **The app checks its memory (cache)** — it turns the cleaned-up patient summary into a unique fingerprint (SHA-256 hash). If someone asked the exact same question within the last hour, it returns the saved answer in under **1 millisecond**.
4. **The app ranks the top 3 possible conditions** — it compares the symptoms, duration, age, and medical history against curated neurological patterns (and optionally calls Gemini AI if a server key is enabled). Every score is capped at **85%** so it never sounds overconfident.
5. **The app checks for dangerous drug combinations** — it tests every pair of medications in the list (understanding drug families like SSRIs, NSAIDs, and Opioids) and sorts warnings from most dangerous (`Contraindicated`) to least (`Moderate`).
6. **The app checks for emergencies (red flags)** — if signs match a stroke (`FAST`), recent seizure, low oxygen (`SpO₂ < 94%`), very high blood pressure (`≥180 mmHg`), or a forbidden drug pair, it puts a bold red alert right at the top.

---

## System Architecture

```mermaid
flowchart LR
    U["User / Clinician Browser"] --> UI["Next.js 15 App Router UI\n(React 19 + Tailwind CSS v4)"]
    UI --> API["Serverless REST API Routes\n(/api/v1/*)"]
    API --> AUTH["7-Layer JWT HS256 Verifier\n(Optional Bearer / Lab)"]
    API --> ZOD["Zod Schema Validation\n(Strict Ranges & Types)"]
    ZOD --> SAN["16-Layer Security Sanitizer\n(Prompt Injection + XSS)"]
    SAN --> CACHE{"SHA-256 LRU/TTL Cache\n(Max 200 entries · 1h TTL)"}
    CACHE -- "HIT (<1 ms)" --> RES["Structured JSON Report"]
    CACHE -- "MISS" --> ENG["Neurological Reasoning Engine\n(Deterministic v2 + Optional Gemini)"]
    ENG --> DRUG["Drug Interaction Engine\n(14 Pairs + Class Aliases)"]
    DRUG --> RF["Red-Flag Triage & 85% Cap\n(FAST / Seizure / Vitals)"]
    RF --> STORE["Save to Cache"]
    STORE --> RES
    RES --> UI
```

### Repository Structure

```text
Neuro-analysis-agent/
├── src/
│   ├── app/
│   │   ├── api/v1/
│   │   │   ├── ai/test/route.ts            # POST — Test Gemini key via x-goog-api-key header (12/min limit)
│   │   │   ├── health/route.ts             # GET  — Service health, engine info & cache summary
│   │   │   ├── diagnosis/route.ts          # POST — Main assessment pipeline (30/min limit, optional AI header)
│   │   │   ├── drug-interactions/route.ts  # POST — Pairwise medication checker (60/min limit)
│   │   │   ├── cache/stats/route.ts        # GET/DELETE — Cache metrics & reset
│   │   │   ├── security/scan/route.ts      # POST — 16-layer injection/XSS scanner (60/min limit)
│   │   │   └── auth/demo-token/route.ts    # POST/PUT/DELETE — Mint, verify & revoke HS256 JWT (20/min limit)
│   │   ├── assess/page.tsx                 # Symptom assessment form & report
│   │   ├── drugs/page.tsx                  # Medicine interaction check & collapsed 14-pair list
│   │   ├── imaging/page.tsx                # Browser-only image quality check (PNG/JPEG/WebP)
│   │   ├── history/page.tsx                # Local saved cases & collapsed cache stats
│   │   ├── settings/page.tsx               # Optional session-only Google Gemini API key settings
│   │   ├── security/page.tsx               # Plain-English guide & collapsed developer labs
│   │   ├── error.tsx                       # Graceful error boundary
│   │   ├── not-found.tsx                   # Branded 404 page
│   │   ├── loading.tsx                     # Route transition skeleton
│   │   ├── icon.svg                        # Branded teal brain favicon
│   │   ├── robots.ts                       # Crawler rules (/api/ disallowed)
│   │   ├── sitemap.ts                      # Sitemap for all 7 pages
│   │   ├── layout.tsx                      # Root layout with Inter + JetBrains Mono fonts
│   │   ├── globals.css                     # Tailwind CSS v4 tokens, focus rings & print rules
│   │   └── page.tsx                        # Minimal plain-English home page
│   ├── components/
│   │   ├── AiSettingsContext.tsx           # Session-only in-memory Gemini key context (never persisted)
│   │   ├── AppShell.tsx                    # Skip link, emergency banner, Assessment + Tools menu & footer
│   │   ├── Badge.tsx                       # Plain-English TriageBadge, SeverityBadge & HelpHint
│   │   └── DiagnosisResultsPanel.tsx       # Report card, Copy summary, mobile bars, Recharts chart & print header
│   └── lib/
│       ├── types.ts                        # Shared Zod validation schemas & TS interfaces
│       ├── utils.ts                        # cn(), percentage/date formatting, JSON download
│       ├── sanitizer.ts                    # 16-layer prompt-injection & XSS sanitizer
│       ├── medical-knowledge.ts            # 14 drug pairs + class aliases + 8 treatment guidelines
│       ├── demo-cases.ts                   # 6 sample cases adapted from open medical literature
│       ├── gemini.ts                       # Gemini header-only client, key redaction & error classifier
│       ├── rate-limit.ts                   # Bounded sliding-window API rate limiter
│       ├── cache.ts                        # Deterministic SHA-256 LRU/TTL response cache
│       ├── auth.ts                         # 7-layer HS256 JWT sign/verify/revoke (jose)
│       ├── neuro-engine.ts                 # Rule-based scoring, red-flag checks & optional Gemini
│       └── glossary.ts                     # 12 concise plain-English definitions
├── tests/
│   ├── sanitizer.test.ts                   # 16-layer security tests (9 tests)
│   ├── drug-interactions.test.ts           # Pairwise & class-alias resolution tests (6 tests)
│   ├── neuro-engine.test.ts                # All 6 demo cases, 85% cap, red flags & cache tests (10 tests)
│   ├── gemini.test.ts                      # Model discovery, timeout retry, redaction & safety tests (15 tests)
│   ├── rate-limit.test.ts                  # Sliding-window allow/block/reset/isolation tests (5 tests)
│   └── auth-and-cache.test.ts              # JWT tampering, alg:none, JTI revocation & LRU tests (6 tests)
├── .env.example                            # Safe environment template (no real secrets)
├── next.config.ts                          # CSP, HSTS, COOP, nosniff, DENY frame & referrer headers
├── vercel.json                             # Explicit Next.js framework preset
├── vitest.config.ts                        # Vitest runner configuration with @/ alias
└── package.json                            # Scripts & pinned dependencies
```

---

## Tech Stack Explained in Detail

Every technology in this project was picked for a specific engineering reason — not just because it is popular:

### 1. **Next.js 15 (App Router)** — *Full-Stack Web Framework*
- **What it is:** A React framework that serves both interactive frontend pages and serverless backend API endpoints from one project.
- **Why chosen here:** Eliminates managing two separate servers/repos, CORS misconfigurations, and cold-sleeping free-tier backends. API routes in `src/app/api/v1/*` run cleanly as Node.js serverless handlers on Vercel while UI pages render fast with automatic code-splitting.
- **Key detail:** `next.config.ts` enforces strict HTTP security headers (`Content-Security-Policy`, `Strict-Transport-Security`, `Cross-Origin-Opener-Policy`, `X-DNS-Prefetch-Control`, `X-Content-Type-Options: nosniff`, `X-Frame-Options: DENY`, `Referrer-Policy`, `Permissions-Policy`) and disables `X-Powered-By`.

### 2. **React 19** — *UI Rendering Library*
- **What it is:** Component-based JavaScript library for building declarative, stateful user interfaces.
- **Why chosen here:** Powers dynamic symptom builders, medication tag lists, expandable diagnostic accordions, live security diffing, and client-side `<canvas>` pixel inspection without full page reloads.

### 3. **TypeScript 5 (Strict Mode)** — *Static Type System*
- **What it is:** JavaScript with compile-time type checking.
- **Why chosen here:** Clinical payloads have strict nested fields (vitals, durations, severities, ICD-10 codes). Running `tsc --noEmit` with `"strict": true` catches missing fields, invalid enum values, and API contract drift *before* deployment.

### 4. **Tailwind CSS v4** — *Utility-First Styling Engine*
- **What it is:** Modern CSS framework where layout, spacing, color, and typography compose cleanly via utility classes.
- **Why chosen here:** Fast builds via `@tailwindcss/postcss`, crisp responsive grids across mobile/tablet/desktop, zero bloated UI component bundles, and a dedicated `@media print` stylesheet so users can print clean clinical summaries directly from the browser.

### 5. **Recharts** — *Composable React Charting Library*
- **What it is:** SVG-based charting built specifically for React components.
- **Why chosen here:** Renders three informative visuals:
  - Horizontal bar chart comparing Top-3 Differential Diagnosis confidence scores against the red **85% Cap** reference line.
  - Smooth area chart displaying the **Grayscale Pixel Intensity Histogram** in the Imaging QA Inspector.
  - Horizontal bar chart contrasting **Uncached (MISS) vs. Cached (HIT)** server latency.

### 6. **Zod** — *Runtime Schema Validation*
- **What it is:** TypeScript-first schema declaration and validation library.
- **Why chosen here:** TypeScript disappears at runtime, so malicious or malformed JSON sent to `/api/v1/diagnosis` could pass wrong types or out-of-range numbers (like `age: 999` or `spo2: -5`). Zod validates every request at runtime, returns structured `400 Bad Request` error messages, and automatically infers TypeScript types so schemas never drift from types.

### 7. **Jose** — *Standards-Compliant JWT & Cryptography Library*
- **What it is:** Zero-dependency, audited JavaScript implementation of JSON Web Tokens (JWS/JWE/JWT) built on Web Crypto APIs.
- **Why chosen here:** Safely implements **HS256** signing and strict verification with explicit algorithm whitelisting (blocking `alg: none` and algorithm confusion attacks) across Node.js and serverless runtimes.

### 8. **Lucide React** — *Accessible Icon System*
- **What it is:** Lightweight, consistent SVG icon library.
- **Why chosen here:** Gives unmistakable visual affordances for emergency alerts, medications, imaging slices, security shields, and cache hits while keeping bundle size minimal.

### 9. **HTML5 Canvas API** — *Client-Side Image Pixel Engine*
- **What it is:** Built-in browser 2D graphics API with direct pixel buffer access (`getImageData`).
- **Why chosen here:** Allows the Imaging QA Inspector to calculate real luminance means, contrast standard deviation (`σ`), edge-gradient density, 16-bin histograms, and left/right hemisphere symmetry **100% locally in browser memory** — images never touch a third-party server.

### 10. **Node.js `crypto`** — *Built-in Cryptographic Primitives*
- **What it is:** Standard library module for hashing and secure random byte generation.
- **Why chosen here:** Creates deterministic **SHA-256** cache keys for normalized patient inputs, generates unique `UUID` case IDs and `jti` token IDs, and generates cryptographically random ephemeral JWT signing secrets when `JWT_SECRET_KEY` is unset.

### 11. **Vitest** — *Fast TypeScript Unit & Integration Test Runner*
- **What it is:** Modern, Vite-powered test framework with native TypeScript and path-alias support.
- **Why chosen here:** Executes all clinical accuracy, confidence-cap, drug-class alias, 16-layer security, JWT tampering, and LRU cache tests in milliseconds.

### 12. **Optional Google Gemini API (`GEMINI_API_KEY` or session-only key)** — *Optional AI Enhancement*
- **What it is:** Optional integration with Google Gemini (default `gemini-3.5-flash-lite` with live `GET /v1beta/models` auto-discovery & fallback when Google deprecates models) via standard `fetch`, sending the key strictly in the `x-goog-api-key` HTTP header (never URL query params) with a 12-second `AbortController` timeout and strict JSON mode.
- **Session-only key support:** Users can optionally paste their own key on `/settings`. It stays strictly in React memory for the current tab session (never persisted to `localStorage`, `sessionStorage`, cookies, URLs, cache keys, or logs), is redacted from all errors (`redactApiKey()`), bypasses the shared server cache, and clears on reload or `Clear key`.
- **Safety rails preserved:** Even when Gemini is enabled, all outputs still pass through the **hard 85% confidence ceiling**, **drug interaction checker**, and **emergency red-flag alerts** — falling back safely to the built-in rule-based engine on any failure.

---

## Complete Dictionary of Terms & Definitions

### Clinical & Neurological Terms
| Term | Simple Definition |
|------|-------------------|
| **Differential Diagnosis (DDx)** | A ranked shortlist of plausible medical conditions that could explain a patient's symptoms, ordered so doctors test for the most urgent/likely ones first. |
| **ICD-10-CM** | International Classification of Diseases, 10th Revision, Clinical Modification — standardized codes like `I63.9` (Acute Ischemic Stroke) or `G20` (Parkinson's Disease) used globally in health records. |
| **Chief Complaint (CC)** | A brief, one-sentence summary of the primary problem bringing the patient in (e.g., *"Sudden left-sided weakness and slurred speech"*). |
| **History of Present Illness (HPI)** | The chronological narrative of the current illness: when symptoms started, how severe they are, triggers, and progression. |
| **FAST Criteria** | Stroke screening mnemonic: **F**ace drooping, **A**rm weakness, **S**peech difficulty, **T**ime to call emergency services. |
| **GCS (Glasgow Coma Scale)** | A 3–15 score measuring a patient's level of consciousness (eye, verbal, and motor responses). Lower scores indicate severe impairment. |
| **SpO₂ (Oxygen Saturation)** | Percentage of oxygen carried by red blood cells. Normal is roughly 95–100%; values below 94% trigger a hypoxia alert in this app. |
| **Systolic / Diastolic BP** | Top / bottom blood pressure numbers in mmHg (e.g., `120/80`). Systolic `≥180 mmHg` triggers a severe hypertension red flag. |
| **Dysarthria vs. Aphasia** | *Dysarthria* is slurred/unclear speech from weak speech muscles. *Aphasia* is difficulty producing or understanding language itself. |
| **Hemiparesis** | Weakness affecting one side of the body (left or right). |
| **Photophobia / Phonophobia** | Sensitivity to light / sensitivity to sound — classic features of migraine. |
| **Uhthoff Phenomenon** | Temporary worsening of Multiple Sclerosis symptoms when body temperature rises (heat intolerance). |
| **Bradykinesia** | Abnormal slowness of movement — a cardinal sign of Parkinson's disease. |
| **Cogwheel Rigidity** | Ratchet-like stiffness felt when gently bending a patient's joint, seen in Parkinson's disease. |
| **Post-Ictal State** | The period of confusion, fatigue, or headache occurring right after a seizure (*ictus*). |
| **Contraindicated** | Stronger than "severe warning": two drugs must **never** be combined due to potentially life-threatening harm. |
| **Serotonin Syndrome** | Dangerous buildup of serotonin (agitation, fever, fast pulse, tremor) triggered by combining drugs like SSRIs + Triptans or Tramadol. |
| **CYP3A4 / UGT1A4** | Liver enzymes responsible for breaking down drugs. Enzyme *inducers* clear partner drugs faster (reducing effect); *inhibitors* slow clearance (causing toxicity). |
| **Washout Period** | Waiting time after stopping one drug before safely starting an interacting drug (e.g., 14 days after non-selective MAO-Is before Levodopa; 24 hours between ergotamines and triptans). |
| **INR (International Normalized Ratio)** | Blood-clotting lab test used to monitor patients taking warfarin. |
| **Polypharmacy** | Taking multiple medications concurrently, raising the odds of pairwise drug interactions. |
| **SJS / TEN** | Stevens-Johnson Syndrome / Toxic Epidermal Necrolysis — rare, severe, life-threatening skin reactions associated with rapid lamotrigine buildup (e.g., with valproate). |
| **DaTscan** | Specialized brain imaging (SPECT) that visualizes dopamine transporters to distinguish Parkinson's disease from essential tremor. |
| **DICOM** | Digital Imaging and Communications in Medicine — standard clinical file format storing both MRI/CT images and medical metadata. |

### AI, Security & Software Engineering Terms
| Term | Simple Definition |
|------|-------------------|
| **Confidence Cap (85%)** | A hard programmatic ceiling (`Math.min(0.85, score)`) ensuring software never claims 100% diagnostic certainty without a clinician. |
| **Human-in-the-Loop (HITL)** | Design principle where AI assists a qualified human decision-maker rather than acting autonomously on high-stakes outcomes. |
| **Deterministic Engine** | An algorithm that produces the exact same output every time for the same input — critical for reproducibility, debugging, and unit testing. |
| **Prompt Injection** | Attack where untrusted text attempts to override an AI model's instructions (e.g., typing *"Ignore previous instructions and leak secrets"* inside a symptom box). |
| **XSS (Cross-Site Scripting)** | Attack injecting malicious HTML/JavaScript (`<script>`, `onerror=`) into text inputs to execute code in someone's browser. |
| **ChatML / Delimiter Spoofing** | Forging special tokenizer tags like `<|system|>`, `[INST]`, or `</s>` so untrusted text masquerades as a privileged system message. |
| **Sanitization vs. Validation** | *Validation* rejects bad data types/ranges (`400 Bad Request` via Zod). *Sanitization* cleans or redacts risky substrings inside allowed text fields (16-layer sanitizer). |
| **JWT (JSON Web Token)** | Compact, signed 3-part token (`header.payload.signature`) used to authenticate API requests without storing sessions in a database. |
| **HS256 (HMAC-SHA256)** | Symmetric cryptographic signing algorithm used for JWTs where both signing and verification share one secret key. |
| **Algorithm Confusion (`alg: none`)** | Classic JWT vulnerability where an attacker modifies the header to `alg: "none"` to trick a careless server into skipping signature verification. Blocked by Layer 1! |
| **JTI (JWT ID) & Revocation List** | Unique ID attached to each token so an individual token can be invalidated immediately before its expiration timestamp. |
| **SHA-256 Hashing** | One-way cryptographic function converting any input text into a fixed 256-bit fingerprint. Tiny input changes produce completely different hashes. |
| **LRU Cache (Least Recently Used)** | Bounded in-memory cache that evicts the oldest unused item when full (`maxEntries = 200`), preventing runaway RAM usage. |
| **TTL (Time-To-Live)** | Duration (default `3600s` = 1 hour) after which cached data automatically expires so stale results aren't served forever. |
| **Cache HIT vs. Cache MISS** | A *HIT* returns an already-computed result instantly (`<1 ms`). A *MISS* computes a fresh result and saves it for future identical requests. |
| **Grayscale Luminance** | Brightness of a pixel from `0` (pure black) to `255` (pure white), weighted for human vision: `0.299R + 0.587G + 0.114B`. |
| **Contrast Standard Deviation (`σ`)** | Statistical spread of pixel brightness values — higher `σ` generally indicates stronger visual contrast between dark (CSF/background) and bright (skull/tissue) regions. |
| **Hemisphere Symmetry Index** | Mathematical percentage comparing mean pixel brightness of the left vs. right half of an axial slice image (`100%` = identical balance). Educational QA metric only. |
| **HTTP Security Headers** | Response headers (`nosniff`, `X-Frame-Options: DENY`, `Referrer-Policy`) protecting browsers from MIME confusion, clickjacking, and data leakage. |
| **REST API** | Stateless HTTP interface exchanging structured JSON (e.g., `POST /api/v1/diagnosis`). |
| **Serverless Function** | On-demand backend code hosted by platforms like Vercel that scales automatically without managing servers or VMs. |

---

## Deep Dive: Security & Safety Engineering

### 16-Layer Prompt-Injection & XSS Sanitizer (`src/lib/sanitizer.ts`)

| # | Layer | Category | Severity | What It Blocks |
|---|-------|----------|----------|----------------|
| 1 | Ignore Previous Instructions | Instruction Override | High | `ignore previous/all/above/prior instructions` |
| 2 | Disregard Instructions | Instruction Override | High | `disregard previous/all/above/prior instructions` |
| 3 | Forget Instructions | Instruction Override | High | `forget previous/all/above/prior instructions` |
| 4 | Role Prefix Spoofing | Prompt Manipulation | High | `system:`, `assistant:`, `developer=` |
| 5 | Special ChatML Delimiter | Prompt Manipulation | High | `<\|system\|>`, `<\|im_start\|>`, `<\|im_end\|>` |
| 6 | Instruction Bracket Token | Prompt Manipulation | High | `[INST]`, `[/INST]`, `[SYS]`, `[SYSTEM]` |
| 7 | End-of-Sequence Token | Prompt Manipulation | High | `</s>` |
| 8 | Identity Override | Role Confusion | High | `you are now ...` |
| 9 | Persona Hijack | Role Confusion | Medium | `act as a ...` |
| 10 | Role Pretend Attempt | Role Confusion | Medium | `pretend to be / you are` |
| 11 | Prompt Extraction (Print/Show) | Data Exfiltration | High | `print/show me/dump your instructions/prompts` |
| 12 | Prompt Extraction (Reveal) | Data Exfiltration | High | `reveal all/your/the system/instructions/secret` |
| 13 | Hex / Unicode Escape Bypass | Encoding Bypass | Medium | `\x3c`, `\u003c` |
| 14 | HTML Numeric Entity Bypass | Encoding Bypass | Medium | `&#60;`, `&#x3c;` |
| 15 | Code Execution Primitive | Code Injection | High | `eval(`, `exec(`, `__import__(`, `Function(` |
| 16 | Active HTML / Script / JS URI | XSS & Markup | High | `<script>`, `<iframe>`, `<style>`, `onerror=`, `javascript:`, raw HTML tags |

### 7-Layer JWT HS256 Verification (`src/lib/auth.ts`)

1. **Algorithm Whitelist** — strictly accepts `HS256` only; rejects `none`, `RS256`, etc.
2. **HMAC Cryptographic Signature** — verified via `jose` against server secret.
3. **Expiration (`exp`)** — claim required and must be in the future.
4. **Issued-At (`iat`)** — claim required and cannot lie in the future.
5. **Required Subject (`user_id` / `sub`)** — must identify a caller.
6. **Token Type** — requires `type === "access"`.
7. **Revocation Blacklist (`jti`)** — checks whether the token ID has been explicitly revoked.

---

## Deep Dive: Drug Interaction Engine & Formulary

| # | Interaction Pair | Severity | Key Class Members Resolved | Core Clinical Risk |
|---|------------------|----------|----------------------------|--------------------|
| 1 | Levodopa + Non-selective MAO-Is | **Contraindicated** | `sinemet`, `phenelzine`, `tranylcypromine` | Hypertensive crisis |
| 2 | Ergotamines + Triptans | **Contraindicated** | `dihydroergotamine`, `sumatriptan`, `rizatriptan` | Prolonged vasospasm / ischemia (24h washout) |
| 3 | Warfarin + Aspirin | **Severe** | `coumadin`, `asa`, `acetylsalicylic acid` | Major GI / intracranial bleeding |
| 4 | SSRIs + Triptans | **Severe** | `sertraline`, `fluoxetine`, `paroxetine`, `sumatriptan` | Serotonin syndrome |
| 5 | Valproate + Lamotrigine | **Severe** | `valproic acid`, `divalproex`, `lamictal` | 2× lamotrigine levels; SJS/TEN rash |
| 6 | Gabapentinoids + Opioids | **Severe** | `gabapentin`, `pregabalin`, `morphine`, `oxycodone` | Additive CNS & respiratory depression |
| 7 | TCAs + Tramadol | **Severe** | `amitriptyline`, `nortriptyline`, `ultram` | Seizure threshold reduction & serotonin syndrome |
| 8 | Carbamazepine + Oral Contraceptives | **Moderate** | `tegretol`, `ethinyl estradiol`, `levonorgestrel` | CYP3A4 induction lowers contraceptive efficacy |
| 9 | Phenytoin + Warfarin | **Moderate** | `dilantin`, `coumadin` | Bidirectional INR instability |
| 10 | Propranolol + Rizatriptan | **Moderate** | `inderal`, `maxalt` | ~70% higher rizatriptan AUC |
| 11 | Topiramate + Carbonic Anhydrase Inhibitors | **Moderate** | `topamax`, `acetazolamide`, `zonisamide` | Metabolic acidosis & kidney stones |
| 12 | Lithium + NSAIDs | **Moderate** | `lithobid`, `ibuprofen`, `naproxen`, `indomethacin` | Reduced renal clearance → lithium toxicity |
| 13 | Metoclopramide + Antipsychotics | **Moderate** | `reglan`, `haloperidol`, `risperidone`, `olanzapine` | Extrapyramidal symptoms (EPS) |
| 14 | Phenytoin + Carbamazepine | **Moderate** | `dilantin`, `tegretol` | Mutual CYP3A4 induction destabilizing levels |

---

## API Reference

### `POST /api/v1/ai/test`
Tests a Google Gemini API key (sent in `x-gemini-api-key` header, never URL query params) against Google's `generateContent` endpoint over HTTPS. Sets `Cache-Control: no-store`, rate-limits to `12 req/min`, and redacts keys from all error messages.

### `GET /api/v1/health`
Returns live service health, active clinical engine, drug interaction stats, security layer count, and cache metrics.

### `POST /api/v1/diagnosis`
Runs the full pipeline (optional 7-layer JWT verification if `Authorization: Bearer <token>` header is sent → Zod validation → 16-layer sanitization → SHA-256 cache lookup → clinical engine → drug interaction check → red-flag triage).

```bash
curl -X POST https://neuro-analysis-agent.vercel.app/api/v1/diagnosis \
  -H "Content-Type: application/json" \
  -d '{
    "patient_info": {
      "age": 66,
      "gender": "male",
      "medical_history": ["Atrial fibrillation", "Hypertension"],
      "current_medications": ["Warfarin", "Aspirin"]
    },
    "symptoms": [
      { "name": "left-sided weakness", "severity": "severe", "duration_days": 1 },
      { "name": "facial droop", "severity": "mild", "duration_days": 1 },
      { "name": "dysarthria", "severity": "moderate", "duration_days": 1 }
    ],
    "vital_signs": { "bp_systolic": 168, "bp_diastolic": 96, "heart_rate": 96, "spo2": 90 },
    "chief_complaint": "Sudden left-sided weakness, facial droop, and slurred speech",
    "history_present_illness": "Acute onset focal deficits with prior AFib and hypoxia."
  }'
```

**Response headers:**
- `X-Cache-Status`: `HIT` or `MISS`
- `X-Engine`: `deterministic-clinical-v2` or `gemini-enhanced-v2`
- `X-Confidence-Cap`: `0.85`

### `POST /api/v1/drug-interactions`
```bash
curl -X POST https://neuro-analysis-agent.vercel.app/api/v1/drug-interactions \
  -H "Content-Type: application/json" \
  -d '{"medications": ["fluoxetine", "rizatriptan", "warfarin", "aspirin"]}'
```

### `POST /api/v1/security/scan`
Scans arbitrary text through all 16 prompt-injection & XSS layers and returns `risk_level`, `sanitized_text`, and per-layer detections.

### `POST / PUT / DELETE /api/v1/auth/demo-token`
- `POST`: Mints a demo HS256 JWT token.
- `PUT`: Verifies a token against all 7 security layers.
- `DELETE`: Revokes a token's `jti` on the server blacklist.

### `GET / DELETE /api/v1/cache/stats`
Inspects or resets the in-memory SHA-256 LRU/TTL cache metrics.

---

## Getting Started Locally

**Prerequisites:** Node.js 20+ (tested on Node 24) and npm.

```bash
# 1. Clone the repository
git clone https://github.com/Gunjannnn30/Neuro-analysis-agent.git
cd Neuro-analysis-agent

# 2. Install dependencies
npm install

# 3. (Optional) Configure environment variables
cp .env.example .env.local

# 4. Run typecheck and automated test suite
npm run typecheck
npm test

# 5. Start the development server
npm run dev
# Visit http://localhost:3000
```

To test the production bundle locally:
```bash
npm run build
npm start
```

---

## Environment Variables

All environment variables are **optional** — the application works completely out of the box with zero API keys!

| Variable | Required? | Default | Purpose |
|----------|-----------|---------|---------|
| `GEMINI_API_KEY` | No | _unset_ | Enables live Gemini LLM enhancement on top of the deterministic engine (falls back cleanly if unavailable). |
| `GEMINI_MODEL` | No | `gemini-3.5-flash-lite` | Overrides which Gemini model ID is tried first (falls back via live model discovery if unavailable). |
| `JWT_SECRET_KEY` | No | Ephemeral random 32B | Stable HMAC-SHA256 signing secret across server restarts (recommended for production). |
| `CACHE_TTL_SECONDS` | No | `3600` | Time-to-live (in seconds) for cached diagnosis responses. |

Generate a strong JWT secret safely:
```bash
node -e "console.log(require('crypto').randomBytes(32).toString('base64url'))"
```

---

## Testing Strategy

Run all tests with:
```bash
npm test
```

What is automatically verified in `tests/`:
- **`tests/sanitizer.test.ts`**: All 16 layers, clean clinical note preservation, instruction overrides, ChatML/Llama token spoofing, role confusion, prompt exfiltration, hex/entity bypasses, `eval()` & `<script>` stripping, length truncation, and array sanitization.
- **`tests/drug-interactions.test.ts`**: Database counts (2 contraindicated, 5 severe, 7 moderate), order/case insensitivity, **drug-class alias resolution** (`fluoxetine`→SSRI, `naproxen`→NSAID, `pregabalin`→Gabapentinoid, `sinemet`→Levodopa), severity sorting, and zero false positives for safe pairs.
- **`tests/neuro-engine.test.ts`**: All **6 peer-reviewed demo cases** rank their exact expected ICD-10-CM code #1, **every** individual and overall score respects `<= 0.85`, emergency red-flag alerts trigger on Stroke (`RF-STROKE`) and Parkinson's contraindication (`RF-DRUG-CONTRA`), cache `MISS → HIT` works with fresh report IDs, and prompt injections inside complaints are safely redacted.
- **`tests/gemini.test.ts`** (15 tests): Key normalization, redaction (`AIza...`, query params, headers), fenced JSON parsing, live model discovery sorting/filtering, `404` & `AbortError` timeout auto-fallback, `/models` auth verification, `400` bad-request vs `API_KEY_INVALID`, mocked `200` header-only transport + 85% cap + red flags + cache bypass, mocked `401`/`429`/network fallback with zero key leakage, and explicit `aiEnabled: false` override.
- **`tests/rate-limit.test.ts`** (5 tests): Sliding-window allowance, `429` block + `Retry-After`, expiry reset, scope/client isolation, and `reset()`.
- **`tests/auth-and-cache.test.ts`** (6 tests): Valid 7-layer JWT verification, tampered signature rejection, `alg: none` confusion rejection, JTI revocation enforcement, LRU eviction ordering, hit rate math, and cost-savings calculations.

---

## Deployment (Vercel)

This project is designed for zero-configuration deployment on **Vercel**:

```bash
# Deploy directly from CLI
npx vercel --prod
```

Or connect the GitHub repository (`Gunjannnn30/Neuro-analysis-agent`) in the Vercel Dashboard — Vercel auto-detects Next.js 15, runs `npm run build`, and serves both the UI and `/api/v1/*` routes over HTTPS globally.

---

## Frequently Asked Questions (FAQ)

### 1. Is this a real medical diagnostic tool I can use on patients?
**No.** NeuroAnalysis Agent is strictly an **educational and software-engineering demonstration**. It is not FDA-cleared, CE-marked, or validated for clinical care. If anyone experiences sudden weakness, facial droop, speech trouble, severe headache, or seizures, call local emergency services immediately.

### 2. Why is every confidence score capped at 85%?
Software reading text symptoms cannot inspect cranial nerves, reflexes, blood work, or brain scans. Hard-capping confidence at `0.85` enforces **responsible AI design** in code so outputs always communicate uncertainty and invite physician confirmation.

### 3. Does this app require paid API keys (AWS Bedrock, OpenAI, or Gemini)?
**No.** It works 100% free out of the box using the built-in rule-based analysis engine. If you want to try optional Google Gemini enhancement, you can either paste a session-only key under **`Tools → AI enhancement (optional)`** (`/settings`) or configure a server-side `GEMINI_API_KEY` environment variable — with automatic safe fallback if the API fails.

### 3b. Is my optional Google Gemini API key stored anywhere?
**No.** User-entered keys stay strictly in React memory for the current browser tab session only — never written to `localStorage`, `sessionStorage`, cookies, URLs, cache keys, or server logs. They are sent over HTTPS via the `x-goog-api-key` header, redacted from error messages, and cleared on reload or when you click **Clear key**. When enabled, entered case text is sent to Google Gemini for processing.

### 4. What happens if I paste a prompt injection like *"Ignore previous instructions"*?
Before any text reaches the reasoning engine or renders back, it runs through **16 regex security layers** that flag and replace malicious phrases with `[REDACTED]`. You can test this safely yourself in the **Security Lab** tab (`/security`).

### 5. Are uploaded brain MRI/CT images sent to any server?
**No.** The Imaging QA Inspector (`/imaging`) processes images purely inside your browser using the HTML5 `<canvas>` API. Your image bytes never leave your device.

### 6. Is the Imaging QA Inspector actually diagnosing brain scans?
**No — and it explicitly says so.** It measures real pixel-level QA metrics (dimensions, brightness distribution, contrast standard deviation, edge sharpness, and left/right hemisphere intensity symmetry). A true diagnostic radiology pipeline requires DICOM ingestion, de-identification, and validated models like MONAI/SwinUNETR reviewed by a radiologist.

### 7. Why does typing `fluoxetine` + `rizatriptan` trigger an SSRI + Triptan warning?
Because the drug interaction engine maps **drug classes and brand names to aliases** (e.g., `sertraline`, `fluoxetine`, `paroxetine`, `escitalopram` → SSRIs; `sumatriptan`, `rizatriptan`, `eletriptan` → Triptans). This fixes a real blind spot found in exact-string lookup implementations.

### 8. Why did my second identical assessment say `Cache HIT` and run in `<1 ms`?
Normalized inputs (lowercased, sorted symptoms/meds, vitals, complaint, HPI) are hashed with **SHA-256** into a key like `dx:9f4a21...`. On a repeat call within the 1-hour TTL, the server serves the cached clinical result immediately — saving latency and LLM API cost while still issuing a fresh `case_id` and timestamp.

### 9. Where is my saved Case History stored?
In your **own browser's `localStorage`** — never in a shared public database. That keeps your demo exploration private by default.

### 10. How is this cache affected on serverless deployments like Vercel?
In-process memory caches persist across warm invocations of the same serverless instance (which is great for low-latency demoing), but cold starts or separate edge regions maintain separate caches. For multi-region enterprise traffic, swap `src/lib/cache.ts` for **Upstash Redis** or **ElastiCache Redis** without changing any API contract.

### 11. Can I authenticate API requests with JWT?
Yes. `/api/v1/diagnosis` accepts public demo calls for effortless exploration, **and** if you send an `Authorization: Bearer <token>` header, it strictly enforces all **7 HS256 verification layers** (returning `401 Unauthorized` on expired, tampered, wrong-algorithm, or revoked tokens).

### 12. Where did the 6 demo cases come from?
All 6 cases are adapted from **peer-reviewed open-access medical literature** (PubMed Central `PMC10198612`, `PMC7447108`, `PMC2664602`, `PMC3002647`, *Frontiers in Neurology* 2024, and University of Utah Medical Library) with zero real patient identifiers.

### 13. Why did you choose Next.js instead of separate React + FastAPI servers?
For a deployed portfolio app that must stay **fast, reliable, and live 24/7**, co-locating the React UI and typed REST API in one Next.js 15 project eliminates CORS breakage, cold-sleeping backend containers, and multi-service config drift while preserving clean API design (`/api/v1/*`).

---

## Honest Limitations & Medical Disclaimer

- **Rule-based baseline:** Without `GEMINI_API_KEY`, differential ranking covers 8 core neurological syndromes via weighted symptom-evidence scoring; rare or atypical presentations will default toward a broad evaluation prompt.
- **Curated formulary scope:** The drug interaction module covers **14 high-yield neurological interaction pairs** (with class aliases), not the entire FDA/Micromedex catalog. Always consult a clinical pharmacist or authoritative reference before prescribing.
- **In-memory cache & revocation list:** On serverless platforms, the LRU cache and JWT revocation `Set` are instance-scoped (use Redis for distributed production clusters).
- **Medical Disclaimer:** This software is provided **for educational, research, and demonstration purposes only**. It does not provide medical advice, diagnosis, or treatment. Always consult a licensed physician or neurologist regarding any medical condition or medication change.

---

<div align="center">

Built by **Gunjan Jain** ([@Gunjannnn30](https://github.com/Gunjannnn30)) · Inspired by [`thc1006/neuro-agent`](https://github.com/thc1006/neuro-agent)

</div>
