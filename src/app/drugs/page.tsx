"use client";

import React, { useMemo, useState } from "react";
import {
  AlertOctagon,
  CheckCircle2,
  ChevronDown,
  ChevronUp,
  Loader2,
  Pill,
  Search,
  X,
} from "lucide-react";
import {
  DRUG_CHECK_PRESETS,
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
        setError("Could not check these medicines right now. Please try again.");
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
        d.description.toLowerCase().includes(q) ||
        d.aliases1.some((a) => a.includes(q)) ||
        d.aliases2.some((a) => a.includes(q))
    );
  }, [tableQuery]);

  return (
    <div className="space-y-8">
      <div>
        <h1 className="text-2xl sm:text-3xl font-bold tracking-tight text-slate-900">
          Medication conflict checker
        </h1>
        <p className="text-sm text-slate-600 mt-1 max-w-2xl">
          Add two or more medicines to check for known conflicts. Common brand names and drug families are recognized automatically (for example, <strong>fluoxetine</strong> counts as an SSRI antidepressant).
        </p>
      </div>

      {/* Checker Panel */}
      <div className="bg-white rounded-xl border border-slate-200 p-5 sm:p-6 space-y-5">
        <div className="flex flex-col sm:flex-row gap-2.5">
          <div className="flex-1">
            <label htmlFor="drug-input" className="block text-sm font-medium text-slate-800 mb-1.5">
              Add a medicine name
            </label>
            <input
              id="drug-input"
              list="drug-list"
              type="text"
              placeholder="e.g., Warfarin, Aspirin, Ibuprofen"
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
          <div className="flex sm:items-end gap-2">
            <button
              type="button"
              onClick={() => addMed(input)}
              className="flex-1 sm:flex-none min-h-[44px] px-5 rounded-lg text-sm font-semibold bg-teal-700 text-white hover:bg-teal-800"
            >
              Add medicine
            </button>
          </div>
        </div>

        {/* Selected medicines */}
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
              Clear list
            </button>
          </div>
        )}

        {/* Quick examples */}
        <div className="border-t border-slate-100 pt-4">
          <div className="text-xs font-semibold text-slate-700 mb-2">
            Or try an example pair:
          </div>
          <div className="flex flex-wrap gap-2">
            {DRUG_CHECK_PRESETS.slice(0, 4).map((preset) => (
              <button
                key={preset.label}
                type="button"
                onClick={() => {
                  setMeds(preset.meds);
                  void runCheck(preset.meds);
                }}
                className="min-h-[38px] px-3 py-1.5 rounded-lg text-xs font-medium bg-slate-50 border border-slate-200 text-slate-800 hover:bg-teal-50 hover:border-teal-300 transition-colors"
              >
                {preset.label}
              </button>
            ))}
          </div>
        </div>
      </div>

      {error && (
        <div role="alert" className="rounded-lg bg-rose-50 border border-rose-200 px-4 py-3 text-sm text-rose-900">
          {error}
        </div>
      )}

      {loading && (
        <div className="bg-white rounded-xl border border-slate-200 p-8 flex items-center justify-center gap-2 text-sm text-slate-700">
          <Loader2 className="h-4 w-4 animate-spin text-teal-700" aria-hidden="true" />
          Checking combinations...
        </div>
      )}

      {/* Helpful empty prompt */}
      {!loading && !response && (
        <div className="bg-white rounded-xl border border-dashed border-slate-300 p-10 text-center space-y-2">
          <Pill className="h-8 w-8 text-slate-400 mx-auto" aria-hidden="true" />
          <p className="text-sm font-medium text-slate-800">
            {meds.length === 1
              ? `Add at least one more medicine to compare with ${meds[0]}`
              : "Add two or more medicines above to check automatically"}
          </p>
          <p className="text-xs text-slate-600">
            Results appear right away and are sorted from most urgent to least urgent.
          </p>
        </div>
      )}

      {/* Results */}
      {!loading && response && (
        <div className="space-y-4" aria-live="polite">
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
            <div className="rounded-xl bg-rose-50 border border-rose-200 p-4">
              <div className="text-xs font-semibold text-rose-900">Do not combine</div>
              <div className="text-2xl font-bold text-rose-950 mt-1 tabular-nums">
                {response.severity_summary.contraindicated}
              </div>
            </div>
            <div className="rounded-xl bg-orange-50 border border-orange-200 p-4">
              <div className="text-xs font-semibold text-orange-900">Serious risk</div>
              <div className="text-2xl font-bold text-orange-950 mt-1 tabular-nums">
                {response.severity_summary.severe}
              </div>
            </div>
            <div className="rounded-xl bg-amber-50 border border-amber-200 p-4">
              <div className="text-xs font-semibold text-amber-900">Use with caution</div>
              <div className="text-2xl font-bold text-amber-950 mt-1 tabular-nums">
                {response.severity_summary.moderate}
              </div>
            </div>
            <div className="rounded-xl bg-slate-50 border border-slate-200 p-4">
              <div className="text-xs font-semibold text-slate-700">Medicines checked</div>
              <div className="text-2xl font-bold text-slate-900 mt-1 tabular-nums">
                {response.medication_count}
              </div>
            </div>
          </div>

          {response.interactions.length === 0 ? (
            <div className="bg-emerald-50 border border-emerald-200 rounded-xl p-5 flex items-start gap-3 text-sm text-emerald-950">
              <CheckCircle2 className="h-5 w-5 text-emerald-700 shrink-0 mt-0.5" aria-hidden="true" />
              <span>
                No conflicts matched for <strong>{response.medications_checked.join(", ")}</strong> in our 14-pair neurological checklist. Always double-check with a pharmacist or doctor.
              </span>
            </div>
          ) : (
            <div className="space-y-3">
              {response.interactions.map((di) => {
                const open = expandedId === di.id;
                return (
                  <div
                    key={di.id}
                    className="bg-white rounded-xl border border-slate-200 overflow-hidden"
                  >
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
                      <span className="flex items-center gap-2 text-xs text-slate-600">
                        <span>{open ? "Hide" : "Details"}</span>
                        {open ? (
                          <ChevronUp className="h-4 w-4" aria-hidden="true" />
                        ) : (
                          <ChevronDown className="h-4 w-4" aria-hidden="true" />
                        )}
                      </span>
                    </button>

                    {open && (
                      <div className="px-5 pb-5 pt-3 border-t border-slate-100 bg-slate-50 space-y-3 text-sm">
                        <p className="text-xs text-slate-700 leading-relaxed">
                          <strong>Matched inputs:</strong> {di.matched_input.join(" and ")}
                        </p>
                        <p className="text-xs text-slate-700 leading-relaxed">
                          <strong>How they interact:</strong> {di.mechanism}
                        </p>

                        <div className="grid grid-cols-1 md:grid-cols-2 gap-4 text-xs">
                          <div>
                            <div className="font-semibold text-slate-900 mb-1 flex items-center gap-1.5">
                              <AlertOctagon className="h-3.5 w-3.5 text-rose-700" aria-hidden="true" />
                              Possible effects
                            </div>
                            <ul className="list-disc pl-5 space-y-1 text-slate-700">
                              {di.clinical_effects.map((e) => (
                                <li key={e}>{e}</li>
                              ))}
                            </ul>
                          </div>
                          <div>
                            <div className="font-semibold text-slate-900 mb-1 flex items-center gap-1.5">
                              <CheckCircle2 className="h-3.5 w-3.5 text-teal-700" aria-hidden="true" />
                              Recommended next steps
                            </div>
                            <ul className="list-disc pl-5 space-y-1 text-slate-700">
                              {di.recommendations.map((r) => (
                                <li key={r}>{r}</li>
                              ))}
                            </ul>
                          </div>
                        </div>

                        <p className="text-xs text-slate-600 pt-1">
                          <strong>Source:</strong> {di.references}
                        </p>
                      </div>
                    )}
                  </div>
                );
              })}
            </div>
          )}
        </div>
      )}

      {/* Searchable Reference List (Cards on mobile, Table on desktop — zero horizontal scroll!) */}
      <details className="group bg-white rounded-xl border border-slate-200">
        <summary className="disclosure-summary cursor-pointer px-6 py-4 flex items-center justify-between gap-3 hover:bg-slate-50 rounded-xl">
          <span>
            <span className="block text-sm font-semibold text-slate-900">
              Browse all {DRUG_INTERACTIONS.length} checked medicine pairs
            </span>
            <span className="block text-xs text-slate-600">
              Searchable reference list with plain-language risk levels.
            </span>
          </span>
          <ChevronDown
            className="h-4 w-4 text-slate-500 shrink-0 transition-transform group-open:rotate-180"
            aria-hidden="true"
          />
        </summary>

        <div className="px-6 pb-6 pt-3 border-t border-slate-100 space-y-4">
          <div className="max-w-sm">
            <label htmlFor="formulary-search" className="block text-xs font-medium text-slate-700 mb-1">
              Filter by medicine or drug class
            </label>
            <div className="relative">
              <Search className="h-4 w-4 text-slate-500 absolute left-3 top-3" aria-hidden="true" />
              <input
                id="formulary-search"
                type="text"
                placeholder="e.g., SSRI, lithium, migraine..."
                value={tableQuery}
                onChange={(e) => setTableQuery(e.target.value)}
                className="w-full min-h-[40px] rounded-lg border border-slate-300 bg-white pl-9 pr-3 py-1.5 text-sm"
              />
            </div>
          </div>

          <div className="text-xs text-slate-600 flex flex-wrap gap-3">
            <span><strong>Do not combine:</strong> never take together</span>
            <span><strong>Serious risk:</strong> close medical monitoring needed</span>
            <span><strong>Use with caution:</strong> dose changes or lab checks</span>
          </div>

          {/* Mobile stacked cards */}
          <div className="md:hidden space-y-3">
            {filteredTable.map((entry) => (
              <div key={entry.id} className="rounded-lg border border-slate-200 p-4 space-y-2">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div className="text-sm font-semibold text-slate-900">
                    {entry.drug1} + {entry.drug2}
                  </div>
                  <SeverityBadge severity={entry.severity} />
                </div>
                <p className="text-xs text-slate-700">{entry.plain_explanation}</p>
                <button
                  type="button"
                  onClick={() => {
                    const pair = [entry.aliases1[0], entry.aliases2[0]];
                    setMeds(pair);
                    void runCheck(pair);
                    window.scrollTo({ top: 0, behavior: "smooth" });
                  }}
                  className="min-h-[38px] px-3 rounded-lg text-xs font-semibold text-teal-900 bg-teal-50 border border-teal-200"
                >
                  Check this pair
                </button>
              </div>
            ))}
          </div>

          {/* Desktop semantic table */}
          <div className="hidden md:block">
            <table className="w-full text-left text-xs">
              <thead>
                <tr className="border-b border-slate-200 text-slate-700 font-semibold">
                  <th className="py-2.5 pr-4">Pair</th>
                  <th className="py-2.5 pr-4">Risk level</th>
                  <th className="py-2.5 pr-4">Summary</th>
                  <th className="py-2.5 text-right">Action</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {filteredTable.map((entry) => (
                  <tr key={entry.id} className="hover:bg-slate-50">
                    <td className="py-3 pr-4 font-semibold text-slate-900 whitespace-nowrap">
                      {entry.drug1} + {entry.drug2}
                    </td>
                    <td className="py-3 pr-4 whitespace-nowrap">
                      <SeverityBadge severity={entry.severity} />
                    </td>
                    <td className="py-3 pr-4 text-slate-700 leading-relaxed">
                      {entry.plain_explanation}
                    </td>
                    <td className="py-3 text-right whitespace-nowrap">
                      <button
                        type="button"
                        onClick={() => {
                          const pair = [entry.aliases1[0], entry.aliases2[0]];
                          setMeds(pair);
                          void runCheck(pair);
                          window.scrollTo({ top: 0, behavior: "smooth" });
                        }}
                        className="min-h-[34px] px-3 rounded-lg text-xs font-semibold text-teal-900 bg-teal-50 border border-teal-200 hover:bg-teal-100"
                      >
                        Load
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      </details>
    </div>
  );
}
