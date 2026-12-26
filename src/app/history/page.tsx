"use client";

import React, { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import {
  ChevronDown,
  Download,
  RefreshCw,
  Search,
  Trash2,
} from "lucide-react";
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

  return (
    <div className="max-w-2xl space-y-6">
      <div>
        <h1 className="text-2xl sm:text-3xl font-bold tracking-tight text-slate-900">
          Saved cases
        </h1>
        <p className="text-sm text-slate-600 mt-1">
          Reports you save stay privately in this browser only.
        </p>
      </div>

      {cases.length > 0 && (
        <div className="flex flex-col sm:flex-row gap-3 items-stretch sm:items-center justify-between">
          <div className="relative flex-1">
            <label htmlFor="history-search" className="sr-only">
              Search saved cases
            </label>
            <Search className="h-4 w-4 text-slate-500 absolute left-3 top-3" aria-hidden="true" />
            <input
              id="history-search"
              type="text"
              placeholder="Search saved cases..."
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              className="w-full min-h-[42px] rounded-lg border border-slate-300 bg-white pl-9 pr-3 py-2 text-sm text-slate-900"
            />
          </div>
          <div className="flex flex-wrap items-center gap-1.5" role="group" aria-label="Filter by urgency">
            {(["all", "emergency", "urgent", "routine"] as const).map((level) => {
              const active = triageFilter === level;
              return (
                <button
                  key={level}
                  type="button"
                  aria-pressed={active}
                  onClick={() => setTriageFilter(level)}
                  className={`min-h-[38px] px-3 rounded-lg text-xs font-semibold capitalize border ${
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
              className="min-h-[38px] px-3 rounded-lg text-xs font-semibold text-rose-800 border border-rose-200 bg-rose-50 hover:bg-rose-100"
            >
              Delete all
            </button>
          </div>
        </div>
      )}

      {filtered.length === 0 ? (
        <div className="bg-white rounded-xl border border-dashed border-slate-300 p-10 text-center space-y-3">
          <p className="text-sm font-semibold text-slate-900">
            {cases.length === 0
              ? "No saved cases yet"
              : "No saved cases match your filter"}
          </p>
          <p className="text-xs text-slate-600">
            {cases.length === 0
              ? "Run an assessment and choose “Save to history” to keep it here."
              : "Clear the search or switch the filter back to All."}
          </p>
          {cases.length === 0 ? (
            <Link
              href="/assess"
              className="inline-flex items-center justify-center min-h-[44px] px-5 rounded-lg bg-teal-700 text-white text-sm font-semibold hover:bg-teal-800"
            >
              Start assessment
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
      ) : (
        <div className="space-y-3">
          {filtered.map((c) => {
            const isSelected = selected?.case_id === c.case_id;
            return (
              <div
                key={c.case_id}
                className={`bg-white rounded-xl border p-4 ${
                  isSelected ? "border-teal-500 ring-1 ring-teal-200" : "border-slate-200"
                }`}
              >
                <div className="flex items-start justify-between gap-3">
                  <button
                    type="button"
                    aria-expanded={isSelected}
                    onClick={() => setSelected(isSelected ? null : c)}
                    className="flex-1 text-left space-y-1 min-w-0"
                  >
                    <div className="flex flex-wrap items-center gap-2">
                      <TriageBadge level={c.triage_level} />
                      <span className="font-mono text-xs text-slate-600">{c.case_id}</span>
                    </div>
                    <h2 className="text-sm font-semibold text-slate-900">
                      {c.chief_complaint}
                    </h2>
                    <p className="text-xs text-slate-600">
                      Top match: <strong>{c.top_condition}</strong> ({formatPercent(c.confidence)}) · {formatDateTime(c.created_at)}
                    </p>
                  </button>
                  <div className="flex items-center gap-1 shrink-0">
                    <button
                      type="button"
                      aria-label={`Download ${c.case_id}`}
                      onClick={() => downloadJsonFile(`${c.case_id}.json`, c)}
                      className="inline-flex items-center justify-center w-10 h-10 rounded-lg text-slate-600 hover:bg-teal-50 hover:text-teal-800"
                    >
                      <Download className="h-4 w-4" aria-hidden="true" />
                    </button>
                    <button
                      type="button"
                      aria-label={`Delete ${c.case_id}`}
                      onClick={() => deleteCase(c.case_id)}
                      className="inline-flex items-center justify-center w-10 h-10 rounded-lg text-slate-600 hover:bg-rose-50 hover:text-rose-700"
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

      {/* Optional developer speed & cache disclosure */}
      <details className="group border-t border-slate-200 pt-4">
        <summary className="disclosure-summary cursor-pointer inline-flex items-center gap-2 min-h-[40px] text-sm font-medium text-slate-800 hover:text-teal-800">
          <span>Developer details: temporary memory (cache)</span>
          <ChevronDown
            className="h-4 w-4 text-slate-500 transition-transform group-open:rotate-180"
            aria-hidden="true"
          />
        </summary>
        <div className="mt-3 space-y-3 text-xs text-slate-700">
          <p>
            A <strong>cache</strong> is short-term server memory that remembers identical recent questions so repeat requests answer faster.
          </p>
          {cacheStats && (
            <div className="flex flex-wrap items-center justify-between gap-3 bg-white border border-slate-200 rounded-lg px-4 py-3">
              <span>
                Hits: <strong>{cacheStats.hits}</strong> · Misses: <strong>{cacheStats.misses}</strong> · Hit rate: <strong>{cacheStats.hit_rate_percent}%</strong> · Entries: <strong>{cacheStats.entries}/{cacheStats.max_entries}</strong>
              </span>
              <button
                type="button"
                onClick={() => void loadCacheStats()}
                className="inline-flex items-center gap-1 min-h-[34px] px-3 rounded-lg border border-slate-300 bg-white font-semibold hover:bg-slate-50"
              >
                <RefreshCw className="h-3.5 w-3.5" aria-hidden="true" /> Refresh
              </button>
            </div>
          )}
        </div>
      </details>
    </div>
  );
}
