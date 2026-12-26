import Link from "next/link";
import {
  Activity,
  ArrowRight,
  BookOpen,
  ChevronDown,
  Pill,
  ScanLine,
  ShieldCheck,
  Sparkles,
  Timer,
} from "lucide-react";
import { DEMO_CASES } from "@/lib/demo-cases";

const SAMPLE_NAMES: Record<string, string> = {
  "demo-003-acute-stroke": "Sudden weakness and slurred speech",
  "demo-001-chronic-migraine": "Frequent one-sided headaches",
  "demo-006-parkinsons": "Hand tremor at rest, already on two medicines",
  "demo-002-hemiplegic-migraine": "Migraine with temporary weakness",
  "demo-004-multiple-sclerosis": "Heat sensitivity, fatigue and numbness",
  "demo-005-epilepsy": "Repeated sudden seizures",
};

const TRIAGE_LABEL: Record<string, string> = {
  emergency: "Emergency",
  urgent: "Urgent",
  routine: "Routine",
};

const PREVIEW = [
  { rank: "01", name: "Acute ischemic stroke", score: "85%", width: "100%", alert: true },
  { rank: "02", name: "Generalized tonic-clonic seizure", score: "18%", width: "21%", alert: false },
  { rank: "03", name: "Early-stage Parkinson's disease", score: "18%", width: "21%", alert: false },
];

const TOOLS = [
  {
    href: "/assess",
    title: "Symptom assessment",
    body: "Three possible explanations with the clues that matched, the tests a doctor may order, and a clear urgency level.",
    cta: "Describe symptoms",
    icon: Activity,
  },
  {
    href: "/drugs",
    title: "Medicine check",
    body: "Add two or more medicines and see whether they interact, why, and what to ask a pharmacist.",
    cta: "Check medicines",
    icon: Pill,
  },
  {
    href: "/imaging",
    title: "Image quality check",
    body: "Brightness, contrast, sharpness and left-right balance of a scan, measured in your browser. Not a diagnosis.",
    cta: "Check an image",
    icon: ScanLine,
  },
  {
    href: "/settings",
    title: "AI layer",
    body: "Reads your whole description instead of matching words, and explains the reasoning in sentences about your case. The emergency checks, medicine conflicts and the 85% cap stay in this app's own code.",
    cta: "See what AI adds",
    icon: Sparkles,
  },
];

const FAQ = [
  {
    q: "Does this diagnose me?",
    a: "No. It lists plausible explanations and flags warning signs so you can talk to a clinician with better questions. Nothing here replaces an examination.",
  },
  {
    q: "Why does confidence stop at 85%?",
    a: "A symptom description is incomplete evidence. The ceiling is enforced in the scoring code so the tool can never present a guess as certainty.",
  },
  {
    q: "Where does my data go?",
    a: "The assessment runs on the server that hosts this page and is not written to a database. Saved cases live in your browser only. An image is measured on your device and never uploaded.",
  },
  {
    q: "What is the AI enhancement?",
    a: "An optional, session-only Google Gemini key that adds a second pass of reasoning on top of the rule engine. Leave it off and everything still works.",
  },
];

