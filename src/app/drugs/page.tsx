"use client";

import React, { useMemo, useState } from "react";
import {
  AlertOctagon,
  CheckCircle2,
  ChevronDown,
  ChevronUp,
  Loader2,
  Search,
  X,
} from "lucide-react";
import {
  DRUG_INTERACTIONS,
  FORMULARY_SUGGESTIONS,
} from "@/lib/medical-knowledge";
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
        setError("Could not check these medicines right now.");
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
    <div className="max-w-2xl space-y-6">
      <div>
        <h1 className="text-2xl sm:text-3xl font-bold tracking-tight text-slate-900">
          Medicine check
        </h1>
        <p className="text-sm text-slate-600 mt-1">
          Add two or more medicines to see if they conflict. Always verify with a pharmacist or doctor.
        </p>
      </div>

      {/* Single focused entry bar */}
      <div className="bg-white rounded-xl border border-slate-200 p-5 space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-end gap-2">
          <div className="flex-1">
            <label htmlFor="drug-input" className="block text-sm font-medium text-slate-800 mb-1">
              Medicine name
            </label>
            <input
              id="drug-input"
              list="drug-list"
              type="text"
              placeholder="e.g., Warfarin, Aspirin"
              value={input}
              onChange={(e) => setInput(e.target.value)}
              onKeyDown={(e) => {
                if (e.key === "Enter") {
                  e.preventDefault();
                  addMed(input);
                }
              }}
              className="w-full min-h-[44px] rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900 placeholder:text-slate-400"
            />
            <datalist id="drug-list">
              {FORMULARY_SUGGESTIONS.map((m) => (
                <option key={m} value={m} />
              ))}
            </datalist>
          </div>
          <button
            type="button"
            onClick={() => addMed(input)}
            className="min-h-[44px] px-5 rounded-lg text-sm font-semibold bg-teal-700 text-white hover:bg-teal-800 shrink-0"
          >
            Add
          </button>
        </div>

        {meds.length > 0 && (
          <div className="flex flex-wrap items-center gap-2">
            {meds.map((m) => (
              <span
                key={m}
                className="inline-flex items-center gap-1 pl-3 pr-1.5 py-1 rounded-full bg-teal-50 border border-teal-200 text-teal-950 text-xs font-medium"
              >
                {m}
                <button
                  type="button"
                  onClick={() => removeMed(m)}
                  className="inline-flex items-center justify-center w-6 h-6 rounded-full hover:bg-teal-100 hover:text-rose-700"
                  aria-label={`Remove ${m}`}
                >
                  <X className="h-3.5 w-3.5" aria-hidden="true" />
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
              className="min-h-[32px] px-2 text-xs font-medium text-slate-600 hover:text-rose-700 underline underline-offset-2"
            >
              Clear
            </button>
          </div>
        )}
      </div>

      {error && (
        <div role="alert" className="rounded-lg bg-rose-50 border border-rose-200 px-4 py-3 text-sm text-rose-900">
          {error}
        </div>
      )}

      {loading && (
        <div className="flex items-center gap-2 text-sm text-slate-700 py-4">
          <Loader2 className="h-4 w-4 animate-spin text-teal-700" aria-hidden="true" />
          Checking combinations...
        </div>
      )}

      {/* Clear empty state with one obvious next action */}
      {!loading && !response && (
        <div className="bg-white rounded-xl border border-dashed border-slate-300 p-8 text-center space-y-3">
          <p className="text-sm font-medium text-slate-800">
            {meds.length === 1
              ? `Add one more medicine to compare with ${meds[0]}.`
              : "No medicines added yet."}
          </p>
          <p className="text-xs text-slate-600">
            Checks run automatically once two medicines are added.
          </p>
          {meds.length === 0 && (
            <button
              type="button"
              onClick={() => {
                const pair = ["Warfarin", "Aspirin"];
                setMeds(pair);
                void runCheck(pair);
              }}
              className="inline-flex items-center justify-center min-h-[42px] px-4 rounded-lg bg-white border border-slate-300 text-sm font-medium text-slate-800 hover:bg-slate-50"
            >
              Try Warfarin + Aspirin
            </button>
          )}
        </div>
      )}

      {/* Results */}
      {!loading && response && (
        <div className="space-y-3" aria-live="polite">
          {response.interactions.length === 0 ? (
            <div className="bg-emerald-50 border border-emerald-200 rounded-xl p-4 flex items-start gap-3 text-sm text-emerald-950">
              <CheckCircle2 className="h-5 w-5 text-emerald-700 shrink-0 mt-0.5" aria-hidden="true" />
              <span>
                No conflicts found for <strong>{response.medications_checked.join(", ")}</strong> in our 14-pair checklist. Always double-check with a pharmacist.
              </span>
            </div>
          ) : (
            response.interactions.map((di) => {
              const open = expandedId === di.id;
              return (
                <div key={di.id} className="bg-white rounded-xl border border-slate-200 overflow-hidden">
                  <button
                    type="button"
                    aria-expanded={open}
                    onClick={() => setExpandedId(open ? null : di.id)}
                    className="w-full px-5 py-4 min-h-[56px] flex flex-wrap items-center justify-between gap-3 text-left hover:bg-slate-50"
                  >
                    <div className="space-y-1">
                      <div className="flex flex-wrap items-center gap-2">
                        <span className="text-sm font-semibold text-slate-900">
                          {di.drug1} + {di.drug2}
                        </span>
                        <SeverityBadge severity={di.severity} />
                      </div>
                      <p className="text-xs text-slate-600">{di.plain_explanation}</p>
                    </div>
                    {open ? (
                      <ChevronUp className="h-4 w-4 text-slate-500" aria-hidden="true" />
                    ) : (
                      <ChevronDown className="h-4 w-4 text-slate-500" aria-hidden="true" />
                    )}
                  </button>

                  {open && (
                    <div className="px-5 pb-5 pt-3 border-t border-slate-100 bg-slate-50 space-y-3 text-xs text-slate-700">
                      <p>
                        <strong>How they interact:</strong> {di.mechanism}
                      </p>
                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                        <div>
                          <div className="font-semibold text-slate-900 mb-1 flex items-center gap-1">
                            <AlertOctagon className="h-3.5 w-3.5 text-rose-700" aria-hidden="true" />
                            Possible effects
                          </div>
                          <ul className="list-disc pl-5 space-y-1">
                            {di.clinical_effects.map((e) => (
                              <li key={e}>{e}</li>
                            ))}
                          </ul>
                        </div>
                        <div>
                          <div className="font-semibold text-slate-900 mb-1 flex items-center gap-1">
                            <CheckCircle2 className="h-3.5 w-3.5 text-teal-700" aria-hidden="true" />
                            Next steps
                          </div>
                          <ul className="list-disc pl-5 space-y-1">
                            {di.recommendations.map((r) => (
                              <li key={r}>{r}</li>
                            ))}
                          </ul>
                        </div>
                      </div>
                      <p className="text-slate-600">
                        <strong>Source:</strong> {di.references}
                      </p>
                    </div>
                  )}
                </div>
              );
            })
          )}
        </div>
      )}

      {/* Long reference list collapsed */}
      <details className="group border-t border-slate-200 pt-4">
        <summary className="disclosure-summary cursor-pointer inline-flex items-center gap-2 min-h-[40px] text-sm font-medium text-slate-800 hover:text-teal-800">
          <span>See all {DRUG_INTERACTIONS.length} checked medicine pairs</span>
          <ChevronDown
            className="h-4 w-4 text-slate-500 transition-transform group-open:rotate-180"
            aria-hidden="true"
          />
        </summary>

        <div className="mt-4 space-y-4">
          <div className="max-w-xs">
            <label htmlFor="formulary-search" className="sr-only">
              Filter medicine pairs
            </label>
            <div className="relative">
              <Search className="h-4 w-4 text-slate-500 absolute left-3 top-3" aria-hidden="true" />
              <input
                id="formulary-search"
                type="text"
                placeholder="Filter list..."
                value={tableQuery}
                onChange={(e) => setTableQuery(e.target.value)}
                className="w-full min-h-[40px] rounded-lg border border-slate-300 bg-white pl-9 pr-3 py-1.5 text-sm"
              />
            </div>
          </div>

          <div className="space-y-2.5">
            {filteredTable.map((entry) => (
              <div
                key={entry.id}
                className="bg-white rounded-lg border border-slate-200 p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3"
              >
                <div className="space-y-1">
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="text-sm font-semibold text-slate-900">
                      {entry.drug1} + {entry.drug2}
                    </span>
                    <SeverityBadge severity={entry.severity} />
                  </div>
                  <p className="text-xs text-slate-600">{entry.plain_explanation}</p>
                </div>
                <button
                  type="button"
                  onClick={() => {
                    const pair = [entry.aliases1[0], entry.aliases2[0]];
                    setMeds(pair);
                    void runCheck(pair);
                    window.scrollTo({ top: 0, behavior: "smooth" });
                  }}
                  className="min-h-[38px] px-3.5 rounded-lg text-xs font-semibold text-teal-900 bg-teal-50 border border-teal-200 hover:bg-teal-100 shrink-0 self-start sm:self-center"
                >
                  Check
                </button>
              </div>
            ))}
          </div>
        </div>
      </details>
    </div>
  );
}
