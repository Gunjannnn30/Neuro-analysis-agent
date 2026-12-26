import Link from "next/link";
import {
  ArrowRight,
  BookOpen,
  ChevronDown,
  ClipboardPlus,
  History,
  PhoneCall,
  Pill,
  ScanLine,
  ShieldCheck,
} from "lucide-react";
import { DEMO_CASES } from "@/lib/demo-cases";
import { TriageBadge } from "@/components/Badge";

const STARTER_CASE_META: Record<string, { title: string; summary: string }> = {
  "demo-003-acute-stroke": {
    title: "Sudden weakness & slurred speech",
    summary: "66-year-old man with possible stroke warning signs and blood-thinner conflict.",
  },
  "demo-001-chronic-migraine": {
    title: "Frequent one-sided headaches",
    summary: "45-year-old woman with severe throbbing headaches and light sensitivity.",
  },
  "demo-006-parkinsons": {
    title: "Slowness & hand tremor at rest",
    summary: "70-year-old man with gradual stiffness and a medication safety warning.",
  },
  "demo-002-hemiplegic-migraine": {
    title: "Migraine with temporary weakness",
    summary: "57-year-old woman with recurring aura, speech trouble, and one-sided weakness.",
  },
  "demo-004-multiple-sclerosis": {
    title: "Heat sensitivity, fatigue & numbness",
    summary: "35-year-old woman with multi-year vision changes and balance issues.",
  },
  "demo-005-epilepsy": {
    title: "Repeated sudden seizures",
    summary: "25-year-old woman with new-onset generalized seizures and low oxygen.",
  },
};

