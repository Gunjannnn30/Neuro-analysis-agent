"use client";

import React, { useState } from "react";
import {
  AlertOctagon,
  AlertTriangle,
  BookmarkCheck,
  BookmarkPlus,
  CheckCircle2,
  ChevronDown,
  ChevronUp,
  Clock,
  Cpu,
  Download,
  Lightbulb,
  ListChecks,
  Pill,
  Printer,
  ShieldCheck,
  Zap,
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

export function DiagnosisResultsPanel({ result, onSaveCase, isSaved }: Props) {
  const [expandedIdx, setExpandedIdx] = useState<number>(0);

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
    <div className="space-y-6">
      {/* Summary Header Card */}
      <div className="bg-white rounded-xl border border-slate-200 shadow-sm p-6">
        <div className="flex flex-wrap items-start justify-between gap-4 border-b border-slate-100 pb-4">
          <div>
            <div className="flex flex-wrap items-center gap-2.5">
              <h2 className="text-lg font-semibold text-slate-900">
                Clinical Analysis Report
              </h2>
              <TriageBadge level={result.triage_level} />
              <span className="font-mono text-xs bg-slate-100 text-slate-600 px-2 py-0.5 rounded">
                {result.case_id}
              </span>
            </div>
            <p className="text-xs text-slate-500 mt-1">
              Generated {new Date(result.timestamp).toLocaleString()} · Engine:{" "}
              <span className="font-mono text-slate-700">{result.engine}</span>
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2 no-print">
            {onSaveCase && (
              <button
                type="button"
                onClick={onSaveCase}
                disabled={isSaved}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-medium border border-teal-200 bg-teal-50 text-teal-800 hover:bg-teal-100 disabled:opacity-70 disabled:cursor-default transition-colors"
              >
                {isSaved ? (
                  <>
                    <BookmarkCheck className="h-3.5 w-3.5" /> Saved
                  </>
                ) : (
                  <>
                    <BookmarkPlus className="h-3.5 w-3.5" /> Save to History
                  </>
                )}
              </button>
            )}
            <button
              type="button"
              onClick={() => downloadJsonFile(`${result.case_id}.json`, result)}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-medium border border-slate-200 bg-white text-slate-700 hover:bg-slate-50 transition-colors"
            >
              <Download className="h-3.5 w-3.5" /> Export JSON
            </button>
            <button
              type="button"
              onClick={() => window.print()}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-medium border border-slate-200 bg-white text-slate-700 hover:bg-slate-50 transition-colors"
            >
              <Printer className="h-3.5 w-3.5" /> Print
            </button>
          </div>
        </div>

        {/* Confidence + Telemetry row */}
        <div className="grid grid-cols-1 md:grid-cols-3 gap-5 pt-5">
          <div className="md:col-span-2">
            <div className="flex items-center justify-between mb-1.5">
              <span className="text-xs font-semibold uppercase tracking-wide text-slate-500">
                Weighted Overall Confidence
              </span>
              <span className="text-sm font-semibold text-slate-900 tabular-nums">
                {formatPercent(result.confidence, 1)}{" "}
                <span className="text-xs font-normal text-slate-500">
                  (max cap: 85%)
                </span>
              </span>
            </div>
            <div className="h-2.5 w-full bg-slate-100 rounded-full overflow-hidden">
              <div
                className="h-full bg-teal-600 rounded-full transition-all duration-500"
                style={{ width: `${Math.min(100, (result.confidence / 0.85) * 85)}%` }}
              />
            </div>
            <p className="text-xs text-slate-500 mt-1.5">
              Confidence is hard-capped at <strong>85%</strong> in code so no AI output is ever presented as a definitive diagnosis without a physician exam.
            </p>
          </div>

          <div className="grid grid-cols-2 gap-2.5 text-xs">
            <div className="rounded-lg bg-slate-50 border border-slate-100 p-2.5">
              <div className="flex items-center gap-1 text-slate-500">
                <Zap className="h-3.5 w-3.5 text-teal-600" />
                Cache
              </div>
              <div className="font-semibold text-slate-900 mt-0.5">
                {result.cache_meta.hit ? "HIT (reused)" : "MISS (computed)"}
              </div>
            </div>
            <div className="rounded-lg bg-slate-50 border border-slate-100 p-2.5">
              <div className="flex items-center gap-1 text-slate-500">
                <Clock className="h-3.5 w-3.5 text-sky-600" />
                Latency
              </div>
              <div className="font-semibold text-slate-900 mt-0.5 tabular-nums">
                {result.cache_meta.latency_ms} ms
              </div>
            </div>
            <div className="rounded-lg bg-slate-50 border border-slate-100 p-2.5 col-span-2">
              <div className="flex items-center justify-between text-slate-600">
                <span className="inline-flex items-center gap-1">
                  <ShieldCheck className="h-3.5 w-3.5 text-emerald-600" />
                  16-Layer Security Scan
                </span>
                <span
                  className={
                    result.security_report.flagged_attempts > 0
                      ? "font-semibold text-amber-700"
                      : "font-semibold text-emerald-700"
                  }
                >
                  {result.security_report.flagged_attempts > 0
                    ? `${result.security_report.flagged_attempts} redacted`
                    : `${result.security_report.inputs_scanned} fields clean`}
                </span>
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* Red Flag Emergency Alerts */}
      {result.red_flags.length > 0 && (
        <div className="space-y-2.5">
          {result.red_flags.map((flag) => (
            <div
              key={flag.code}
              className={
                flag.severity === "critical"
                  ? "rounded-xl border border-rose-200 bg-rose-50 p-4 flex items-start gap-3"
                  : "rounded-xl border border-amber-200 bg-amber-50 p-4 flex items-start gap-3"
              }
            >
              {flag.severity === "critical" ? (
                <AlertOctagon className="h-5 w-5 text-rose-700 shrink-0 mt-0.5" />
              ) : (
                <AlertTriangle className="h-5 w-5 text-amber-700 shrink-0 mt-0.5" />
              )}
              <div className="text-sm">
                <div
                  className={
                    flag.severity === "critical"
                      ? "font-semibold text-rose-900"
                      : "font-semibold text-amber-900"
                  }
                >
                  {flag.title}{" "}
                  <span className="font-mono text-[11px] opacity-75">[{flag.code}]</span>
                </div>
                <p
                  className={
                    flag.severity === "critical"
                      ? "text-rose-800/90 mt-0.5"
                      : "text-amber-800/90 mt-0.5"
                  }
                >
                  {flag.detail}
                </p>
                <p
                  className={
                    flag.severity === "critical"
                      ? "text-xs font-medium text-rose-900 mt-1"
                      : "text-xs font-medium text-amber-900 mt-1"
                  }
                >
                  Recommended action: {flag.action}
                </p>
              </div>
            </div>
          ))}
        </div>
      )}

      {/* Differential Diagnosis Ranking + Visual Chart */}
      <div className="bg-white rounded-xl border border-slate-200 shadow-sm p-6">
        <div className="flex items-center justify-between gap-2 mb-4">
          <div>
            <h3 className="text-base font-semibold text-slate-900 flex items-center gap-2">
              <Cpu className="h-4 w-4 text-teal-700" />
              Top 3 Differential Diagnoses
            </h3>
            <p className="text-xs text-slate-500 mt-0.5">
              Click any condition to expand clinical reasoning, matched evidence, and recommended workup.
            </p>
          </div>
        </div>

        {/* Confidence Comparison Chart */}
        <div className="h-52 w-full mb-5 rounded-lg bg-slate-50 border border-slate-100 p-3">
          <ResponsiveContainer width="100%" height="100%">
            <BarChart data={chartData} layout="vertical" margin={{ left: 6, right: 36, top: 24, bottom: 4 }}>
              <XAxis type="number" domain={[0, 100]} tick={{ fontSize: 11, fill: "#64748b" }} unit="%" />
              <YAxis type="category" dataKey="name" width={185} tick={{ fontSize: 11, fill: "#334155" }} />
              <Tooltip
                formatter={(val: number, _name, item) => [
                  `${val}% (capped at 85%)`,
                  item?.payload?.fullCondition ?? "Confidence",
                ]}
                contentStyle={{
                  fontSize: "12px",
                  borderRadius: "8px",
                  border: "1px solid #e2e8f0",
                }}
              />
              <ReferenceLine
                x={85}
                stroke="#be123c"
                strokeDasharray="4 4"
                label={{ value: "85% Cap", position: "top", offset: 6, fontSize: 11, fill: "#be123c", fontWeight: 600 }}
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
                className="rounded-lg border border-slate-200 overflow-hidden transition-colors"
              >
                <button
                  type="button"
                  onClick={() => setExpandedIdx(isOpen ? -1 : idx)}
                  className="w-full px-4 py-3.5 bg-white hover:bg-slate-50 flex items-center justify-between gap-3 text-left"
                >
                  <div className="flex items-center gap-3 min-w-0">
                    <span className="w-6 h-6 rounded-full bg-teal-50 text-teal-800 border border-teal-200 text-xs font-bold flex items-center justify-center shrink-0">
                      {idx + 1}
                    </span>
                    <div className="min-w-0">
                      <div className="text-sm font-semibold text-slate-900 truncate">
                        {dx.condition}
                      </div>
                      <div className="text-xs text-slate-500 font-mono">
                        ICD-10-CM: {dx.icd10}
                      </div>
                    </div>
                  </div>
                  <div className="flex items-center gap-3 shrink-0">
                    <span className="px-2.5 py-1 rounded-md bg-slate-100 text-slate-900 text-xs font-bold tabular-nums">
                      {formatPercent(dx.confidence)}
                    </span>
                    {isOpen ? (
                      <ChevronUp className="h-4 w-4 text-slate-400" />
                    ) : (
                      <ChevronDown className="h-4 w-4 text-slate-400" />
                    )}
                  </div>
                </button>

                {isOpen && (
                  <div className="px-4 pb-4 pt-2 bg-slate-50/70 border-t border-slate-100 space-y-3 text-sm">
                    <p className="text-slate-700 leading-relaxed">{dx.reasoning}</p>

                    <div>
                      <div className="text-xs font-semibold uppercase tracking-wide text-slate-500 mb-1.5">
                        Matched Symptom Evidence
                      </div>
                      <div className="flex flex-wrap gap-1.5">
                        {dx.matched_evidence.map((ev) => (
                          <span
                            key={ev}
                            className="inline-flex items-center gap-1 px-2.5 py-1 rounded-md bg-white border border-teal-200 text-teal-900 text-xs"
                          >
                            <CheckCircle2 className="h-3 w-3 text-teal-600" />
                            {ev}
                          </span>
                        ))}
                      </div>
                    </div>

                    <div>
                      <div className="text-xs font-semibold uppercase tracking-wide text-slate-500 mb-1.5">
                        Suggested Diagnostic Workup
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

      {/* Drug Interaction Warnings (inline!) */}
      <div className="bg-white rounded-xl border border-slate-200 shadow-sm p-6">
        <h3 className="text-base font-semibold text-slate-900 flex items-center gap-2 mb-3">
          <Pill className="h-4 w-4 text-teal-700" />
          Medication Interaction Safety Check
          <span className="ml-auto text-xs font-medium text-slate-500">
            {result.drug_interactions.length} flagged
          </span>
        </h3>

        {result.drug_interactions.length === 0 ? (
          <div className="rounded-lg bg-emerald-50 border border-emerald-200 px-4 py-3 text-sm text-emerald-800 flex items-center gap-2">
            <CheckCircle2 className="h-4 w-4 shrink-0" />
            No known interactions matched in the 14-pair curated neurological formulary. Always cross-check full lists with Micromedex or Lexicomp.
          </div>
        ) : (
          <div className="space-y-3">
            {result.drug_interactions.map((di) => (
              <div
                key={di.id}
                className="rounded-lg border border-slate-200 p-4 bg-slate-50/60 space-y-2"
              >
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div className="text-sm font-semibold text-slate-900">
                    {di.drug1} + {di.drug2}
                    <span className="text-xs font-normal text-slate-500 ml-2">
                      (matched: {di.matched_input[0]} & {di.matched_input[1]})
                    </span>
                  </div>
                  <SeverityBadge severity={di.severity} />
                </div>
                <p className="text-sm text-slate-700">{di.plain_explanation}</p>
                <p className="text-xs text-slate-600">
                  <strong>Mechanism:</strong> {di.mechanism}
                </p>
                <p className="text-xs text-slate-500">
                  <strong>Ref:</strong> {di.references}
                </p>
              </div>
            ))}
          </div>
        )}
      </div>

      {/* Recommendations, Risk Factors, Next Steps */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <div className="bg-white rounded-xl border border-slate-200 shadow-sm p-6">
          <h3 className="text-base font-semibold text-slate-900 flex items-center gap-2 mb-3">
            <Lightbulb className="h-4 w-4 text-teal-700" />
            Evidence-Based Guidelines
          </h3>
          <ul className="space-y-2 text-sm text-slate-700">
            {result.recommendations.map((rec) => (
              <li key={rec} className="flex items-start gap-2">
                <CheckCircle2 className="h-4 w-4 text-teal-600 shrink-0 mt-0.5" />
                <span>{rec}</span>
              </li>
            ))}
          </ul>
        </div>

        <div className="bg-white rounded-xl border border-slate-200 shadow-sm p-6 space-y-5">
          <div>
            <h3 className="text-base font-semibold text-slate-900 flex items-center gap-2 mb-3">
              <AlertTriangle className="h-4 w-4 text-amber-600" />
              Identified Risk Factors
            </h3>
            <div className="flex flex-wrap gap-2">
              {result.risk_factors.map((rf) => (
                <span
                  key={rf}
                  className="text-xs px-2.5 py-1.5 rounded-lg bg-amber-50 border border-amber-200 text-amber-900 leading-snug"
                >
                  {rf}
                </span>
              ))}
            </div>
          </div>

          <div className="border-t border-slate-100 pt-4">
            <h3 className="text-base font-semibold text-slate-900 flex items-center gap-2 mb-3">
              <ListChecks className="h-4 w-4 text-sky-700" />
              Prioritized Next Steps
            </h3>
            <ol className="space-y-1.5 text-sm text-slate-700 list-decimal pl-5">
              {result.next_steps.map((step) => (
                <li key={step}>{step}</li>
              ))}
            </ol>
          </div>
        </div>
      </div>

      {/* Security detections (only shown if prompt injection was attempted) */}
      {result.security_report.flagged_attempts > 0 && (
        <div className="rounded-xl border border-amber-300 bg-amber-50 p-4 space-y-2">
          <div className="text-sm font-semibold text-amber-900 flex items-center gap-2">
            <ShieldCheck className="h-4 w-4" />
            Prompt-Injection / Markup Sanitizer Triggered ({result.security_report.flagged_attempts} pattern{result.security_report.flagged_attempts > 1 ? "s" : ""} redacted)
          </div>
          <ul className="text-xs text-amber-900/90 space-y-1 list-disc pl-5">
            {result.security_report.detections.map((d, i) => (
              <li key={`${d.layer_id}-${i}`}>
                <strong>Layer {d.layer_id} ({d.layer_name}):</strong> redacted{" "}
                <code className="bg-amber-100 px-1 rounded">{d.matched_text}</code> — {d.explanation}
              </li>
            ))}
          </ul>
        </div>
      )}
    </div>
  );
}
