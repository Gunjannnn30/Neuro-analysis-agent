"use client";

import React, { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import {
  Activity,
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
  const [triageFilter, setTriageFilter] = useState<"all" | "emergency" | "urgent" | "routine">("all");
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

  const latencyChart = cacheStats
    ? [
        { name: "Uncached (MISS)", ms: cacheStats.avg_miss_latency_ms || 0 },
        { name: "Cached (HIT)", ms: cacheStats.avg_hit_latency_ms || 0 },
      ]
    : [];

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-slate-900">
            Case History &amp; Cache Telemetry
          </h1>
          <p className="text-sm text-slate-600 mt-1">
            Cases are stored privately in your browser&apos;s local storage — no patient data persists on a remote database.
          </p>
        </div>
        <button
          type="button"
          onClick={() => void loadCacheStats()}
          className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-medium border border-slate-200 bg-white text-slate-700 hover:bg-slate-50"
        >
          <RefreshCw className="h-3.5 w-3.5" /> Refresh Telemetry
        </button>
      </div>

      {/* Live Server Cache Telemetry */}
      {cacheStats && (
        <div className="bg-white rounded-xl border border-slate-200 shadow-sm p-6 grid grid-cols-1 lg:grid-cols-3 gap-6">
          <div className="lg:col-span-2 grid grid-cols-2 sm:grid-cols-4 gap-3">
            <div className="rounded-lg bg-slate-50 border border-slate-100 p-3.5">
              <div className="text-[11px] font-medium text-slate-500 flex items-center gap-1">
                <Zap className="h-3.5 w-3.5 text-teal-600" /> Hit Rate
              </div>
              <div className="text-xl font-bold text-slate-900 mt-1 tabular-nums">
                {cacheStats.hit_rate_percent}%
              </div>
            </div>
            <div className="rounded-lg bg-slate-50 border border-slate-100 p-3.5">
              <div className="text-[11px] font-medium text-slate-500 flex items-center gap-1">
                <Database className="h-3.5 w-3.5 text-sky-600" /> Entries
              </div>
              <div className="text-xl font-bold text-slate-900 mt-1 tabular-nums">
                {cacheStats.entries}/{cacheStats.max_entries}
              </div>
            </div>
            <div className="rounded-lg bg-slate-50 border border-slate-100 p-3.5">
              <div className="text-[11px] font-medium text-slate-500">Hits / Misses</div>
              <div className="text-xl font-bold text-slate-900 mt-1 tabular-nums">
                {cacheStats.hits} / {cacheStats.misses}
              </div>
            </div>
            <div className="rounded-lg bg-slate-50 border border-slate-100 p-3.5">
              <div className="text-[11px] font-medium text-slate-500">Est. LLM Saved</div>
              <div className="text-xl font-bold text-emerald-700 mt-1 tabular-nums">
                ${cacheStats.estimated_cost_saved_usd.toFixed(3)}
              </div>
            </div>
          </div>

          <div className="h-28">
            <div className="text-[11px] font-semibold text-slate-500 mb-1">
              Avg Server Latency (ms)
            </div>
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={latencyChart} layout="vertical" margin={{ left: 10, right: 20 }}>
                <XAxis type="number" tick={{ fontSize: 10, fill: "#64748b" }} unit="ms" />
                <YAxis type="category" dataKey="name" width={105} tick={{ fontSize: 10, fill: "#475569" }} />
                <Tooltip contentStyle={{ fontSize: "12px", borderRadius: "8px" }} />
                <Bar dataKey="ms" fill="#0f766e" radius={[0, 4, 4, 0]} barSize={16} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>
      )}

      {/* Search & Filter Controls */}
      <div className="flex flex-col sm:flex-row gap-3 items-stretch sm:items-center justify-between">
        <div className="relative flex-1 max-w-md">
          <Search className="h-4 w-4 text-slate-400 absolute left-3 top-2.5" />
          <input
            type="text"
            placeholder="Search by complaint, ICD-10, diagnosis, or case ID..."
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            className="w-full rounded-lg border border-slate-300 bg-white pl-9 pr-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-teal-500"
          />
        </div>
        <div className="flex flex-wrap items-center gap-2">
          {(["all", "emergency", "urgent", "routine"] as const).map((level) => (
            <button
              key={level}
              type="button"
              onClick={() => setTriageFilter(level)}
              className={`px-3 py-1.5 rounded-lg text-xs font-medium capitalize border transition-colors ${
                triageFilter === level
                  ? "bg-slate-900 text-white border-slate-900"
                  : "bg-white text-slate-600 border-slate-200 hover:bg-slate-50"
              }`}
            >
              {level}
            </button>
          ))}
          {cases.length > 0 && (
            <button
              type="button"
              onClick={clearAll}
              className="px-3 py-1.5 rounded-lg text-xs font-medium text-rose-700 border border-rose-200 bg-rose-50 hover:bg-rose-100"
            >
              Clear All
            </button>
          )}
        </div>
      </div>

      {/* Saved Cases List */}
      {filtered.length === 0 ? (
        <div className="bg-white rounded-xl border border-dashed border-slate-300 p-12 text-center space-y-3">
          <Activity className="h-10 w-10 text-slate-300 mx-auto" />
          <p className="text-sm font-medium text-slate-700">
            {cases.length === 0 ? "No saved assessments yet" : "No cases match your filters"}
          </p>
          <p className="text-xs text-slate-500">
            Run a neurological assessment and click &quot;Save to History&quot; to inspect it here anytime.
          </p>
          <Link
            href="/assess"
            className="inline-flex items-center gap-2 px-4 py-2 rounded-lg bg-teal-700 text-white text-xs font-semibold hover:bg-teal-800"
          >
            Start an Assessment
          </Link>
        </div>
      ) : (
        <div className="space-y-3">
          {filtered.map((c) => (
            <div
              key={c.case_id}
              className={`bg-white rounded-xl border p-5 transition-all cursor-pointer ${
                selected?.case_id === c.case_id
                  ? "border-teal-400 ring-1 ring-teal-200 shadow-sm"
                  : "border-slate-200 hover:border-teal-300"
              }`}
              onClick={() => setSelected(selected?.case_id === c.case_id ? null : c)}
            >
              <div className="flex flex-wrap items-start justify-between gap-3">
                <div className="space-y-1 min-w-0">
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="font-mono text-xs bg-slate-100 text-slate-700 px-2 py-0.5 rounded">
                      {c.case_id}
                    </span>
                    <TriageBadge level={c.triage_level} />
                    {c.cache_hit && (
                      <span className="text-[11px] font-semibold text-sky-700 bg-sky-50 border border-sky-200 px-2 py-0.5 rounded-full">
                        Cache HIT · {c.latency_ms}ms
                      </span>
                    )}
                  </div>
                  <h3 className="text-sm font-semibold text-slate-900">{c.chief_complaint}</h3>
                  <p className="text-xs text-slate-600">
                    Top DDx: <strong>{c.top_condition}</strong>{" "}
                    <span className="font-mono text-slate-500">({c.icd10})</span> ·{" "}
                    {formatPercent(c.confidence)} confidence · {c.patient_age}yo {c.patient_gender}
                  </p>
                  <p className="text-[11px] text-slate-400">
                    Saved {formatDateTime(c.created_at)} · {c.interaction_count} drug interaction(s)
                  </p>
                </div>

                <div
                  className="flex items-center gap-2 shrink-0"
                  onClick={(e) => e.stopPropagation()}
                >
                  <button
                    type="button"
                    aria-label="Export case JSON"
                    onClick={() => downloadJsonFile(`${c.case_id}.json`, c)}
                    className="p-2 rounded-lg text-slate-500 hover:text-teal-700 hover:bg-teal-50"
                  >
                    <Download className="h-4 w-4" />
                  </button>
                  <button
                    type="button"
                    aria-label="Delete saved case"
                    onClick={() => deleteCase(c.case_id)}
                    className="p-2 rounded-lg text-slate-500 hover:text-rose-700 hover:bg-rose-50"
                  >
                    <Trash2 className="h-4 w-4" />
                  </button>
                </div>
              </div>
            </div>
          ))}
        </div>
      )}

      {selected && (
        <div className="pt-4 border-t border-slate-200">
          <DiagnosisResultsPanel result={selected.response} />
        </div>
      )}
    </div>
  );
}