export default function HomePage() {
  return (
    <>
      <section className="hero on-ink">
        <div className="container hero-inner">
          <div>
            <p className="eyebrow mb-5">Symptoms · medicines · image quality</p>
            <h1 className="display">Understand the symptoms before the appointment.</h1>
            <p className="lede mt-5">
              Describe what is happening and get three plausible explanations, the warning signs that
              mean stop reading and get help, and any conflict between the medicines you already take.
              Every score shows how it was reached.
            </p>
            <div className="hero-actions mt-8">
              <Link href="/assess" className="btn btn-primary btn-lg">
                Start assessment
                <ArrowRight className="h-4 w-4" aria-hidden="true" />
              </Link>
              <Link href="/assess?demo=demo-003-acute-stroke" className="btn btn-outline-ink btn-lg">
                Open a sample case
              </Link>
            </div>
            <div className="hero-facts mt-7">
              <span>
                <ShieldCheck className="h-3.5 w-3.5" aria-hidden="true" /> No account, no tracking
              </span>
              <span>
                <Timer className="h-3.5 w-3.5" aria-hidden="true" /> Answers in milliseconds
              </span>
              <span>
                <BookOpen className="h-3.5 w-3.5" aria-hidden="true" /> Reasoning shown, not hidden
              </span>
            </div>
          </div>

          <div className="preview" aria-hidden="true">
            <div className="preview-head">
              <span className="preview-title">Assessment summary</span>
              <span className="badge badge-emergency">Emergency</span>
            </div>
            <div className="pt-1">
              {PREVIEW.map((row) => (
                <div className="preview-row" key={row.rank}>
                  <span className="preview-rank">{row.rank}</span>
                  <span className="preview-name">{row.name}</span>
                  <span className="preview-score">{row.score}</span>
                  <span className="preview-bar">
                    <i
                      style={{
                        width: row.width,
                        background: row.alert ? "var(--rose-ink)" : undefined,
                      }}
                    />
                  </span>
                </div>
              ))}
            </div>
            <div className="preview-foot">
              <span>Confidence capped at 85%</span>
              <span className="mono">14 medicine pairs checked</span>
            </div>
          </div>
        </div>
      </section>

      <div className="container">
        <section className="section" aria-labelledby="tools-heading">
          <div className="section-head">
            <p className="eyebrow">What is inside</p>
            <h2 id="tools-heading" className="h1">
              Three tools and the AI layer that reads them
            </h2>
            <p className="body-sm">
              Each tool answers a single question and says what it cannot answer. The AI layer sits
              under the assessment: it reads your description as a whole, and it cannot lift a score
              above 85%, hide a warning sign or change the urgency level. Nothing is hidden behind a
              sign-up.
            </p>
          </div>

          <div className="tool-grid tool-grid-four">
            {TOOLS.map((tool) => {
              const Icon = tool.icon;
              return (
                <Link key={tool.href} href={tool.href} className="tool-card">
                  <span
                    className="inline-flex h-9 w-9 items-center justify-center rounded-lg"
                    style={{ background: "var(--teal-soft)", color: "var(--teal-dark)" }}
                  >
                    <Icon className="h-4.5 w-4.5" aria-hidden="true" />
                  </span>
                  <h3>{tool.title}</h3>
                  <p>{tool.body}</p>
                  <span className="go">
                    {tool.cta}
                    <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
                  </span>
                </Link>
              );
            })}
          </div>
        </section>

        <section className="section" aria-labelledby="how-heading">
          <div className="section-head">
            <p className="eyebrow">How it works</p>
            <h2 id="how-heading" className="h1">
              Three steps, no theatre
            </h2>
          </div>
          <div className="steps">
            <div className="step">
              <h3>Describe what is happening</h3>
              <p>
                Age, sex, the main concern, and one symptom per row with how long it has lasted.
                Medicines and vital signs are optional but sharpen the result.
              </p>
            </div>
            <div className="step">
              <h3>Read the reasoning</h3>
              <p>
                Each explanation shows the score, the exact clues that matched your words, and the
                tests a clinician would consider next.
              </p>
            </div>
            <div className="step">
              <h3>Take it to a clinician</h3>
              <p>
                Save, copy or print the summary. It is written to be read by a doctor, not just by
                you.
              </p>
            </div>
          </div>
        </section>

        <section className="section" aria-labelledby="limits-heading">
          <div className="split">
            <div className="split-main stack">
              <div className="section-head" style={{ marginBottom: 0 }}>
                <p className="eyebrow">Limits</p>
                <h2 id="limits-heading" className="h1">
                  What this will not do
                </h2>
              </div>
              <div className="card card-pad">
                <ul className="stack-sm text-sm" style={{ color: "var(--text-2)" }}>
                  <li>
                    <strong style={{ color: "var(--text)" }}>It does not diagnose.</strong> It ranks
                    possibilities from the words you typed, nothing more.
                  </li>
                  <li>
                    <strong style={{ color: "var(--text)" }}>It does not read scans.</strong> The
                    image check measures picture quality only, never disease.
                  </li>
                  <li>
                    <strong style={{ color: "var(--text)" }}>It is not a full formulary.</strong>{" "}
                    Fourteen neurological medicine pairs are modelled, so a clear result is not a
                    guarantee.
                  </li>
                  <li>
                    <strong style={{ color: "var(--text)" }}>It is not an emergency service.</strong>{" "}
                    If something is sudden and severe, call for help first.
                  </li>
                </ul>
              </div>
            </div>

            <aside className="rail">
              <div className="notice notice-danger">
                <div>
                  <strong>Call emergency services now</strong> if you see sudden weakness or numbness
                  on one side, a drooping face, slurred speech, a first seizure, or a sudden loss of
                  consciousness. Do not wait for this page.
                </div>
              </div>
              <div className="notice">
                <div>
                  <strong>Where the numbers come from.</strong> The rule engine scores eight
                  neurological conditions against your words, caps confidence at 85%, and applies
                  fourteen medicine-interaction checks on top.
                </div>
              </div>
            </aside>
          </div>
        </section>

        <section className="section" aria-labelledby="samples-heading">
          <div className="section-head">
            <p className="eyebrow">Samples</p>
            <h2 id="samples-heading" className="h1">
              Start from a case that already exists
            </h2>
            <p className="body-sm">
              Six worked examples, from a headache that turns urgent to a stroke alert. Open
              one, read the report, then change the details to match your own.
            </p>
          </div>

          <div className="tool-grid">
            {DEMO_CASES.slice(0, 3).map((c) => (
              <Link key={c.case_id} href={`/assess?demo=${c.case_id}`} className="tool-card">
                <span className={`badge badge-${c.triage_hint}`}>
                  {TRIAGE_LABEL[c.triage_hint] ?? "Routine"}
                </span>
                <h3>{SAMPLE_NAMES[c.case_id] ?? c.short_label}</h3>
                <p>{c.expected_diagnosis}</p>
                <span className="go">
                  Open this case
                  <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
                </span>
              </Link>
            ))}
          </div>

          <details className="disclosure card card-pad mt-4">
            <summary className="flex items-center justify-between text-sm font-semibold">
              <span>See all {DEMO_CASES.length} sample cases</span>
              <ChevronDown className="chev h-4 w-4" aria-hidden="true" />
            </summary>
            <ul className="mt-3 stack-sm">
              {DEMO_CASES.map((c) => (
                <li key={c.case_id}>
                  <Link
                    href={`/assess?demo=${c.case_id}`}
                    className="flex items-center justify-between gap-3 py-1 text-sm"
                  >
                    <span style={{ color: "var(--text)" }}>{SAMPLE_NAMES[c.case_id] ?? c.short_label}</span>
                    <span className={`badge badge-${c.triage_hint}`}>
                      {TRIAGE_LABEL[c.triage_hint] ?? "Routine"}
                    </span>
                  </Link>
                </li>
              ))}
            </ul>
          </details>
        </section>

        <section className="section" aria-labelledby="faq-heading">
          <div className="section-head">
            <p className="eyebrow">Questions</p>
            <h2 id="faq-heading" className="h1">
              The four things people ask first
            </h2>
          </div>
          <div className="stack-sm">
            {FAQ.map((item) => (
              <details key={item.q} className="disclosure card card-pad">
                <summary className="flex items-center justify-between gap-3 text-sm font-semibold">
                  <span>{item.q}</span>
                  <ChevronDown className="chev h-4 w-4 shrink-0" aria-hidden="true" />
                </summary>
                <p className="body-sm mt-3">{item.a}</p>
              </details>
            ))}
          </div>
        </section>
      </div>
    </>
  );
}
