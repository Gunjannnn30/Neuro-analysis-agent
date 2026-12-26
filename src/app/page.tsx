import Link from "next/link";
import {
  ArrowRight,
  BookOpen,
  ClipboardPlus,
  Cpu,
  Database,
  Pill,
  ScanLine,
  ShieldCheck,
  Zap,
} from "lucide-react";
import { DEMO_CASES } from "@/lib/demo-cases";
import { getInteractionStats } from "@/lib/medical-knowledge";
import { SECURITY_LAYERS } from "@/lib/sanitizer";
import { TriageBadge } from "@/components/Badge";

export default function HomePage() {
  const drugStats = getInteractionStats();

  const modules = [
    {
      href: "/assess",
      icon: ClipboardPlus,
      title: "Differential Diagnosis",
      description:
        "Submit symptoms, vitals, history, and medications to get a ranked top-3 differential with ICD-10-CM codes, red-flag triage, and an enforced 85% confidence ceiling.",
    },
    {
      href: "/drugs",
      icon: Pill,
      title: "Drug Interaction Safety",
      description: `Checks ${drugStats.total} curated neurological drug pairs with drug-class alias resolution (SSRIs, triptans, NSAIDs, opioids, MAO-Is) sorted by clinical severity.`,
    },
    {
      href: "/imaging",
      icon: ScanLine,
      title: "Imaging QA Inspector",
      description:
        "Upload MRI/CT slices (or load a synthetic axial phantom) to inspect real brightness histograms, contrast metrics, and left-right hemisphere intensity symmetry.",
    },
    {
      href: "/security",
      icon: ShieldCheck,
      title: "Security Lab & Glossary",
      description: `Test all ${SECURITY_LAYERS.length} prompt-injection & XSS defense layers live, mint/verify HS256 JWT tokens with 7 security checks, and browse plain-English definitions.`,
    },
  ];

  return (
    <div className="space-y-10">
      {/* Hero section — clear, calm, immediately understandable */}
      <section className="bg-white rounded-2xl border border-slate-200 shadow-sm p-8 sm:p-10">
        <div className="max-w-3xl">
          <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-teal-50 border border-teal-200 text-teal-800 text-xs font-semibold mb-4">
            <Cpu className="h-3.5 w-3.5" />
            AI-Assisted Neurological Decision Support
          </div>
          <h1 className="text-3xl sm:text-4xl font-bold tracking-tight text-slate-900">
            Analyze neurological cases safely, transparently, and fast.
          </h1>
          <p className="mt-4 text-base text-slate-600 leading-relaxed">
            <strong>NeuroAnalysis Agent</strong> turns raw symptoms, vital signs, medical history, and medication lists into structured clinical reasoning — complete with{" "}
            <strong className="text-slate-800">top-3 differential diagnoses</strong>,{" "}
            <strong className="text-slate-800">drug interaction alerts</strong>,{" "}
            <strong className="text-slate-800">red-flag stroke/seizure triage</strong>,{" "}
            <strong className="text-slate-800">response caching</strong>, and{" "}
            <strong className="text-slate-800">16-layer prompt-injection defense</strong>.
          </p>

          <div className="mt-6 flex flex-wrap items-center gap-3">
            <Link
              href="/assess"
              className="inline-flex items-center gap-2 px-5 py-2.5 rounded-lg bg-teal-700 text-white text-sm font-semibold hover:bg-teal-800 transition-colors shadow-sm"
            >
              Start Case Assessment
              <ArrowRight className="h-4 w-4" />
            </Link>
            <Link
              href="/drugs"
              className="inline-flex items-center gap-2 px-5 py-2.5 rounded-lg bg-white text-slate-800 text-sm font-semibold border border-slate-300 hover:bg-slate-50 transition-colors"
            >
              Check Drug Interactions
            </Link>
            <Link
              href="/security?tab=glossary"
              className="inline-flex items-center gap-1.5 px-4 py-2.5 rounded-lg text-slate-600 text-sm font-medium hover:text-teal-800 hover:bg-teal-50 transition-colors"
            >
              <BookOpen className="h-4 w-4" />
              Read Glossary
            </Link>
          </div>
        </div>

        {/* Live system metrics strip */}
        <div className="mt-8 pt-6 border-t border-slate-100 grid grid-cols-2 lg:grid-cols-4 gap-4">
          <div className="rounded-xl bg-slate-50 border border-slate-100 p-4">
            <div className="text-xs font-medium text-slate-500">Curated Drug Pairs</div>
            <div className="text-2xl font-bold text-slate-900 mt-1 tabular-nums">{drugStats.total}</div>
            <div className="text-[11px] text-slate-500 mt-0.5">
              {drugStats.contraindicated} contraindicated · {drugStats.severe} severe
            </div>
          </div>
          <div className="rounded-xl bg-slate-50 border border-slate-100 p-4">
            <div className="text-xs font-medium text-slate-500">Security Layers</div>
            <div className="text-2xl font-bold text-slate-900 mt-1 tabular-nums">{SECURITY_LAYERS.length}</div>
            <div className="text-[11px] text-slate-500 mt-0.5">
              Prompt injection &amp; XSS guard
            </div>
          </div>
          <div className="rounded-xl bg-slate-50 border border-slate-100 p-4">
            <div className="text-xs font-medium text-slate-500">Confidence Ceiling</div>
            <div className="text-2xl font-bold text-slate-900 mt-1 tabular-nums">85%</div>
            <div className="text-[11px] text-slate-500 mt-0.5">
              Hard-capped to require clinician review
            </div>
          </div>
          <div className="rounded-xl bg-slate-50 border border-slate-100 p-4">
            <div className="text-xs font-medium text-slate-500">Peer-Reviewed Cases</div>
            <div className="text-2xl font-bold text-slate-900 mt-1 tabular-nums">{DEMO_CASES.length}</div>
            <div className="text-[11px] text-slate-500 mt-0.5">
              One-click load from PMC / Frontiers
            </div>
          </div>
        </div>
      </section>

      {/* Core Modules */}
      <section>
        <div className="mb-4">
          <h2 className="text-xl font-semibold text-slate-900">Explore the Platform</h2>
          <p className="text-sm text-slate-500 mt-0.5">
            Four tightly integrated tools designed to be intuitive on first visit.
          </p>
        </div>
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {modules.map(({ href, icon: Icon, title, description }) => (
            <Link
              key={href}
              href={href}
              className="group bg-white rounded-xl border border-slate-200 p-6 hover:border-teal-300 hover:shadow-sm transition-all flex flex-col justify-between"
            >
              <div>
                <div className="w-10 h-10 rounded-lg bg-teal-50 border border-teal-100 text-teal-700 flex items-center justify-center mb-4">
                  <Icon className="h-5 w-5" />
                </div>
                <h3 className="text-base font-semibold text-slate-900 group-hover:text-teal-800 transition-colors">
                  {title}
                </h3>
                <p className="text-sm text-slate-600 mt-1.5 leading-relaxed">
                  {description}
                </p>
              </div>
              <div className="mt-4 inline-flex items-center gap-1 text-xs font-semibold text-teal-700">
                Open tool <ArrowRight className="h-3.5 w-3.5 group-hover:translate-x-0.5 transition-transform" />
              </div>
            </Link>
          ))}
        </div>
      </section>

      {/* One-Click Peer-Reviewed Demo Cases */}
      <section>
        <div className="flex flex-wrap items-end justify-between gap-2 mb-4">
          <div>
            <h2 className="text-xl font-semibold text-slate-900">Try a Peer-Reviewed Case</h2>
            <p className="text-sm text-slate-500 mt-0.5">
              Click any case below to launch it pre-filled inside the Clinical Assessment workspace.
            </p>
          </div>
          <Link href="/assess" className="text-xs font-semibold text-teal-700 hover:underline">
            Enter a custom case →
          </Link>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          {DEMO_CASES.map((c) => (
            <Link
              key={c.case_id}
              href={`/assess?demo=${c.case_id}`}
              className="bg-white rounded-xl border border-slate-200 p-5 hover:border-teal-300 hover:shadow-sm transition-all flex flex-col justify-between gap-3"
            >
              <div>
                <div className="flex items-center justify-between gap-2 mb-2">
                  <span className="text-[11px] font-semibold uppercase tracking-wide text-slate-500">
                    {c.category}
                  </span>
                  <TriageBadge level={c.triage_hint} />
                </div>
                <h3 className="text-sm font-semibold text-slate-900">{c.case_name}</h3>
                <p className="text-xs text-slate-600 mt-1 line-clamp-2">
                  {c.payload.chief_complaint}
                </p>
              </div>
              <div className="pt-2 border-t border-slate-100 flex items-center justify-between text-[11px] text-slate-500">
                <span className="truncate pr-2">{c.payload.symptoms.length} symptoms · {c.payload.patient_info.current_medications.length} meds</span>
                <span className="text-teal-700 font-semibold shrink-0">Load →</span>
              </div>
            </Link>
          ))}
        </div>
      </section>

      {/* Plain-English Architecture Flow */}
      <section className="bg-white rounded-2xl border border-slate-200 p-6 sm:p-8">
        <h2 className="text-lg font-semibold text-slate-900 mb-1">
          How Every Request Flows Through the System
        </h2>
        <p className="text-sm text-slate-500 mb-5">
          Transparent pipeline built for safety, reproducibility, and low latency.
        </p>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3 text-xs">
          {[
            {
              step: "1",
              icon: ShieldCheck,
              title: "Validate & Sanitize",
              detail: "Zod enforces strict field ranges while 16 regex layers redact prompt injections and HTML/XSS.",
            },
            {
              step: "2",
              icon: Zap,
              title: "SHA-256 Cache Lookup",
              detail: "Normalized requests hash to a deterministic key. Identical queries return in <1 ms.",
            },
            {
              step: "3",
              icon: Cpu,
              title: "Clinical Reasoning",
              detail: "Weighted neurological scorer (or optional Gemini API) ranks top 3 DDx, strictly capped at 85%.",
            },
            {
              step: "4",
              icon: Database,
              title: "Drug & Triage Overlay",
              detail: "Class-aware drug interaction check and FAST/seizure/hypoxia red flags attach to the report.",
            },
          ].map(({ step, icon: Icon, title, detail }) => (
            <div key={step} className="rounded-xl bg-slate-50 border border-slate-200/70 p-4">
              <div className="flex items-center gap-2 mb-2">
                <span className="w-5 h-5 rounded-full bg-teal-700 text-white text-[10px] font-bold flex items-center justify-center">
                  {step}
                </span>
                <Icon className="h-4 w-4 text-teal-700" />
                <span className="font-semibold text-slate-900">{title}</span>
              </div>
              <p className="text-slate-600 leading-relaxed">{detail}</p>
            </div>
          ))}
        </div>
      </section>
    </div>
  );
}
