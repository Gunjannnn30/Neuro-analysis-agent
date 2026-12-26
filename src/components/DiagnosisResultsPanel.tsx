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
  Copy,
  Download,
  Info,
  Lightbulb,
  ListChecks,
  Pill,
  Printer,
  ShieldCheck,
} from "lucide-react";
import type { DiagnosisResponse } from "@/lib/types";
import { SeverityBadge, TriageBadge } from "./Badge";
import { downloadJsonFile, formatPercent } from "@/lib/utils";

interface Props {
  result: DiagnosisResponse;
  onSaveCase?: () => void;
  isSaved?: boolean;
}

const TRIAGE_COPY = {
  emergency:
    "Warning signs in these notes point to a time-critical problem. Get emergency care now rather than reading further.",
  urgent:
    "Nothing here says call an ambulance, but this should be looked at by a doctor or neurologist soon.",
  routine:
    "No emergency signs were found in these notes. Take this to a routine appointment.",
};

export function DiagnosisResultsPanel({ result, onSaveCase, isSaved }: Props) {
  const [expandedIdx, setExpandedIdx] = useState<number>(0);
  const [copied, setCopied] = useState(false);

  const top = result.diagnosis[0];
  const maxConfidencePct = Math.round((result.confidence / 0.85) * 100);

  const handleCopySummary = async () => {
    const text = [
      `NeuroAnalysis summary (${result.case_id})`,
      `Urgency: ${result.triage_level.toUpperCase()}`,
      `Overall confidence: ${formatPercent(result.confidence, 0)} (ceiling 85%)`,
      top ? `Top possibility: ${top.condition} (${top.icd10})` : "",
      result.red_flags.length > 0
        ? `Warning signs: ${result.red_flags.map((f) => f.title).join("; ")}`
        : "",
      result.drug_interactions.length > 0
        ? `Medicine conflicts: ${result.drug_interactions
            .map((d) => `${d.drug1} + ${d.drug2} (${d.severity})`)
            .join("; ")}`
        : "Medicine conflicts: none matched in the 14-pair checklist.",
      `Disclaimer: ${result.disclaimer}`,
    ]
      .filter(Boolean)
      .join("\n");

    try {
      await navigator.clipboard.writeText(text);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch {
      /* clipboard blocked */
    }
  };

  return (
    <div className="stack" aria-live="polite">
      <div className="hidden print:block">
        <div className="h2">NeuroAnalysis — educational assessment summary</div>
        <p className="caption">{result.disclaimer}</p>
      </div>

      {/* Summary */}
      <section className="card">
        <div className="card-head">
          <div>
            <p className="eyebrow mb-1">Report</p>
            <div className="flex flex-wrap items-center gap-3">
              <h2 className="h1" style={{ fontSize: "1.5rem" }}>
                Assessment summary
              </h2>
              <TriageBadge level={result.triage_level} />
            </div>
            <p className="caption mt-1">
              {new Date(result.timestamp).toLocaleString()} · reference{" "}
              <span className="mono" style={{ color: "var(--text-2)" }}>
                {result.case_id}
              </span>
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2 no-print">
            {onSaveCase && (
              <button
                type="button"
                onClick={onSaveCase}
                disabled={isSaved}
                className="btn btn-secondary btn-sm"
              >
                {isSaved ? (
                  <>
                    <BookmarkCheck className="h-4 w-4" aria-hidden="true" /> Saved
                  </>
                ) : (
                  <>
                    <BookmarkPlus className="h-4 w-4" aria-hidden="true" /> Save
                  </>
                )}
              </button>
            )}
            <button type="button" onClick={() => void handleCopySummary()} className="btn btn-secondary btn-sm">
              {copied ? (
                <>
                  <Check className="h-4 w-4" aria-hidden="true" /> Copied
                </>
              ) : (
                <>
                  <Copy className="h-4 w-4" aria-hidden="true" /> Copy
                </>
              )}
            </button>
            <button
              type="button"
              onClick={() => downloadJsonFile(`${result.case_id}.json`, result)}
              className="btn btn-secondary btn-sm"
            >
              <Download className="h-4 w-4" aria-hidden="true" /> JSON
            </button>
            <button type="button" onClick={() => window.print()} className="btn btn-secondary btn-sm">
              <Printer className="h-4 w-4" aria-hidden="true" /> Print
            </button>
          </div>
        </div>

        <div className={`triage-band ${result.triage_level}`} style={{ borderRadius: 0, border: 0 }}>
          <div className="flex-1 min-w-[240px]">
            <div className="flex items-center gap-2 mb-1">
              <span className="caption">Urgency</span>
              <span className="mono text-sm font-semibold capitalize">{result.triage_level}</span>
            </div>
            <p className="text-sm" style={{ color: "var(--text-2)", maxWidth: "58ch" }}>
              {TRIAGE_COPY[result.triage_level]}
            </p>
          </div>
          <div className="w-full sm:w-64">
            <div className="flex items-baseline justify-between mb-1.5">
              <span className="caption">Overall confidence</span>
              <span className="mono text-sm font-semibold">{formatPercent(result.confidence, 0)}</span>
            </div>
            <div
              className={`meter ${result.triage_level}`}
              role="progressbar"
              aria-valuenow={Math.round(result.confidence * 100)}
              aria-valuemin={0}
              aria-valuemax={85}
              aria-label="Overall confidence, capped at 85 percent"
            >
              <span style={{ width: `${maxConfidencePct}%` }} />
            </div>
            <p className="caption mt-1.5">
              {maxConfidencePct}% of the 85% ceiling. Software never claims certainty without an
              examination.
            </p>
          </div>
        </div>
      </section>

      {result.ai_notice && (
        <div className="notice notice-warn" role="status">
          <AlertTriangle className="h-4 w-4 shrink-0 mt-0.5" aria-hidden="true" />
          <span>{result.ai_notice}</span>
        </div>
      )}

      {/* Warning signs first when they exist */}
      {result.red_flags.length > 0 && (
        <section className="stack-sm" role="alert">
          <div className="flex items-center justify-between gap-3">
            <h3 className="h2">Warning signs found ({result.red_flags.length})</h3>
            <span className="caption">Read this before the list of causes</span>
          </div>
          {result.red_flags.map((flag) => {
            const critical = flag.severity === "critical";
            return (
              <div
                key={flag.code}
                className={`notice ${critical ? "notice-danger" : "notice-warn"}`}
                style={{ padding: "18px 20px" }}
              >
                {critical ? (
                  <AlertOctagon className="h-5 w-5 shrink-0 mt-0.5" aria-hidden="true" />
                ) : (
                  <AlertTriangle className="h-5 w-5 shrink-0 mt-0.5" aria-hidden="true" />
                )}
                <div>
                  <div className="font-semibold" style={{ fontSize: "0.95rem" }}>
                    {flag.title}
                  </div>
                  <p className="text-sm mt-1">{flag.detail}</p>
                  <p className="text-sm mt-2 font-semibold">What to do: {flag.action}</p>
                </div>
              </div>
            );
          })}
        </section>
      )}

      {/* Causes */}
      <section className="card">
        <div className="card-head">
          <div>
            <h3 className="h2">Possible causes</h3>
            <p className="caption mt-1" style={{ maxWidth: "60ch" }}>
              A differential diagnosis is a shortlist to discuss with a clinician. Open a row to see
              the clues that matched your words and the tests that may follow.
            </p>
          </div>
          <span className="caption">max 3</span>
        </div>

        <div className="card-section">
          {result.diagnosis.map((dx, idx) => {
            const open = expandedIdx === idx;
            const pct = Math.round(dx.confidence * 100);
            return (
              <div key={dx.icd10 + idx} className="cause">
                <button
                  type="button"
                  aria-expanded={open}
                  aria-controls={`cause-body-${idx}`}
                  onClick={() => setExpandedIdx(open ? -1 : idx)}
                  className="cause-toggle"
                >
                  <span className="cause-rank">{idx + 1}</span>
                  <span className="min-w-0">
                    <span className="cause-name block">{dx.condition}</span>
                    <span className="cause-sub block">
                      ICD-10 <span className="mono">{dx.icd10}</span>
                      {dx.matched_evidence.length > 0
                        ? ` · ${dx.matched_evidence.length} clues matched`
                        : ""}
                    </span>
                    <span className="preview-bar" style={{ marginTop: 8, display: "block" }}>
                      <i style={{ width: `${Math.min(100, (pct / 85) * 100)}%` }} />
                    </span>
                  </span>
                  <span className="flex items-center gap-2">
                    <span className="cause-score">{formatPercent(dx.confidence)}</span>
                    <ChevronDown
                      className="chev h-4 w-4"
                      style={{ transform: open ? "rotate(180deg)" : undefined, color: "var(--text-3)" }}
                      aria-hidden="true"
                    />
                  </span>
                </button>

                {open && (
                  <div className="cause-body" id={`cause-body-${idx}`}>
                    <p className="text-sm mt-4" style={{ color: "var(--text-2)" }}>
                      {dx.reasoning}
                    </p>

                    {dx.matched_evidence.length > 0 && (
                      <div className="mt-4">
                        <div className="caption mb-2">Clues from your notes</div>
                        <div className="flex flex-wrap gap-1.5">
                          {dx.matched_evidence.map((ev) => (
                            <span key={ev} className="clue">
                              <CheckCircle2 className="h-3.5 w-3.5" aria-hidden="true" />
                              {ev}
                            </span>
                          ))}
                        </div>
                      </div>
                    )}

                    {dx.suggested_workup.length > 0 && (
                      <div className="mt-4">
                        <div className="caption mb-2">Tests a clinician may consider</div>
                        <ul className="stack-sm text-sm" style={{ color: "var(--text-2)" }}>
                          {dx.suggested_workup.map((item) => (
                            <li key={item} className="flex gap-2">
                              <span className="mono text-xs" style={{ color: "var(--text-3)" }}>
                                ·
                              </span>
                              <span>{item}</span>
                            </li>
                          ))}
                        </ul>
                      </div>
                    )}
                  </div>
                )}
              </div>
            );
          })}
        </div>
      </section>

      {/* Medicines */}
      <section className="card">
        <div className="card-head">
          <h3 className="h2 flex items-center gap-2">
            <Pill className="h-4 w-4" aria-hidden="true" style={{ color: "var(--teal)" }} />
            Medicine safety
          </h3>
          <Link href="/drugs" className="link text-sm">
            Open the full checker
          </Link>
        </div>
        <div className="card-section">
          {result.drug_interactions.length === 0 ? (
            <div className="notice notice-ok">
              <CheckCircle2 className="h-4 w-4 shrink-0 mt-0.5" aria-hidden="true" />
              <span>
                <strong>No conflict in the 14-pair checklist.</strong> That checklist is not a full
                formulary, so still ask a pharmacist to review everything you take together.
              </span>
            </div>
          ) : (
            <div className="stack-sm">
              {result.drug_interactions.map((di) => (
                <div key={di.id} className="card card-pad" style={{ boxShadow: "none" }}>
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div className="text-sm font-semibold">
                      {di.drug1} + {di.drug2}
                      <span className="caption ml-2">
                        matched {di.matched_input[0]} and {di.matched_input[1]}
                      </span>
                    </div>
                    <SeverityBadge severity={di.severity} />
                  </div>
                  <p className="text-sm mt-2" style={{ color: "var(--text)" }}>
                    {di.plain_explanation}
                  </p>
                  <p className="caption mt-2">
                    <strong>Why it happens:</strong> {di.mechanism}
                  </p>
                </div>
              ))}
            </div>
          )}
        </div>
      </section>

      {/* Guidance */}
      <div className="grid gap-6 lg:grid-cols-2">
        <section className="card">
          <div className="card-head">
            <h3 className="h2 flex items-center gap-2">
              <Lightbulb className="h-4 w-4" aria-hidden="true" style={{ color: "var(--teal)" }} />
              General care guidance
            </h3>
          </div>
          <div className="card-section">
            <ul className="stack-sm text-sm" style={{ color: "var(--text-2)" }}>
              {result.recommendations.map((rec) => (
                <li key={rec} className="flex gap-2">
                  <CheckCircle2
                    className="h-4 w-4 shrink-0 mt-0.5"
                    aria-hidden="true"
                    style={{ color: "var(--teal)" }}
                  />
                  <span>{rec}</span>
                </li>
              ))}
            </ul>
          </div>
        </section>

        <section className="card">
          <div className="card-head">
            <h3 className="h2 flex items-center gap-2">
              <ListChecks className="h-4 w-4" aria-hidden="true" style={{ color: "var(--teal)" }} />
              Next steps
            </h3>
          </div>
          <div className="card-section">
            <ol className="stack-sm text-sm" style={{ color: "var(--text-2)", paddingLeft: 18 }}>
              {result.next_steps.map((step) => (
                <li key={step} style={{ listStyleType: "decimal" }}>
                  {step}
                </li>
              ))}
            </ol>
            {result.risk_factors.length > 0 && (
              <div className="mt-5 pt-4" style={{ borderTop: "1px solid var(--line)" }}>
                <div className="caption mb-2">Risk factors noted</div>
                <div className="flex flex-wrap gap-1.5">
                  {result.risk_factors.map((rf) => (
                    <span key={rf} className="chip">
                      {rf}
                    </span>
                  ))}
                </div>
              </div>
            )}
          </div>
        </section>
      </div>

      {result.security_report.flagged_attempts > 0 && (
        <div className="notice notice-warn">
          <ShieldCheck className="h-4 w-4 shrink-0 mt-0.5" aria-hidden="true" />
          <div>
            <strong>
              Unsafe text removed automatically ({result.security_report.flagged_attempts} item
              {result.security_report.flagged_attempts > 1 ? "s" : ""})
            </strong>
            <ul className="mt-2 stack-sm text-sm">
              {result.security_report.detections.map((d, i) => (
                <li key={`${d.layer_id}-${i}`}>
                  <strong>{d.layer_name}:</strong> removed{" "}
                  <code className="mono" style={{ background: "rgba(0,0,0,0.06)", padding: "1px 5px", borderRadius: 4 }}>
                    {d.matched_text}
                  </code>{" "}
                  — {d.explanation}
                </li>
              ))}
            </ul>
          </div>
        </div>
      )}

      <details className="disclosure card no-print">
        <summary className="card-head">
          <span className="flex items-center gap-2 text-sm font-semibold">
            <Info className="h-4 w-4" aria-hidden="true" style={{ color: "var(--text-3)" }} />
            Technical details
          </span>
          <ChevronDown className="chev h-4 w-4" aria-hidden="true" />
        </summary>
        <div className="card-section">
          <dl className="data-list">
            <div className="data-cell">
              <dt>Analysis mode</dt>
              <dd>
                {result.engine === "gemini-enhanced-v2"
                  ? "Rule engine plus Google Gemini"
                  : "Built-in rule engine"}
              </dd>
            </div>
            <div className="data-cell">
              <dt>Response cache</dt>
              <dd>{result.cache_meta.hit ? "Hit, reused" : "Miss, fresh run"}</dd>
            </div>
            <div className="data-cell">
              <dt>Response time</dt>
              <dd className="mono">{result.cache_meta.latency_ms} ms</dd>
            </div>
            <div className="data-cell">
              <dt>Input safety scan</dt>
              <dd>
                {result.security_report.flagged_attempts > 0
                  ? `${result.security_report.flagged_attempts} redacted`
                  : `${result.security_report.inputs_scanned} fields clean`}
              </dd>
            </div>
          </dl>
        </div>
      </details>
    </div>
  );
}
