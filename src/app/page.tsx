import Link from "next/link";
import { ArrowRight, ChevronDown, PhoneCall } from "lucide-react";
import { DEMO_CASES } from "@/lib/demo-cases";

const PLAIN_SAMPLE_NAMES: Record<string, string> = {
  "demo-003-acute-stroke": "Sudden weakness & slurred speech (Emergency)",
  "demo-001-chronic-migraine": "Frequent one-sided headaches (Routine)",
  "demo-006-parkinsons": "Hand tremor at rest & slowness (Emergency — drug conflict)",
  "demo-002-hemiplegic-migraine": "Migraine with temporary weakness (Urgent)",
  "demo-004-multiple-sclerosis": "Heat sensitivity, fatigue & numbness (Urgent)",
  "demo-005-epilepsy": "Repeated sudden seizures (Emergency)",
};

export default function HomePage() {
  return (
    <div className="max-w-2xl space-y-12 py-4 sm:py-8">
      {/* First screen: title, one sentence, one button, one small link, clear warning */}
      <section className="space-y-6">
        <div className="space-y-3">
          <h1 className="text-3xl sm:text-4xl font-bold tracking-tight text-slate-900">
            Organize neurological symptoms
          </h1>
          <p className="text-base sm:text-lg text-slate-600 leading-relaxed">
            Enter symptoms to see possible causes, urgency warnings, and medicine conflicts — always for review with a doctor.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-x-6 gap-y-3">
          <Link
            href="/assess"
            className="inline-flex items-center justify-center gap-2 min-h-[48px] px-6 rounded-lg bg-teal-700 text-white text-sm font-semibold hover:bg-teal-800 transition-colors shadow-sm"
          >
            Start assessment
            <ArrowRight className="h-4 w-4" aria-hidden="true" />
          </Link>
          <Link
            href="/assess?demo=demo-003-acute-stroke"
            className="inline-flex items-center min-h-[44px] text-sm font-medium text-teal-800 hover:text-teal-950 underline underline-offset-4 decoration-teal-300"
          >
            Try one example
          </Link>
        </div>

        <p className="text-sm text-rose-950 bg-rose-50 border border-rose-200 rounded-lg px-4 py-3 flex items-start gap-2.5 leading-relaxed">
          <PhoneCall className="h-4 w-4 text-rose-700 shrink-0 mt-0.5" aria-hidden="true" />
          <span>
            <strong>Not a medical device.</strong> Call emergency services immediately for sudden weakness, facial droop, speech trouble, or a seizure.
          </span>
        </p>
      </section>

      {/* Remaining sample cases hidden behind one disclosure */}
      <details className="group border-t border-slate-200 pt-4">
        <summary className="disclosure-summary cursor-pointer inline-flex items-center gap-2 min-h-[40px] text-sm font-medium text-slate-800 hover:text-teal-800">
          <span>Browse sample cases</span>
          <ChevronDown
            className="h-4 w-4 text-slate-500 transition-transform group-open:rotate-180"
            aria-hidden="true"
          />
        </summary>
        <ul className="mt-3 space-y-2 pl-0.5">
          {DEMO_CASES.map((c) => (
            <li key={c.case_id}>
              <Link
                href={`/assess?demo=${c.case_id}`}
                className="inline-flex items-center min-h-[36px] text-sm text-slate-700 hover:text-teal-800 underline underline-offset-2 decoration-slate-300"
              >
                {PLAIN_SAMPLE_NAMES[c.case_id] ?? c.short_label}
              </Link>
            </li>
          ))}
        </ul>
      </details>

      {/* Quiet secondary tools — simple text links, zero cards */}
      <section aria-labelledby="other-tools-heading" className="border-t border-slate-200 pt-6">
        <h2 id="other-tools-heading" className="text-xs font-semibold uppercase tracking-wider text-slate-600 mb-3">
          Other tools
        </h2>
        <ul className="space-y-2.5 text-sm">
          <li>
            <Link
              href="/drugs"
              className="font-medium text-slate-900 hover:text-teal-800 underline underline-offset-2 decoration-slate-300"
            >
              Medicine check
            </Link>
            <span className="text-slate-600"> — see if two or more medicines conflict</span>
          </li>
          <li>
            <Link
              href="/imaging"
              className="font-medium text-slate-900 hover:text-teal-800 underline underline-offset-2 decoration-slate-300"
            >
              Image quality check
            </Link>
            <span className="text-slate-600"> — inspect brightness and balance of an image file (not a scan reading)</span>
          </li>
          <li>
            <Link
              href="/history"
              className="font-medium text-slate-900 hover:text-teal-800 underline underline-offset-2 decoration-slate-300"
            >
              Saved cases
            </Link>
            <span className="text-slate-600"> — reopen reports kept privately in this browser</span>
          </li>
          <li>
            <Link
              href="/security"
              className="font-medium text-slate-900 hover:text-teal-800 underline underline-offset-2 decoration-slate-300"
            >
              Guide
            </Link>
            <span className="text-slate-600"> — plain-English definitions for medical and technical words</span>
          </li>
        </ul>
      </section>
    </div>
  );
}
