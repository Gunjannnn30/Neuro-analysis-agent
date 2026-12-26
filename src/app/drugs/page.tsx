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
  Trash2,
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
  const [meds, setMeds] = useState<string[]>(["Warfarin", "Aspirin"]);
  const [input, setInput] = useState("");
  const [loading, setLoading] = useState(false);
  const [response, setResponse] = useState<CheckResponse | null>(null);
  const [expandedId, setExpandedId] = useState<string | null>(null);
  const [tableQuery, setTableQuery] = useState("");

  const addMed = (value: string) => {
    const clean = value.trim();
    if (!clean) return;
    if (!meds.some((m) => m.toLowerCase() === clean.toLowerCase())) {
      setMeds((prev) => [...prev, clean]);
    }
    setInput("");
  };

  const runCheck = async (overrideMeds?: string[]) => {
    const list = overrideMeds ?? meds;
    if (list.length < 2) return;
    setLoading(true);
    try {
      const res = await fetch("/api/v1/drug-interactions", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ medications: list }),
      });
      const data = (await res.json()) as CheckResponse;
      setResponse(data);
      setExpandedId(data.interactions[0]?.id ?? null);
    } finally {
      setLoading(false);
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
        <h1 className="text-2xl font-bold tracking-tight text-slate-900">
          Neurological Drug Interaction Checker
        </h1>
        <p className="text-sm text-slate-600 mt-1">
          Screen 2 or more medications for pairwise conflicts using class-member alias resolution (e.g., <code className="bg-slate-200/60 px-1 rounded">fluoxetine</code> automatically resolves to <strong>SSRIs</strong>).
        </p>
      </div>

      {/* Checker Panel */}
      <div className="bg-white rounded-xl border border-slate-200 shadow-sm p-6 space-y-5">
        <div>
          <div className="text-xs font-semibold uppercase tracking-wide text-slate-500 mb-2">
            Quick-Test Presets
          </div>
          <div className="flex flex-wrap gap-2">
            {DRUG_CHECK_PRESETS.map((preset) => (
              <button
                key={preset.label}
                type="button"
                onClick={() => {
                  setMeds(preset.meds);
                  void runCheck(preset.meds);
                }}
                className="px-3 py-1.5 rounded-lg text-xs font-medium bg-slate-50 border border-slate-200 text-slate-700 hover:bg-teal-50 hover:border-teal-300 transition-colors"
              >
                {preset.label}
              </button>
            ))}
          </div>
        </div>

        <div className="flex flex-col sm:flex-row gap-2">
          <input
            list="drug-list"
            type="text"
            placeholder="Add medication name (generic or brand, e.g., Sinemet, Naproxen, Topiramate)"
            value={input}
            onChange={(e) => setInput(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === "Enter") {
                e.preventDefault();
                addMed(input);
              }
            }}
            className="flex-1 rounded-lg border border-slate-300 px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-teal-500"
          />
          <datalist id="drug-list">
            {FORMULARY_SUGGESTIONS.map((m) => (
              <option key={m} value={m} />
            ))}
          </datalist>
          <button
            type="button"
            onClick={() => addMed(input)}
            className="px-4 py-2 rounded-lg text-sm font-medium bg-slate-900 text-white hover:bg-slate-800"
          >
            Add Medication
          </button>
          <button
            type="button"
            disabled={meds.length < 2 || loading}
            onClick={() => void runCheck()}
            className="inline-flex items-center justify-center gap-1.5 px-5 py-2 rounded-lg text-sm font-semibold bg-teal-700 text-white hover:bg-teal-800 disabled:opacity-50"
          >
            {loading ? <Loader2 className="h-4 w-4 animate-spin" /> : <Pill className="h-4 w-4" />}
            Check ({meds.length})
          </button>
        </div>

        <div className="flex flex-wrap gap-2 items-center min-h-[32px]">
          {meds.length === 0 ? (
            <span className="text-xs text-slate-400">No medications added yet.</span>
          ) : (
            meds.map((m) => (
              <span
                key={m}
                className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-teal-50 border border-teal-200 text-teal-900 text-xs font-medium"
              >
                {m}
                <button
                  type="button"
                  onClick={() => setMeds((p) => p.filter((x) => x !== m))}
                  className="hover:text-rose-600"
                  aria-label={`Remove ${m}`}
                >
                  <Trash2 className="h-3 w-3" />
                </button>
              </span>
            ))
          )}
          {meds.length > 0 && (
            <button
              type="button"
              onClick={() => {
                setMeds([]);
                setResponse(null);
              }}
              className="text-xs text-slate-500 hover:text-rose-600 ml-2 underline"
            >
              Clear all
            </button>
          )}
        </div>
      </div>

      {/* Results */}
      {response && (
        <div className="space-y-4">
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
            <div className="rounded-xl bg-rose-50 border border-rose-200 p-4">
              <div className="text-xs font-semibold text-rose-700">Contraindicated</div>
              <div className="text-2xl font-bold text-rose-900 mt-1 tabular-nums">
                {response.severity_summary.contraindicated}
              </div>
            </div>
            <div className="rounded-xl bg-orange-50 border border-orange-200 p-4">
              <div className="text-xs font-semibold text-orange-700">Severe</div>
              <div className="text-2xl font-bold text-orange-900 mt-1 tabular-nums">
                {response.severity_summary.severe}
              </div>
            </div>
            <div className="rounded-xl bg-amber-50 border border-amber-200 p-4">
              <div className="text-xs font-semibold text-amber-700">Moderate</div>
              <div className="text-2xl font-bold text-amber-900 mt-1 tabular-nums">
                {response.severity_summary.moderate}
              </div>
            </div>
            <div className="rounded-xl bg-emerald-50 border border-emerald-200 p-4">
              <div className="text-xs font-semibold text-emerald-700">Drugs Checked</div>
              <div className="text-2xl font-bold text-emerald-900 mt-1 tabular-nums">
                {response.medication_count}
              </div>
            </div>
          </div>

          {response.interactions.length === 0 ? (
            <div className="bg-emerald-50 border border-emerald-200 rounded-xl p-5 flex items-center gap-3 text-sm text-emerald-900">
              <CheckCircle2 className="h-5 w-5 text-emerald-600 shrink-0" />
              No interactions found among{" "}
              <strong>{response.medications_checked.join(", ")}</strong> in our 14-pair curated reference database.
            </div>
          ) : (
            <div className="space-y-3">
              {response.interactions.map((di) => {
                const open = expandedId === di.id;
                return (
                  <div
                    key={di.id}
                    className="bg-white rounded-xl border border-slate-200 shadow-sm overflow-hidden"
                  >
                    <button
                      type="button"
                      onClick={() => setExpandedId(open ? null : di.id)}
                      className="w-full px-5 py-4 flex flex-wrap items-center justify-between gap-3 text-left hover:bg-slate-50"
                    >
                      <div className="space-y-1">
                        <div className="flex flex-wrap items-center gap-2">
                          <span className="text-sm font-semibold text-slate-900">
                            {di.drug1} + {di.drug2}
                          </span>
                          <SeverityBadge severity={di.severity} />
                        </div>
                        <p className="text-xs text-slate-600">{di.description}</p>
                      </div>
                      <div className="flex items-center gap-2 text-xs text-slate-500">
                        <span>Matched: {di.matched_input.join(" + ")}</span>
                        {open ? (
                          <ChevronUp className="h-4 w-4" />
                        ) : (
                          <ChevronDown className="h-4 w-4" />
                        )}
                      </div>
                    </button>

                    {open && (
                      <div className="px-5 pb-5 pt-3 border-t border-slate-100 bg-slate-50/70 space-y-3 text-sm">
                        <div className="rounded-lg bg-white border border-slate-200 p-3">
                          <div className="text-[11px] font-semibold uppercase tracking-wide text-teal-700 mb-1">
                            Plain-English Summary
                          </div>
                          <p className="text-slate-800">{di.plain_explanation}</p>
                        </div>

                        <p className="text-xs text-slate-700">
                          <strong>Pharmacological Mechanism:</strong> {di.mechanism}
                        </p>

                        <div className="grid grid-cols-1 md:grid-cols-2 gap-4 text-xs">
                          <div>
                            <div className="font-semibold text-slate-800 mb-1 flex items-center gap-1">
                              <AlertOctagon className="h-3.5 w-3.5 text-rose-600" />
                              Potential Clinical Effects
                            </div>
                            <ul className="list-disc pl-5 space-y-1 text-slate-700">
                              {di.clinical_effects.map((e) => (
                                <li key={e}>{e}</li>
                              ))}
                            </ul>
                          </div>
                          <div>
                            <div className="font-semibold text-slate-800 mb-1 flex items-center gap-1">
                              <CheckCircle2 className="h-3.5 w-3.5 text-teal-600" />
                              Management Recommendations
                            </div>
                            <ul className="list-disc pl-5 space-y-1 text-slate-700">
                              {di.recommendations.map((r) => (
                                <li key={r}>{r}</li>
                              ))}
                            </ul>
                          </div>
                        </div>

                        <div className="text-[11px] text-slate-500 pt-1">
                          <strong>Literature Reference:</strong> {di.references}
                        </div>
                      </div>
                    )}
                  </div>
                );
              })}
            </div>
          )}
        </div>
      )}

      {/* Searchable Reference Database */}
      <div className="bg-white rounded-xl border border-slate-200 shadow-sm p-6 space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h2 className="text-base font-semibold text-slate-900">
              Curated Neurological Formulary ({DRUG_INTERACTIONS.length} pairs)
            </h2>
            <p className="text-xs text-slate-500">
              Click any row to load those two drugs directly into the checker above.
            </p>
          </div>
          <div className="relative w-full sm:w-64">
            <Search className="h-4 w-4 text-slate-400 absolute left-3 top-2.5" />
            <input
              type="text"
              placeholder="Filter drugs or classes..."
              value={tableQuery}
              onChange={(e) => setTableQuery(e.target.value)}
              className="w-full rounded-lg border border-slate-300 pl-9 pr-3 py-1.5 text-sm focus:outline-none focus:ring-2 focus:ring-teal-500"
            />
          </div>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead>
              <tr className="border-b border-slate-200 text-slate-500 uppercase tracking-wider">
                <th className="py-2.5 pr-4">Pair</th>
                <th className="py-2.5 pr-4">Severity</th>
                <th className="py-2.5 pr-4">Resolved Class Members</th>
                <th className="py-2.5">Summary</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {filteredTable.map((entry) => (
                <tr
                  key={entry.id}
                  onClick={() => {
                    const pair = [entry.aliases1[0], entry.aliases2[0]];
                    setMeds(pair);
                    void runCheck(pair);
                    window.scrollTo({ top: 0, behavior: "smooth" });
                  }}
                  className="hover:bg-teal-50/50 cursor-pointer transition-colors"
                >
                  <td className="py-3 pr-4 font-semibold text-slate-900 whitespace-nowrap">
                    {entry.drug1} + {entry.drug2}
                  </td>
                  <td className="py-3 pr-4 whitespace-nowrap">
                    <SeverityBadge severity={entry.severity} />
                  </td>
                  <td className="py-3 pr-4 text-slate-500">
                    {entry.aliases1.slice(0, 2).join(", ")} ↔{" "}
                    {entry.aliases2.slice(0, 2).join(", ")}
                  </td>
                  <td className="py-3 text-slate-700">{entry.description}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
