"use client";

import React, { useMemo, useState } from "react";
import {
  AlertOctagon,
  CheckCircle2,
  ChevronDown,
  Loader2,
  Pill,
  Plus,
  Search,
  X,
} from "lucide-react";
import { DRUG_INTERACTIONS, FORMULARY_SUGGESTIONS } from "@/lib/medical-knowledge";
import type { DrugInteractionResult } from "@/lib/types";
import { SeverityBadge } from "@/components/Badge";

interface CheckResponse {
  medication_count: number;
  medications_checked: string[];
  interactions_found: number;
  interactions: DrugInteractionResult[];
  severity_summary: {
    contraindicated: number;
    severe: number;
    moderate: number;
    minor: number;
  };
}

export default function DrugCheckerPage() {
  const [meds, setMeds] = useState<string[]>([]);
  const [input, setInput] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [response, setResponse] = useState<CheckResponse | null>(null);
  const [expandedId, setExpandedId] = useState<string | null>(null);
  const [tableQuery, setTableQuery] = useState("");

  const runCheck = async (list: string[]) => {
    if (list.length < 2) {
      setResponse(null);
      return;
    }
    setLoading(true);
    setError(null);
    try {
      const res = await fetch("/api/v1/drug-interactions", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ medications: list }),
      });
      if (!res.ok) {
        setError("Could not check these medicines right now. Try again in a moment.");
        return;
      }
      const data = (await res.json()) as CheckResponse;
      setResponse(data);
      setExpandedId(data.interactions[0]?.id ?? null);
    } catch {
      setError("Network error while checking medicines.");
    } finally {
      setLoading(false);
    }
  };

  const addMed = (value: string) => {
    const clean = value.trim();
    if (!clean) return;
    if (meds.some((m) => m.toLowerCase() === clean.toLowerCase())) {
      setInput("");
      return;
    }
    const next = [...meds, clean];
    setMeds(next);
    setInput("");
    if (next.length >= 2) void runCheck(next);
  };

  const removeMed = (target: string) => {
    const next = meds.filter((m) => m !== target);
    setMeds(next);
    if (next.length >= 2) {
      void runCheck(next);
    } else {
      setResponse(null);
    }
  };

  const filteredTable = useMemo(() => {
    const q = tableQuery.toLowerCase().trim();
    if (!q) return DRUG_INTERACTIONS;
    return DRUG_INTERACTIONS.filter(
      (d) =>
        d.drug1.toLowerCase().includes(q) ||
        d.drug2.toLowerCase().includes(q) ||
        d.severity.toLowerCase().includes(q) ||
        d.plain_explanation.toLowerCase().includes(q) ||
        d.aliases1.some((a) => a.includes(q)) ||
        d.aliases2.some((a) => a.includes(q))
    );
  }, [tableQuery]);

  return (
    <div className="container page">
      <div className="mb-8">
        <p className="eyebrow mb-3">Medicine check</p>
        <h1 className="h1">Do these medicines conflict?</h1>
        <p className="lede mt-2 max-w-[56ch]">
          Add two or more medicines. The check runs as soon as the second one is in, and each result
          explains the mechanism in plain words.
        </p>
      </div>

      <div className="split">
        <div className="split-main stack">
          <div className="card card-pad">
            <label htmlFor="drug-input" className="field-label">
              Medicine name
            </label>
            <div className="flex flex-col sm:flex-row gap-2">
              <input
                id="drug-input"
                list="drug-list"
                type="text"
                placeholder="Warfarin"
                value={input}
                onChange={(e) => setInput(e.target.value)}
                onKeyDown={(e) => {
                  if (e.key === "Enter") {
                    e.preventDefault();
                    addMed(input);
                  }
                }}
                className="field"
              />
              <datalist id="drug-list">
                {FORMULARY_SUGGESTIONS.map((m) => (
                  <option key={m} value={m} />
                ))}
              </datalist>
              <button type="button" onClick={() => addMed(input)} className="btn btn-primary shrink-0">
                <Plus className="h-4 w-4" aria-hidden="true" /> Add
              </button>
            </div>

            {meds.length > 0 && (
              <div className="flex flex-wrap items-center gap-2 mt-4">
                {meds.map((m) => (
                  <span key={m} className="chip chip-teal">
                    {m}
                    <button type="button" onClick={() => removeMed(m)} aria-label={`Remove ${m}`}>
                      <X className="h-3 w-3" aria-hidden="true" />
                    </button>
                  </span>
                ))}
                <button
                  type="button"
                  onClick={() => {
                    setMeds([]);
                    setResponse(null);
                    setError(null);
                  }}
                  className="btn btn-ghost btn-sm"
                >
                  Clear all
                </button>
              </div>
            )}
          </div>

          {error && (
            <div role="alert" className="notice notice-danger">
              <AlertOctagon className="h-4 w-4 shrink-0 mt-0.5" aria-hidden="true" />
              <span>{error}</span>
            </div>
          )}

          {loading && (
            <div className="card card-pad" aria-live="polite">
              <div className="flex items-center gap-2 text-sm" style={{ color: "var(--text-2)" }}>
                <Loader2 className="h-4 w-4 spin" aria-hidden="true" style={{ color: "var(--teal)" }} />
                Checking combinations...
              </div>
              <div className="skeleton h-3 w-2/3 mt-4" />
            </div>
          )}

          {!loading && !response && (
            <div className="empty">
              <Pill className="h-6 w-6" aria-hidden="true" style={{ color: "var(--text-3)" }} />
              <h3>
                {meds.length === 1
                  ? `Add one more medicine to compare with ${meds[0]}`
                  : "No medicines added yet"}
              </h3>
              <p>
                {meds.length === 1
                  ? "A pair is the smallest useful comparison."
                  : "Two medicines is enough to run the first check. Results appear automatically."}
              </p>
              {meds.length === 0 && (
                <button
                  type="button"
                  onClick={() => {
                    const pair = ["Warfarin", "Aspirin"];
                    setMeds(pair);
                    void runCheck(pair);
                  }}
                  className="btn btn-secondary btn-sm mt-1"
                >
                  Try Warfarin + Aspirin
                </button>
              )}
            </div>
          )}

          {!loading && response && (
            <div className="stack-sm" aria-live="polite">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <h2 className="h2">
                  {response.interactions.length === 0
                    ? "No conflict found"
                    : `${response.interactions.length} conflict${
                        response.interactions.length > 1 ? "s" : ""
                      } found`}
                </h2>
                <span className="caption mono">
                  {response.medications_checked.length} medicines checked
                </span>
              </div>

              {response.interactions.length === 0 ? (
                <div className="notice notice-ok">
                  <CheckCircle2 className="h-4 w-4 shrink-0 mt-0.5" aria-hidden="true" />
                  <span>
                    <strong>
                      Nothing matched for {response.medications_checked.join(", ")}.
                    </strong>{" "}
                    The checklist holds 14 neurological pairs, so this is not a guarantee. Ask a
                    pharmacist to review everything you take.
                  </span>
                </div>
              ) : (
                response.interactions.map((di) => {
                  const open = expandedId === di.id;
                  return (
                    <div key={di.id} className="cause">
                      <button
                        type="button"
                        aria-expanded={open}
                        onClick={() => setExpandedId(open ? null : di.id)}
                        className="cause-toggle"
                        style={{ gridTemplateColumns: "minmax(0,1fr) auto" }}
                      >
                        <span className="min-w-0">
                          <span className="flex flex-wrap items-center gap-2">
                            <span className="cause-name">
                              {di.drug1} + {di.drug2}
                            </span>
                            <SeverityBadge severity={di.severity} />
                          </span>
                          <span className="cause-sub block mt-1">{di.plain_explanation}</span>
                        </span>
                        <ChevronDown
                          className="chev h-4 w-4"
                          style={{
                            transform: open ? "rotate(180deg)" : undefined,
                            color: "var(--text-3)",
                          }}
                          aria-hidden="true"
                        />
                      </button>

                      {open && (
                        <div className="cause-body" style={{ paddingLeft: 16 }}>
                          <p className="text-sm mt-4" style={{ color: "var(--text-2)" }}>
                            <strong style={{ color: "var(--text)" }}>How they interact:</strong>{" "}
                            {di.mechanism}
                          </p>
                          <div className="grid gap-4 sm:grid-cols-2 mt-4">
                            <div>
                              <div className="caption mb-1.5">Possible effects</div>
                              <ul className="stack-sm text-sm" style={{ color: "var(--text-2)" }}>
                                {di.clinical_effects.map((e) => (
                                  <li key={e}>· {e}</li>
                                ))}
                              </ul>
                            </div>
                            <div>
                              <div className="caption mb-1.5">What to do</div>
                              <ul className="stack-sm text-sm" style={{ color: "var(--text-2)" }}>
                                {di.recommendations.map((r) => (
                                  <li key={r}>· {r}</li>
                                ))}
                              </ul>
                            </div>
                          </div>
                          <p className="caption mt-4">Source: {di.references}</p>
                        </div>
                      )}
                    </div>
                  );
                })
              )}
            </div>
          )}

          <details className="disclosure card">
            <summary className="card-head">
              <span className="text-sm font-semibold">
                All {DRUG_INTERACTIONS.length} pairs in the checklist
              </span>
              <ChevronDown className="chev h-4 w-4" aria-hidden="true" />
            </summary>
            <div className="card-section stack-sm">
              <div className="relative max-w-sm">
                <label htmlFor="formulary-search" className="sr-only">
                  Filter medicine pairs
                </label>
                <Search
                  className="h-4 w-4 absolute left-3 top-3.5"
                  aria-hidden="true"
                  style={{ color: "var(--text-3)" }}
                />
                <input
                  id="formulary-search"
                  type="text"
                  placeholder="Filter by medicine or risk"
                  value={tableQuery}
                  onChange={(e) => setTableQuery(e.target.value)}
                  className="field pl-9"
                />
              </div>

              {filteredTable.length === 0 ? (
                <p className="body-sm">No pair matches “{tableQuery}”.</p>
              ) : (
                <ul className="stack-sm">
                  {filteredTable.map((entry) => (
                    <li
                      key={entry.id}
                      className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 py-2"
                      style={{ borderBottom: "1px solid var(--line)" }}
                    >
                      <div className="min-w-0">
                        <div className="flex flex-wrap items-center gap-2">
                          <span className="text-sm font-semibold">
                            {entry.drug1} + {entry.drug2}
                          </span>
                          <SeverityBadge severity={entry.severity} />
                        </div>
                        <p className="caption mt-0.5">{entry.plain_explanation}</p>
                      </div>
                      <button
                        type="button"
                        onClick={() => {
                          const pair = [entry.aliases1[0], entry.aliases2[0]];
                          setMeds(pair);
                          void runCheck(pair);
                          window.scrollTo({ top: 0, behavior: "smooth" });
                        }}
                        className="btn btn-secondary btn-sm shrink-0 self-start sm:self-center"
                      >
                        Check this pair
                      </button>
                    </li>
                  ))}
                </ul>
              )}
            </div>
          </details>
        </div>

        <aside className="rail">
          <div className="card card-pad">
            <h2 className="h3 mb-3">How to read a result</h2>
            <ul className="stack-sm text-sm" style={{ color: "var(--text-2)" }}>
              <li>
                <strong style={{ color: "var(--text)" }}>Do not combine</strong> means the risk
                usually outweighs the benefit. Talk to a doctor before taking both.
              </li>
              <li>
                <strong style={{ color: "var(--text)" }}>Serious risk</strong> needs a dose check or
                a substitute, not necessarily a stop.
              </li>
              <li>
                <strong style={{ color: "var(--text)" }}>Use with caution</strong> means watch for
                the listed effects.
              </li>
            </ul>
          </div>
          <div className="notice">
            <div>
              <strong>Why only 14 pairs.</strong> This is a teaching checklist of neurological
              interactions, not a pharmacy database. A clear result means “not in this list”, never
              “safe”.
            </div>
          </div>
        </aside>
      </div>
    </div>
  );
}
