"use client";

import React, { useState } from "react";
import Link from "next/link";
import {
  AlertOctagon,
  AlertTriangle,
  BookmarkCheck,
  BookmarkPlus,
  Check,
  CheckCircle2,
  ChevronDown,
  ChevronUp,
  Copy,
  Download,
  Info,
  Lightbulb,
  ListChecks,
  Pill,
  Printer,
  ShieldCheck,
} from "lucide-react";
import {
  BarChart,
  Bar,
  XAxis,
  YAxis,
  Tooltip,
  ResponsiveContainer,
  ReferenceLine,
  Cell,
} from "recharts";
import type { DiagnosisResponse } from "@/lib/types";
import { SeverityBadge, TriageBadge } from "./Badge";
import { downloadJsonFile, formatPercent } from "@/lib/utils";

interface Props {
  result: DiagnosisResponse;
  onSaveCase?: () => void;
  isSaved?: boolean;
}

const TRIAGE_EXPLANATION = {
  emergency:
    "Urgent warning signs detected. Seek immediate emergency care before anything else.",
  urgent:
    "Should be evaluated promptly by a doctor or neurologist to rule out serious causes.",
  routine:
    "No immediate emergency signs found in these notes. Discuss with a doctor at a routine visit.",
};

export function DiagnosisResultsPanel({ result, onSaveCase, isSaved }: Props) {
  const [expandedIdx, setExpandedIdx] = useState<number>(0);
  const [copied, setCopied] = useState(false);

  const handleCopySummary = async () => {
    const top = result.diagnosis[0];
    const text = [
      `NeuroAnalysis Summary (${result.case_id})`,
      `Urgency (triage): ${result.triage_level.toUpperCase()}`,
      `Overall confidence: ${formatPercent(result.confidence, 0)} (max 85%)`,
      top ? `Top possibility: ${top.condition} (${top.icd10})` : "",
      result.red_flags.length > 0
        ? `Warning signs: ${result.red_flags.map((f) => f.title).join("; ")}`
        : "",
      result.drug_interactions.length > 0
        ? `Medicine conflicts: ${result.drug_interactions.map((d) => `${d.drug1} + ${d.drug2} (${d.severity})`).join("; ")}`
        : "Medicine conflicts: None matched in 14-pair checklist.",
      `Disclaimer: ${result.disclaimer}`,
    ]
      .filter(Boolean)
      .join("\n");

    try {
      await navigator.clipboard.writeText(text);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch {
      // Clipboard unavailable in restricted contexts
    }
  };

  const shortLabel = (condition: string): string => {
    const clean = condition.split("(")[0].trim();
    const map: [string, string][] = [
      ["Acute Ischemic Stroke", "Acute Ischemic Stroke"],
      ["Type 3 Hemiplegic Migraine", "Hemiplegic Migraine"],
      ["Chronic Migraine", "Chronic Migraine"],
      ["Generalized Tonic-Clonic Seizures", "Generalized Seizures"],
      ["Relapsing-Remitting Multiple Sclerosis", "Multiple Sclerosis"],
      ["Early-Stage Parkinson", "Parkinson's Disease"],
      ["Cognitive Impairment", "Cognitive / Alzheimer's"],
      ["Peripheral Neuropathic", "Neuropathic Pain"],
    ];
    for (const [needle, label] of map) {
      if (clean.includes(needle)) return label;
    }
    return clean.length > 22 ? `${clean.slice(0, 21)}…` : clean;
  };

  const chartData = result.diagnosis.map((d, i) => ({
    name: `#${i + 1} ${shortLabel(d.condition)}`,
    fullCondition: d.condition,
    percent: Math.round(d.confidence * 100),
    icd10: d.icd10,
  }));

  const barColors = ["#0f766e", "#0284c7", "#64748b"];

  return (
    <div className="space-y-6 overflow-x-hidden" aria-live="polite">
      {/* Clean print-only header */}
      <div className="hidden print:block border-b border-slate-300 pb-3 mb-4">
        <div className="text-lg font-bold text-slate-900">NeuroAnalysis — Educational Assessment Summary</div>
        <div className="text-xs text-slate-600 mt-0.5">{result.disclaimer}</div>
      </div>

      {/* Summary Header Card */}
      <div className="bg-white rounded-xl border border-slate-200 p-6">
        <div className="flex flex-wrap items-start justify-between gap-4 border-b border-slate-100 pb-4">
          <div>
            <div className="flex flex-wrap items-center gap-2.5">
              <h2 className="text-xl font-semibold text-slate-900">
                Assessment Summary
              </h2>
              <TriageBadge level={result.triage_level} />
            </div>
            <p className="text-xs text-slate-600 mt-1.5">
              Created {new Date(result.timestamp).toLocaleString()} · Reference ID{" "}
              <span className="font-mono text-slate-800">{result.case_id}</span>
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2 no-print">
            {onSaveCase && (
              <button
                type="button"
                onClick={onSaveCase}
                disabled={isSaved}
                className="inline-flex items-center gap-1.5 min-h-[40px] px-3.5 rounded-lg text-xs font-semibold border border-teal-200 bg-teal-50 text-teal-900 hover:bg-teal-100 disabled:opacity-75 disabled:cursor-default transition-colors"
              >
                {isSaved ? (
                  <>
                    <BookmarkCheck className="h-4 w-4" aria-hidden="true" /> Saved
                  </>
                ) : (
                  <>
                    <BookmarkPlus className="h-4 w-4" aria-hidden="true" /> Save to history
                  </>
                )}
              </button>
            )}
            <button
              type="button"
              onClick={() => void handleCopySummary()}
              className="inline-flex items-center gap-1.5 min-h-[40px] px-3.5 rounded-lg text-xs font-medium border border-slate-300 bg-white text-slate-800 hover:bg-slate-50 transition-colors"
            >
              {copied ? (
                <>
                  <Check className="h-4 w-4 text-emerald-700" aria-hidden="true" /> Copied
                </>
              ) : (
                <>
                  <Copy className="h-4 w-4" aria-hidden="true" /> Copy summary
                </>
              )}
            </button>
            <button
              type="button"
              onClick={() => downloadJsonFile(`${result.case_id}.json`, result)}
              className="inline-flex items-center gap-1.5 min-h-[40px] px-3.5 rounded-lg text-xs font-medium border border-slate-300 bg-white text-slate-800 hover:bg-slate-50 transition-colors"
            >
              <Download className="h-4 w-4" aria-hidden="true" /> Download JSON
            </button>
            <button
              type="button"
              onClick={() => window.print()}
              className="inline-flex items-center gap-1.5 min-h-[40px] px-3.5 rounded-lg text-xs font-medium border border-slate-300 bg-white text-slate-800 hover:bg-slate-50 transition-colors"
            >
              <Printer className="h-4 w-4" aria-hidden="true" /> Print
            </button>
          </div>
        </div>

        {/* Plain-English summary of triage & confidence */}
        <div className="grid grid-cols-1 md:grid-cols-2 gap-5 pt-5">
          <div className="rounded-lg bg-slate-50 border border-slate-200 p-4">
            <div className="text-xs font-semibold text-slate-700 mb-1">
              Urgency level (triage):{" "}
              <span className="capitalize text-slate-900">{result.triage_level}</span>
            </div>
            <p className="text-xs text-slate-600 leading-relaxed">
              {TRIAGE_EXPLANATION[result.triage_level]}
            </p>
          </div>

          <div className="rounded-lg bg-slate-50 border border-slate-200 p-4">
            <div className="flex items-center justify-between mb-1.5">
              <span className="text-xs font-semibold text-slate-700">
                Overall confidence score
              </span>
              <span className="text-sm font-bold text-slate-900 tabular-nums">
                {formatPercent(result.confidence, 0)} of 85% max
              </span>
            </div>
            <div
              className="h-2.5 w-full bg-slate-200 rounded-full overflow-hidden"
              role="progressbar"
              aria-valuenow={Math.round(result.confidence * 100)}
              aria-valuemin={0}
              aria-valuemax={85}
              aria-label="Overall confidence score capped at 85 percent"
            >
              <div
                className="h-full bg-teal-700 rounded-full transition-all duration-500"
                style={{ width: `${Math.min(100, (result.confidence / 0.85) * 100)}%` }}
              />
            </div>
            <p className="text-xs text-slate-600 mt-1.5 leading-relaxed">
              Capped at <strong>85%</strong> so software never claims certainty without a doctor&apos;s exam.
            </p>
          </div>
        </div>
      </div>

      {/* Safe fallback notice when optional Gemini failed or rejected the key */}
      {result.ai_notice && (
        <div
          role="status"
          className="rounded-lg border border-amber-300 bg-amber-50 px-4 py-3 text-xs text-amber-950 flex items-start gap-2.5"
        >
          <AlertTriangle className="h-4 w-4 text-amber-800 shrink-0 mt-0.5" aria-hidden="true" />
          <span>{result.ai_notice}</span>
        </div>
      )}

      {/* Red Flag Emergency Alerts — ALWAYS prominent */}
      {result.red_flags.length > 0 && (
        <div className="space-y-3" role="alert">
          <h3 className="text-sm font-semibold text-slate-900">
            Important warning signs ({result.red_flags.length})
          </h3>
          {result.red_flags.map((flag) => (
            <div
              key={flag.code}
              className={
                flag.severity === "critical"
                  ? "rounded-xl border border-rose-300 bg-rose-50 p-4 flex items-start gap-3"
                  : "rounded-xl border border-amber-300 bg-amber-50 p-4 flex items-start gap-3"
              }
            >
              {flag.severity === "critical" ? (
                <AlertOctagon className="h-5 w-5 text-rose-700 shrink-0 mt-0.5" aria-hidden="true" />
              ) : (
                <AlertTriangle className="h-5 w-5 text-amber-800 shrink-0 mt-0.5" aria-hidden="true" />
              )}
              <div className="text-sm">
                <div
                  className={
                    flag.severity === "critical"
                      ? "font-semibold text-rose-950"
                      : "font-semibold text-amber-950"
                  }
                >
                  {flag.title}
                </div>
                <p
                  className={
                    flag.severity === "critical"
                      ? "text-rose-900 mt-0.5 text-xs leading-relaxed"
                      : "text-amber-900 mt-0.5 text-xs leading-relaxed"
                  }
                >
                  {flag.detail}
                </p>
                <p
                  className={
                    flag.severity === "critical"
                      ? "text-xs font-semibold text-rose-950 mt-1.5"
                      : "text-xs font-semibold text-amber-950 mt-1.5"
                  }
                >
                  What to do: {flag.action}
                </p>
              </div>
            </div>
          ))}
        </div>
      )}

      {/* Differential Diagnosis Ranking + Visual Chart */}
      <div className="bg-white rounded-xl border border-slate-200 p-6">
        <div className="mb-4">
          <h3 className="text-base font-semibold text-slate-900">
            Top 3 possible causes (differential diagnosis)
          </h3>
          <p className="text-xs text-slate-600 mt-1 leading-relaxed flex items-start gap-1.5">
            <Info className="h-3.5 w-3.5 text-slate-500 shrink-0 mt-0.5" aria-hidden="true" />
            <span>
              A <strong>differential diagnosis (DDx)</strong> is a shortlist of plausible conditions to discuss with a doctor. Select any row below to read why it matched.
            </span>
          </p>
        </div>

        {/* Mobile-friendly bar comparison (zero cramped SVG axes on narrow screens) */}
        <div className="sm:hidden mb-5 rounded-lg bg-slate-50 border border-slate-200 p-4 space-y-3">
          {chartData.map((entry, idx) => (
            <div key={entry.icd10} className="space-y-1">
              <div className="flex items-center justify-between gap-2 text-xs">
                <span className="font-medium text-slate-800 truncate">{entry.name}</span>
                <span className="font-bold text-slate-900 tabular-nums shrink-0">
                  {entry.percent}%
                </span>
              </div>
              <div className="relative h-2.5 w-full bg-slate-200 rounded-full overflow-hidden">
                <div
                  className="h-full rounded-full"
                  style={{
                    width: `${entry.percent}%`,
                    backgroundColor: barColors[idx] ?? "#64748b",
                  }}
                />
                <div
                  className="absolute top-0 bottom-0 w-0.5 bg-rose-700"
                  style={{ left: "85%" }}
                  aria-hidden="true"
                />
              </div>
            </div>
          ))}
          <p className="text-[11px] text-rose-800 font-medium pt-0.5">
            Red marker indicates the 85% maximum confidence ceiling.
          </p>
        </div>

        {/* Desktop Confidence Comparison Chart */}
        <div className="hidden sm:block h-52 w-full mb-5 rounded-lg bg-slate-50 border border-slate-200 p-3">
          <ResponsiveContainer width="100%" height="100%">
            <BarChart data={chartData} layout="vertical" margin={{ left: 6, right: 36, top: 24, bottom: 4 }}>
              <XAxis type="number" domain={[0, 100]} tick={{ fontSize: 11, fill: "#475569" }} unit="%" />
              <YAxis type="category" dataKey="name" width={185} tick={{ fontSize: 11, fill: "#1e293b" }} />
              <Tooltip
                formatter={(val: number, _name, item) => [
                  `${val}% (max 85%)`,
                  item?.payload?.fullCondition ?? "Confidence",
                ]}
                contentStyle={{
                  fontSize: "12px",
                  borderRadius: "8px",
                  border: "1px solid #cbd5e1",
                }}
              />
              <ReferenceLine
                x={85}
                stroke="#be123c"
                strokeDasharray="4 4"
                label={{
                  value: "85% Max",
                  position: "top",
                  offset: 6,
                  fontSize: 11,
                  fill: "#9f1239",
                  fontWeight: 600,
                }}
              />
              <Bar dataKey="percent" radius={[0, 6, 6, 0]} barSize={22}>
                {chartData.map((entry, idx) => (
                  <Cell key={entry.icd10} fill={barColors[idx] ?? "#64748b"} />
                ))}
              </Bar>
            </BarChart>
          </ResponsiveContainer>
        </div>

        {/* Expandable DDx Cards */}
        <div className="space-y-3">
          {result.diagnosis.map((dx, idx) => {
            const isOpen = expandedIdx === idx;
            return (
              <div
                key={dx.icd10 + idx}
                className="rounded-lg border border-slate-200 overflow-hidden"
              >
                <button
                  type="button"
                  aria-expanded={isOpen}
                  onClick={() => setExpandedIdx(isOpen ? -1 : idx)}
                  className="w-full px-4 py-3.5 min-h-[56px] bg-white hover:bg-slate-50 flex items-center justify-between gap-3 text-left"
                >
                  <div className="flex items-center gap-3 min-w-0">
                    <span className="w-6 h-6 rounded-full bg-teal-50 text-teal-900 border border-teal-200 text-xs font-bold flex items-center justify-center shrink-0">
                      {idx + 1}
                    </span>
                    <div className="min-w-0">
                      <div className="text-sm font-semibold text-slate-900">
                        {dx.condition}
                      </div>
                      <div className="text-xs text-slate-600">
                        Medical code: <span className="font-mono">{dx.icd10}</span>
                      </div>
                    </div>
                  </div>
                  <div className="flex items-center gap-3 shrink-0">
                    <span className="px-2.5 py-1 rounded-md bg-slate-100 text-slate-900 text-xs font-bold tabular-nums">
                      {formatPercent(dx.confidence)}
                    </span>
                    {isOpen ? (
                      <ChevronUp className="h-4 w-4 text-slate-500" aria-hidden="true" />
                    ) : (
                      <ChevronDown className="h-4 w-4 text-slate-500" aria-hidden="true" />
                    )}
                  </div>
                </button>

                {isOpen && (
                  <div className="px-4 pb-4 pt-3 bg-slate-50 border-t border-slate-200 space-y-3 text-sm">
                    <p className="text-slate-700 leading-relaxed">{dx.reasoning}</p>

                    <div>
                      <div className="text-xs font-semibold text-slate-700 mb-1.5">
                        Clues from your notes that matched
                      </div>
                      <div className="flex flex-wrap gap-1.5">
                        {dx.matched_evidence.map((ev) => (
                          <span
                            key={ev}
                            className="inline-flex items-center gap-1 px-2.5 py-1 rounded-md bg-white border border-teal-200 text-teal-900 text-xs"
                          >
                            <CheckCircle2 className="h-3.5 w-3.5 text-teal-700 shrink-0" aria-hidden="true" />
                            {ev}
                          </span>
                        ))}
                      </div>
                    </div>

                    <div>
                      <div className="text-xs font-semibold text-slate-700 mb-1.5">
                        Tests a doctor may consider
                      </div>
                      <ul className="space-y-1 text-xs text-slate-700 list-disc pl-5">
                        {dx.suggested_workup.map((item) => (
                          <li key={item}>{item}</li>
                        ))}
                      </ul>
                    </div>
                  </div>
                )}
              </div>
            );
          })}
        </div>
      </div>

      {/* Medication Interaction Warnings */}
      <div className="bg-white rounded-xl border border-slate-200 p-6">
        <div className="flex flex-wrap items-center justify-between gap-2 mb-3">
          <h3 className="text-base font-semibold text-slate-900 flex items-center gap-2">
            <Pill className="h-4 w-4 text-teal-700" aria-hidden="true" />
            Medication safety check
          </h3>
          <Link
            href="/drugs"
            className="text-xs font-semibold text-teal-800 hover:underline underline-offset-2"
          >
            Open full checker →
          </Link>
        </div>

        {result.drug_interactions.length === 0 ? (
          <div className="rounded-lg bg-emerald-50 border border-emerald-200 px-4 py-3 text-sm text-emerald-900 flex items-center gap-2">
            <CheckCircle2 className="h-4 w-4 shrink-0" aria-hidden="true" />
            No conflicts found in our 14-pair neurological checklist. Always ask a pharmacist to review your complete medication list.
          </div>
        ) : (
          <div className="space-y-3">
            {result.drug_interactions.map((di) => (
              <div
                key={di.id}
                className="rounded-lg border border-slate-200 p-4 bg-slate-50 space-y-2"
              >
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div className="text-sm font-semibold text-slate-900">
                    {di.drug1} + {di.drug2}
                    <span className="text-xs font-normal text-slate-600 ml-2">
                      (matched: {di.matched_input[0]} &amp; {di.matched_input[1]})
                    </span>
                  </div>
                  <SeverityBadge severity={di.severity} />
                </div>
                <p className="text-sm text-slate-800">{di.plain_explanation}</p>
                <p className="text-xs text-slate-600">
                  <strong>Why it happens:</strong> {di.mechanism}
                </p>
              </div>
            ))}
          </div>
        )}
      </div>

      {/* Guidelines, Risk Factors & Next Steps */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <div className="bg-white rounded-xl border border-slate-200 p-6">
          <h3 className="text-base font-semibold text-slate-900 flex items-center gap-2 mb-3">
            <Lightbulb className="h-4 w-4 text-teal-700" aria-hidden="true" />
            General care guidance
          </h3>
          <ul className="space-y-2.5 text-sm text-slate-700">
            {result.recommendations.map((rec) => (
              <li key={rec} className="flex items-start gap-2">
                <CheckCircle2 className="h-4 w-4 text-teal-700 shrink-0 mt-0.5" aria-hidden="true" />
                <span>{rec}</span>
              </li>
            ))}
          </ul>
        </div>

        <div className="bg-white rounded-xl border border-slate-200 p-6 space-y-5">
          <div>
            <h3 className="text-base font-semibold text-slate-900 flex items-center gap-2 mb-3">
              <AlertTriangle className="h-4 w-4 text-amber-700" aria-hidden="true" />
              Risk factors noted
            </h3>
            <div className="flex flex-wrap gap-2">
              {result.risk_factors.map((rf) => (
                <span
                  key={rf}
                  className="text-xs px-2.5 py-1.5 rounded-lg bg-amber-50 border border-amber-200 text-amber-950 leading-snug"
                >
                  {rf}
                </span>
              ))}
            </div>
          </div>

          <div className="border-t border-slate-100 pt-4">
            <h3 className="text-base font-semibold text-slate-900 flex items-center gap-2 mb-3">
              <ListChecks className="h-4 w-4 text-teal-700" aria-hidden="true" />
              Suggested next steps
            </h3>
            <ol className="space-y-1.5 text-sm text-slate-700 list-decimal pl-5">
              {result.next_steps.map((step) => (
                <li key={step}>{step}</li>
              ))}
            </ol>
          </div>
        </div>
      </div>

      {/* Security detections (shown immediately ONLY when text was actually redacted) */}
      {result.security_report.flagged_attempts > 0 && (
        <div className="rounded-xl border border-amber-300 bg-amber-50 p-4 space-y-2">
          <div className="text-sm font-semibold text-amber-950 flex items-center gap-2">
            <ShieldCheck className="h-4 w-4" aria-hidden="true" />
            Unsafe text removed automatically ({result.security_report.flagged_attempts} item
            {result.security_report.flagged_attempts > 1 ? "s" : ""})
          </div>
          <ul className="text-xs text-amber-900 space-y-1 list-disc pl-5">
            {result.security_report.detections.map((d, i) => (
              <li key={`${d.layer_id}-${i}`}>
                <strong>{d.layer_name}:</strong> removed{" "}
                <code className="bg-amber-100 px-1 rounded">{d.matched_text}</code> — {d.explanation}
              </li>
            ))}
          </ul>
        </div>
      )}

      {/* Collapsible technical telemetry — tucked out of first-time users' way */}
      <details className="group bg-white rounded-xl border border-slate-200 no-print">
        <summary className="disclosure-summary cursor-pointer px-5 py-3.5 flex items-center justify-between text-xs font-semibold text-slate-700 hover:bg-slate-50 rounded-xl">
          <span>Technical details (engine, response speed &amp; safety scan)</span>
          <ChevronDown
            className="h-4 w-4 text-slate-500 transition-transform group-open:rotate-180"
            aria-hidden="true"
          />
        </summary>
        <div className="px-5 pb-4 pt-3 border-t border-slate-100 grid grid-cols-2 sm:grid-cols-4 gap-3 text-xs">
          <div className="rounded-lg bg-slate-50 border border-slate-200 p-3">
            <div className="text-slate-600">Analysis mode</div>
            <div className="text-slate-900 font-semibold mt-0.5">
              {result.engine === "gemini-enhanced-v2"
                ? "Google Gemini (optional AI)"
                : "Built-in rule-based"}
            </div>
          </div>
          <div className="rounded-lg bg-slate-50 border border-slate-200 p-3">
            <div className="text-slate-600">Temporary memory (cache)</div>
            <div className="font-semibold text-slate-900 mt-0.5">
              {result.cache_meta.hit ? "HIT (reused)" : "MISS (fresh)"}
            </div>
          </div>
          <div className="rounded-lg bg-slate-50 border border-slate-200 p-3">
            <div className="text-slate-600">Response time</div>
            <div className="font-semibold text-slate-900 mt-0.5 tabular-nums">
              {result.cache_meta.latency_ms} ms
            </div>
          </div>
          <div className="rounded-lg bg-slate-50 border border-slate-200 p-3">
            <div className="text-slate-600">Safety scan</div>
            <div className="font-semibold text-slate-900 mt-0.5">
              {result.security_report.flagged_attempts > 0
                ? `${result.security_report.flagged_attempts} redacted`
                : `${result.security_report.inputs_scanned} fields clean`}
            </div>
          </div>
        </div>
      </details>
    </div>
  );
}