export default function HomePage() {
  const featuredIds = [
    "demo-003-acute-stroke",
    "demo-001-chronic-migraine",
    "demo-006-parkinsons",
  ];
  const featuredCases = DEMO_CASES.filter((c) => featuredIds.includes(c.case_id));
  const moreCases = DEMO_CASES.filter((c) => !featuredIds.includes(c.case_id));

  return (
    <div className="space-y-12">
      {/* Calm, focused hero — one obvious primary action above the fold */}
      <section className="py-4 sm:py-8">
        <div className="max-w-2xl">
          <h1 className="text-3xl sm:text-4xl font-bold tracking-tight text-slate-900 leading-tight">
            Organize neurological symptoms and spot safety risks clearly.
          </h1>
          <p className="mt-4 text-base sm:text-lg text-slate-600 leading-relaxed">
            Enter symptoms and medicines to get a ranked list of possible causes (a{" "}
            <strong className="font-medium text-slate-800">differential diagnosis</strong>
            ), urgency level, and medication warnings — built to support a doctor, never replace one.
          </p>

          <div className="mt-7 flex flex-col sm:flex-row sm:items-center gap-3">
            <Link
              href="/assess"
              className="inline-flex items-center justify-center gap-2 min-h-[48px] px-6 rounded-lg bg-teal-700 text-white text-sm font-semibold hover:bg-teal-800 transition-colors shadow-sm"
            >
              Start an assessment
              <ArrowRight className="h-4 w-4" aria-hidden="true" />
            </Link>
            <a
              href="#sample-cases"
              className="inline-flex items-center justify-center gap-2 min-h-[48px] px-5 rounded-lg bg-white text-slate-800 text-sm font-semibold border border-slate-300 hover:bg-slate-50 transition-colors"
            >
              Try a sample case
            </a>
          </div>

          <p className="mt-5 text-xs sm:text-sm text-rose-900 bg-rose-50 border border-rose-200 rounded-lg px-4 py-3 flex items-start gap-2.5 leading-relaxed">
            <PhoneCall className="h-4 w-4 text-rose-700 shrink-0 mt-0.5" aria-hidden="true" />
            <span>
              <strong>Emergency signs?</strong> Sudden face drooping, arm weakness, slurred speech, or a seizure need immediate emergency medical care — do not rely on this tool.
            </span>
          </p>
        </div>
      </section>

      {/* What you can do — 3 calm task groups */}
      <section aria-labelledby="tasks-heading">
        <div className="mb-5">
          <h2 id="tasks-heading" className="text-xl font-semibold text-slate-900">
            What would you like to do?
          </h2>
          <p className="text-sm text-slate-600 mt-1">
            Each tool explains medical terms in plain English where you use them.
          </p>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          {/* Group 1: Symptoms */}
          <div className="bg-white rounded-xl border border-slate-200 p-6 flex flex-col justify-between">
            <div>
              <div className="w-10 h-10 rounded-lg bg-teal-50 text-teal-800 flex items-center justify-center mb-4">
                <ClipboardPlus className="h-5 w-5" aria-hidden="true" />
              </div>
              <h3 className="text-base font-semibold text-slate-900">
                Review symptoms
              </h3>
              <p className="text-sm text-slate-600 mt-2 leading-relaxed">
                Get the top 3 possible conditions, an urgency rating (triage), and next steps to discuss with a clinician.
              </p>
            </div>
            <Link
              href="/assess"
              className="mt-5 inline-flex items-center gap-1.5 min-h-[40px] text-sm font-semibold text-teal-800 hover:text-teal-900 underline underline-offset-4 decoration-teal-300"
            >
              Start assessment <ArrowRight className="h-4 w-4" aria-hidden="true" />
            </Link>
          </div>

          {/* Group 2: Medications & Scans */}
          <div className="bg-white rounded-xl border border-slate-200 p-6 flex flex-col justify-between">
            <div>
              <div className="w-10 h-10 rounded-lg bg-teal-50 text-teal-800 flex items-center justify-center mb-4">
                <Pill className="h-5 w-5" aria-hidden="true" />
              </div>
              <h3 className="text-base font-semibold text-slate-900">
                Check medicines &amp; images
              </h3>
              <p className="text-sm text-slate-600 mt-2 leading-relaxed">
                Spot risky medication combinations, or check brightness and balance of an uploaded brain image (quality check only — not a diagnosis).
              </p>
            </div>
            <div className="mt-5 flex flex-wrap gap-x-4 gap-y-2">
              <Link
                href="/drugs"
                className="inline-flex items-center gap-1.5 min-h-[40px] text-sm font-semibold text-teal-800 hover:text-teal-900 underline underline-offset-4 decoration-teal-300"
              >
                Check medicines
              </Link>
              <Link
                href="/imaging"
                className="inline-flex items-center gap-1.5 min-h-[40px] text-sm font-medium text-slate-700 hover:text-teal-800 underline underline-offset-4 decoration-slate-300"
              >
                <ScanLine className="h-3.5 w-3.5" aria-hidden="true" />
                Image check
              </Link>
            </div>
          </div>

          {/* Group 3: History & Help */}
          <div className="bg-white rounded-xl border border-slate-200 p-6 flex flex-col justify-between">
            <div>
              <div className="w-10 h-10 rounded-lg bg-teal-50 text-teal-800 flex items-center justify-center mb-4">
                <History className="h-5 w-5" aria-hidden="true" />
              </div>
              <h3 className="text-base font-semibold text-slate-900">
                Saved work &amp; guide
              </h3>
              <p className="text-sm text-slate-600 mt-2 leading-relaxed">
                Reopen cases saved privately in your browser, or browse simple definitions for every medical and technical term.
              </p>
            </div>
            <div className="mt-5 flex flex-wrap gap-x-4 gap-y-2">
              <Link
                href="/history"
                className="inline-flex items-center gap-1.5 min-h-[40px] text-sm font-semibold text-teal-800 hover:text-teal-900 underline underline-offset-4 decoration-teal-300"
              >
                View history
              </Link>
              <Link
                href="/security"
                className="inline-flex items-center gap-1.5 min-h-[40px] text-sm font-medium text-slate-700 hover:text-teal-800 underline underline-offset-4 decoration-slate-300"
              >
                <BookOpen className="h-3.5 w-3.5" aria-hidden="true" />
                Read guide
              </Link>
            </div>
          </div>
        </div>
      </section>

      {/* Starter sample cases (3 shown, 3 expandable) */}
      <section id="sample-cases" className="scroll-mt-24" aria-labelledby="samples-heading">
        <div className="mb-5">
          <h2 id="samples-heading" className="text-xl font-semibold text-slate-900">
            Try a sample case
          </h2>
          <p className="text-sm text-slate-600 mt-1">
            Not sure what to enter? Pick a fictionalized example adapted from published medical literature.
          </p>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          {featuredCases.map((c) => {
            const meta = STARTER_CASE_META[c.case_id];
            return (
              <Link
                key={c.case_id}
                href={`/assess?demo=${c.case_id}`}
                className="group bg-white rounded-xl border border-slate-200 p-5 hover:border-teal-400 transition-colors flex flex-col justify-between gap-4"
              >
                <div>
                  <div className="mb-2.5">
                    <TriageBadge level={c.triage_hint} />
                  </div>
                  <h3 className="text-sm font-semibold text-slate-900 group-hover:text-teal-900">
                    {meta?.title ?? c.short_label}
                  </h3>
                  <p className="text-xs text-slate-600 mt-1.5 leading-relaxed">
                    {meta?.summary ?? c.payload.chief_complaint}
                  </p>
                </div>
                <span className="inline-flex items-center gap-1 text-xs font-semibold text-teal-800">
                  Open this case <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
                </span>
              </Link>
            );
          })}
        </div>

        <details className="mt-4 group bg-white rounded-xl border border-slate-200">
          <summary className="disclosure-summary cursor-pointer px-5 py-3.5 flex items-center justify-between text-sm font-medium text-slate-800 hover:bg-slate-50 rounded-xl">
            <span>Show 3 more sample cases</span>
            <ChevronDown
              className="h-4 w-4 text-slate-500 transition-transform group-open:rotate-180"
              aria-hidden="true"
            />
          </summary>
          <div className="px-5 pb-5 pt-2 grid grid-cols-1 md:grid-cols-3 gap-4 border-t border-slate-100">
            {moreCases.map((c) => {
              const meta = STARTER_CASE_META[c.case_id];
              return (
                <Link
                  key={c.case_id}
                  href={`/assess?demo=${c.case_id}`}
                  className="group rounded-lg bg-slate-50 border border-slate-200 p-4 hover:border-teal-400 hover:bg-white transition-colors flex flex-col justify-between gap-3"
                >
                  <div>
                    <div className="mb-2">
                      <TriageBadge level={c.triage_hint} />
                    </div>
                    <h3 className="text-sm font-semibold text-slate-900">
                      {meta?.title ?? c.short_label}
                    </h3>
                    <p className="text-xs text-slate-600 mt-1 leading-relaxed">
                      {meta?.summary ?? c.payload.chief_complaint}
                    </p>
                  </div>
                  <span className="inline-flex items-center gap-1 text-xs font-semibold text-teal-800">
                    Open case <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
                  </span>
                </Link>
              );
            })}
          </div>
        </details>
      </section>

      {/* Expandable transparency & technical details — keeps Overview calm */}
      <details className="group bg-white rounded-xl border border-slate-200">
        <summary className="disclosure-summary cursor-pointer px-6 py-4 flex items-center justify-between gap-4 hover:bg-slate-50 rounded-xl">
          <span className="flex items-center gap-3">
            <ShieldCheck className="h-5 w-5 text-teal-700 shrink-0" aria-hidden="true" />
            <span>
              <span className="block text-sm font-semibold text-slate-900">
                How safety, privacy, and technology work
              </span>
              <span className="block text-xs text-slate-600">
                Optional reading on our 85% certainty limit, local storage, and technical safeguards.
              </span>
            </span>
          </span>
          <ChevronDown
            className="h-4 w-4 text-slate-500 shrink-0 transition-transform group-open:rotate-180"
            aria-hidden="true"
          />
        </summary>

        <div className="px-6 pb-6 pt-4 border-t border-slate-100 space-y-5 text-sm text-slate-700">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div className="rounded-lg bg-slate-50 border border-slate-200 p-4">
              <h3 className="font-semibold text-slate-900 text-sm">
                Why confidence stops at 85%
              </h3>
              <p className="text-xs text-slate-600 mt-1 leading-relaxed">
                Reading typed symptoms cannot replace a physical exam, lab work, or brain scans. Capping scores at 85% ensures every result asks for human medical review.
              </p>
            </div>
            <div className="rounded-lg bg-slate-50 border border-slate-200 p-4">
              <h3 className="font-semibold text-slate-900 text-sm">
                Your privacy &amp; local images
              </h3>
              <p className="text-xs text-slate-600 mt-1 leading-relaxed">
                Saved cases live only in your own browser storage. Uploaded images are analyzed directly inside your browser and are never sent to a remote server.
              </p>
            </div>
            <div className="rounded-lg bg-slate-50 border border-slate-200 p-4">
              <h3 className="font-semibold text-slate-900 text-sm">
                16-layer input safety checks
              </h3>
              <p className="text-xs text-slate-600 mt-1 leading-relaxed">
                Typed notes are validated for realistic ranges and scrubbed against unsafe instructions or HTML scripts before analysis.
              </p>
            </div>
            <div className="rounded-lg bg-slate-50 border border-slate-200 p-4">
              <h3 className="font-semibold text-slate-900 text-sm">
                Curated drug &amp; speed features
              </h3>
              <p className="text-xs text-slate-600 mt-1 leading-relaxed">
                Screens 14 high-priority neurological drug pairs (matching drug families like SSRIs and NSAIDs) and temporarily caches repeated identical requests for speed.
              </p>
            </div>
          </div>

          <div className="flex flex-wrap gap-4 text-xs font-semibold pt-1">
            <Link
              href="/security?tab=glossary"
              className="text-teal-800 hover:underline underline-offset-2"
            >
              Browse plain-English glossary →
            </Link>
            <Link
              href="/security?tab=security"
              className="text-slate-700 hover:text-teal-800 underline underline-offset-2"
            >
              Open technical safety lab →
            </Link>
            <Link
              href="/history"
              className="text-slate-700 hover:text-teal-800 underline underline-offset-2"
            >
              View speed &amp; cache metrics →
            </Link>
          </div>
        </div>
      </details>
    </div>
  );
}
