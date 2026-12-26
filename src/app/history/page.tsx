"use client";

import React, { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import {
  Activity,
  ChevronDown,
  Database,
  Download,
  RefreshCw,
  Search,
  Trash2,
  Zap,
} from "lucide-react";
import {
  BarChart,
  Bar,
  XAxis,
  YAxis,
  Tooltip,
  ResponsiveContainer,
} from "recharts";
import type { CacheStats, StoredCase } from "@/lib/types";
import { TriageBadge } from "@/components/Badge";
import { DiagnosisResultsPanel } from "@/components/DiagnosisResultsPanel";
import { downloadJsonFile, formatDateTime, formatPercent } from "@/lib/utils";

const STORAGE_KEY = "neuro_analysis_cases_v1";

export default function CaseHistoryPage() {
  const [cases, setCases] = useState<StoredCase[]>([]);
  const [query, setQuery] = useState("");
  const [triageFilter, setTriageFilter] = useState<
    "all" | "emergency" | "urgent" | "routine"
  >("all");
  const [selected, setSelected] = useState<StoredCase | null>(null);
  const [cacheStats, setCacheStats] = useState<CacheStats | null>(null);

  const loadCacheStats = async () => {
    try {
      const res = await fetch("/api/v1/cache/stats");
      if (res.ok) setCacheStats((await res.json()) as CacheStats);
    } catch {
      // ignore transient error
    }
  };

  useEffect(() => {
    try {
      const saved = JSON.parse(localStorage.getItem(STORAGE_KEY) || "[]") as StoredCase[];
      setCases(Array.isArray(saved) ? saved : []);
    } catch {
      setCases([]);
    }
    void loadCacheStats();
  }, []);

  const filtered = useMemo(() => {
    const q = query.toLowerCase().trim();
    return cases.filter((c) => {
      if (triageFilter !== "all" && c.triage_level !== triageFilter) return false;
      if (!q) return true;
      return (
        c.case_id.toLowerCase().includes(q) ||
        c.chief_complaint.toLowerCase().includes(q) ||
        c.top_condition.toLowerCase().includes(q) ||
        c.icd10.toLowerCase().includes(q) ||
        c.label.toLowerCase().includes(q)
      );
    });
  }, [cases, query, triageFilter]);

  const deleteCase = (caseId: string) => {
    const next = cases.filter((c) => c.case_id !== caseId);
    setCases(next);
    localStorage.setItem(STORAGE_KEY, JSON.stringify(next));
    if (selected?.case_id === caseId) setSelected(null);
  };

  const clearAll = () => {
    setCases([]);
    setSelected(null);
    localStorage.removeItem(STORAGE_KEY);
  };

  const hasTraffic = Boolean(cacheStats && cacheStats.hits + cacheStats.misses > 0);
  const latencyChart = hasTraffic && cacheStats
    ? [
        { name: "Fresh (MISS)", ms: cacheStats.avg_miss_latency_ms || 0 },
        { name: "Reused (HIT)", ms: cacheStats.avg_hit_latency_ms || 0 },
      ]
    : [];

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl sm:text-3xl font-bold tracking-tight text-slate-900">
          Saved assessments
        </h1>
        <p className="text-sm text-slate-600 mt-1 max-w-2xl">
          Reports you save are kept privately in this browser only — nothing is stored in a shared database.
        </p>
      </div>

      {/* Show search & filters ONLY when there are saved cases */}
      {cases.length > 0 && (
        <div className="flex flex-col sm:flex-row gap-3 items-stretch sm:items-center justify-between">
          <div className="relative flex-1 max-w-md">
            <label htmlFor="history-search" className="sr-only">
              Search saved assessments
            </label>
            <Search className="h-4 w-4 text-slate-500 absolute left-3 top-3" aria-hidden="true" />
            <input
              id="history-search"
              type="text"
              placeholder="Search by complaint, condition, or code..."
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              className="w-full min-h-[42px] rounded-lg border border-slate-300 bg-white pl-9 pr-3 py-2 text-sm text-slate-900"
            />
          </div>
          <div className="flex flex-wrap items-center gap-2" role="group" aria-label="Filter by urgency">
            {(["all", "emergency", "urgent", "routine"] as const).map((level) => {
              const active = triageFilter === level;
              return (
                <button
                  key={level}
                  type="button"
                  aria-pressed={active}
                  onClick={() => setTriageFilter(level)}
                  className={`min-h-[38px] px-3.5 rounded-lg text-xs font-semibold capitalize border transition-colors ${
                    active
                      ? "bg-slate-900 text-white border-slate-900"
                      : "bg-white text-slate-700 border-slate-300 hover:bg-slate-50"
                  }`}
                >
                  {level}
                </button>
              );
            })}
            <button
              type="button"
              onClick={clearAll}
              className="min-h-[38px] px-3.5 rounded-lg text-xs font-semibold text-rose-800 border border-rose-200 bg-rose-50 hover:bg-rose-100"
            >
              Delete all
            </button>
          </div>
        </div>
      )}

      {/* Empty or Filtered List */}
      {filtered.length === 0 ? (
        <div className="bg-white rounded-xl border border-dashed border-slate-300 p-12 text-center space-y-3">
          <Activity className="h-9 w-9 text-slate-400 mx-auto" aria-hidden="true" />
          <p className="text-base font-semibold text-slate-900">
            {cases.length === 0
              ? "No saved assessments yet"
              : "No saved cases match your filter"}
          </p>
          <p className="text-sm text-slate-600 max-w-md mx-auto">
            {cases.length === 0
              ? "After you run an assessment, select “Save to history” to keep the report here for later review."
              : "Try clearing the search box or switching the urgency filter back to All."}
          </p>
          <div className="pt-2">
            {cases.length === 0 ? (
              <Link
                href="/assess"
                className="inline-flex items-center justify-center min-h-[44px] px-5 rounded-lg bg-teal-700 text-white text-sm font-semibold hover:bg-teal-800"
              >
                Start an assessment
              </Link>
            ) : (
              <button
                type="button"
                onClick={() => {
                  setQuery("");
                  setTriageFilter("all");
                }}
                className="inline-flex items-center justify-center min-h-[42px] px-4 rounded-lg border border-slate-300 bg-white text-sm font-medium text-slate-800 hover:bg-slate-50"
              >
                Reset filters
              </button>
            )}
          </div>
        </div>
      ) : (
        <div className="space-y-3">
          {filtered.map((c) => {
            const isSelected = selected?.case_id === c.case_id;
            return (
              <div
                key={c.case_id}
                className={`bg-white rounded-xl border p-5 transition-colors ${
                  isSelected
                    ? "border-teal-500 ring-1 ring-teal-200"
                    : "border-slate-200 hover:border-teal-300"
                }`}
              >
                <div className="flex flex-wrap items-start justify-between gap-4">
                  <button
                    type="button"
                    aria-expanded={isSelected}
                    onClick={() => setSelected(isSelected ? null : c)}
                    className="flex-1 text-left space-y-1.5 min-w-0"
                  >
                    <div className="flex flex-wrap items-center gap-2">
                      <TriageBadge level={c.triage_level} />
                      <span className="font-mono text-xs bg-slate-100 text-slate-700 px-2 py-0.5 rounded">
                        {c.case_id}
                      </span>
                    </div>
                    <h2 className="text-sm font-semibold text-slate-900">
                      {c.chief_complaint}
                    </h2>
                    <p className="text-xs text-slate-700">
                      Top match: <strong>{c.top_condition}</strong> ·{" "}
                      {formatPercent(c.confidence)} confidence · {c.patient_age}yo{" "}
                      {c.patient_gender}
                    </p>
                    <p className="text-xs text-slate-600">
                      Saved {formatDateTime(c.created_at)} · {c.interaction_count}{" "}
                      medication warning{c.interaction_count === 1 ? "" : "s"}
                    </p>
                  </button>

                  <div className="flex items-center gap-1 shrink-0">
                    <button
                      type="button"
                      aria-label={`Download JSON for ${c.case_id}`}
                      onClick={() => downloadJsonFile(`${c.case_id}.json`, c)}
                      className="inline-flex items-center justify-center w-10 h-10 rounded-lg text-slate-600 hover:text-teal-800 hover:bg-teal-50"
                    >
                      <Download className="h-4 w-4" aria-hidden="true" />
                    </button>
                    <button
                      type="button"
                      aria-label={`Delete saved case ${c.case_id}`}
                      onClick={() => deleteCase(c.case_id)}
                      className="inline-flex items-center justify-center w-10 h-10 rounded-lg text-slate-600 hover:text-rose-700 hover:bg-rose-50"
                    >
                      <Trash2 className="h-4 w-4" aria-hidden="true" />
                    </button>
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      )}

      {selected && (
        <div className="pt-4 border-t border-slate-200">
          <DiagnosisResultsPanel result={selected.response} />
        </div>
      )}

      {/* Collapsed developer cache metrics */}
      <details className="group bg-white rounded-xl border border-slate-200">
        <summary className="disclosure-summary cursor-pointer px-5 py-4 flex items-center justify-between gap-3 hover:bg-slate-50 rounded-xl">
          <span>
            <span className="block text-sm font-semibold text-slate-900">
              Developer details: Caching &amp; speed metrics
            </span>
            <span className="block text-xs text-slate-600">
              Shows how repeated identical queries reuse temporary memory to respond faster.
            </span>
          </span>
          <ChevronDown
            className="h-4 w-4 text-slate-500 shrink-0 transition-transform group-open:rotate-180"
            aria-hidden="true"
          />
        </summary>

        <div className="px-5 pb-5 pt-4 border-t border-slate-100 space-y-4">
          <div className="flex justify-end">
            <button
              type="button"
              onClick={() => void loadCacheStats()}
              className="inline-flex items-center gap-1.5 min-h-[38px] px-3.5 rounded-lg text-xs font-semibold border border-slate-300 bg-white text-slate-800 hover:bg-slate-50"
            >
              <RefreshCw className="h-3.5 w-3.5" aria-hidden="true" /> Refresh
            </button>
          </div>

          {cacheStats ? (
            <div className="space-y-4">
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
                <div className="rounded-lg bg-slate-50 border border-slate-200 p-3.5">
                  <div className="text-xs text-slate-600 flex items-center gap-1">
                    <Zap className="h-3.5 w-3.5 text-teal-700" aria-hidden="true" /> Hit rate
                  </div>
                  <div className="text-xl font-bold text-slate-900 mt-1 tabular-nums">
                    {cacheStats.hit_rate_percent}%
                  </div>
                </div>
                <div className="rounded-lg bg-slate-50 border border-slate-200 p-3.5">
                  <div className="text-xs text-slate-600 flex items-center gap-1">
                    <Database className="h-3.5 w-3.5 text-sky-700" aria-hidden="true" /> Stored entries
                  </div>
                  <div className="text-xl font-bold text-slate-900 mt-1 tabular-nums">
                    {cacheStats.entries}/{cacheStats.max_entries}
                  </div>
                </div>
                <div className="rounded-lg bg-slate-50 border border-slate-200 p-3.5">
                  <div className="text-xs text-slate-600">Hits / misses</div>
                  <div className="text-xl font-bold text-slate-900 mt-1 tabular-nums">
                    {cacheStats.hits} / {cacheStats.misses}
                  </div>
                </div>
                <div className="rounded-lg bg-slate-50 border border-slate-200 p-3.5">
                  <div className="text-xs text-slate-600">Est. API saved</div>
                  <div className="text-xl font-bold text-emerald-800 mt-1 tabular-nums">
                    ${cacheStats.estimated_cost_saved_usd.toFixed(3)}
                  </div>
                </div>
              </div>

              {hasTraffic ? (
                <div className="h-28 w-full max-w-md">
                  <div className="text-xs font-semibold text-slate-700 mb-1">
                    Average server response time (ms)
                  </div>
                  <ResponsiveContainer width="100%" height="100%">
                    <BarChart data={latencyChart} layout="vertical" margin={{ left: 10, right: 20 }}>
                      <XAxis type="number" tick={{ fontSize: 10, fill: "#475569" }} unit="ms" />
                      <YAxis type="category" dataKey="name" width={105} tick={{ fontSize: 11, fill: "#1e293b" }} />
                      <Tooltip contentStyle={{ fontSize: "12px", borderRadius: "8px" }} />
                      <Bar dataKey="ms" fill="#0f766e" radius={[0, 4, 4, 0]} barSize={16} />
                    </BarChart>
                  </ResponsiveContainer>
                </div>
              ) : (
                <p className="text-xs text-slate-600 bg-slate-50 border border-slate-200 rounded-lg px-4 py-3">
                  No requests have been recorded on this server instance yet. Run an assessment twice to compare fresh vs. cached speed.
                </p>
              )}
            </div>
          ) : (
            <p className="text-xs text-slate-600">Loading cache statistics...</p>
          )}
        </div>
      </details>
    </div>
  );
}
