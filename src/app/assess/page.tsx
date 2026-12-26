"use client";

import React, { Suspense, useEffect, useState } from "react";
import { useSearchParams } from "next/navigation";
import {
  Activity,
  FlaskConical,
  Loader2,
  Plus,
  RotateCcw,
  Trash2,
  Zap,
} from "lucide-react";
import { DEMO_CASES } from "@/lib/demo-cases";
import { FORMULARY_SUGGESTIONS } from "@/lib/medical-knowledge";
import type {
  DiagnosisRequest,
  DiagnosisResponse,
  Gender,
  Severity,
  StoredCase,
  Symptom,
} from "@/lib/types";
import { HelpHint, TriageBadge } from "@/components/Badge";
import { DiagnosisResultsPanel } from "@/components/DiagnosisResultsPanel";

const STORAGE_KEY = "neuro_analysis_cases_v1";

const EMPTY_FORM: DiagnosisRequest = {
  patient_info: {
    age: 45,
    gender: "female",
    medical_history: [],
    current_medications: [],
    allergies: [],
  },
  symptoms: [
    { name: "", severity: "moderate", duration_days: 3, description: "" },
  ],
  vital_signs: {
    bp_systolic: 120,
    bp_diastolic: 80,
    heart_rate: 72,
    temperature: 37.0,
    spo2: 98,
  },
  imaging_studies: [],
  chief_complaint: "",
  history_present_illness: "",
};

function AssessWorkspace() {
  const searchParams = useSearchParams();
  const [form, setForm] = useState<DiagnosisRequest>(EMPTY_FORM);
  const [activeDemoId, setActiveDemoId] = useState<string | null>(null);
  const [historyInput, setHistoryInput] = useState("");
  const [medInput, setMedInput] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [result, setResult] = useState<DiagnosisResponse | null>(null);
  const [savedCaseIds, setSavedCaseIds] = useState<Set<string>>(new Set());

  const loadDemo = (demoId: string) => {
    const found = DEMO_CASES.find((d) => d.case_id === demoId);
    if (!found) return;
    setForm(structuredClone(found.payload));
    setActiveDemoId(found.case_id);
    setHistoryInput(found.payload.patient_info.medical_history.join(", "));
    setResult(null);
    setError(null);
  };

  useEffect(() => {
    const demoParam = searchParams.get("demo");
    if (demoParam) {
      loadDemo(demoParam);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [searchParams]);

  const updateSymptom = (idx: number, patch: Partial<Symptom>) => {
    setForm((prev) => ({
      ...prev,
      symptoms: prev.symptoms.map((s, i) => (i === idx ? { ...s, ...patch } : s)),
    }));
  };

  const addSymptom = () => {
    setForm((prev) => ({
      ...prev,
      symptoms: [
        ...prev.symptoms,
        { name: "", severity: "moderate", duration_days: 1, description: "" },
      ],
    }));
  };

  const removeSymptom = (idx: number) => {
    setForm((prev) => ({
      ...prev,
      symptoms: prev.symptoms.filter((_, i) => i !== idx),
    }));
  };

  const addMedication = (med: string) => {
    const trimmed = med.trim();
    if (!trimmed) return;
    setForm((prev) => {
      if (
        prev.patient_info.current_medications.some(
          (m) => m.toLowerCase() === trimmed.toLowerCase()
        )
      ) {
        return prev;
      }
      return {
        ...prev,
        patient_info: {
          ...prev.patient_info,
          current_medications: [...prev.patient_info.current_medications, trimmed],
        },
      };
    });
    setMedInput("");
  };

  const removeMedication = (med: string) => {
    setForm((prev) => ({
      ...prev,
      patient_info: {
        ...prev.patient_info,
        current_medications: prev.patient_info.current_medications.filter(
          (m) => m !== med
        ),
      },
    }));
  };

  const runAnalysis = async (bypassCache = false) => {
    setLoading(true);
    setError(null);

    const payload: DiagnosisRequest = {
      ...form,
      patient_info: {
        ...form.patient_info,
        medical_history: historyInput
          .split(",")
          .map((s) => s.trim())
          .filter(Boolean),
      },
      symptoms: form.symptoms.filter((s) => s.name.trim().length > 0),
    };

    if (payload.symptoms.length === 0) {
      setError("Please add at least one symptom before running the analysis.");
      setLoading(false);
      return;
    }

    try {
      const res = await fetch("/api/v1/diagnosis", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          ...(bypassCache ? { "x-bypass-cache": "true" } : {}),
        },
        body: JSON.stringify(payload),
      });
      const data = await res.json();
      if (!res.ok) {
        setError(data.error || "Please double-check all required fields.");
        setLoading(false);
        return;
      }
      setResult(data as DiagnosisResponse);
    } catch {
      setError("Network error while calling the diagnosis API. Please try again.");
    } finally {
      setLoading(false);
    }
  };

  const saveCurrentCase = () => {
    if (!result || savedCaseIds.has(result.case_id)) return;
    const stored: StoredCase = {
      case_id: result.case_id,
      created_at: result.timestamp,
      label:
        DEMO_CASES.find((d) => d.case_id === activeDemoId)?.short_label ||
        result.diagnosis[0]?.condition.split("(")[0].trim() ||
        "Neuro Case",
      patient_age: form.patient_info.age,
      patient_gender: form.patient_info.gender,
      chief_complaint: form.chief_complaint,
      top_condition: result.diagnosis[0]?.condition ?? "Evaluation required",
      icd10: result.diagnosis[0]?.icd10 ?? "R29.898",
      confidence: result.confidence,
      triage_level: result.triage_level,
      interaction_count: result.drug_interactions.length,
      cache_hit: result.cache_meta.hit,
      latency_ms: result.cache_meta.latency_ms,
      request: {
        ...form,
        patient_info: {
          ...form.patient_info,
          medical_history: historyInput
            .split(",")
            .map((s) => s.trim())
            .filter(Boolean),
        },
      },
      response: result,
    };

    try {
      const existing = JSON.parse(localStorage.getItem(STORAGE_KEY) || "[]") as StoredCase[];
      const next = [stored, ...existing].slice(0, 50);
      localStorage.setItem(STORAGE_KEY, JSON.stringify(next));
      setSavedCaseIds((prev) => new Set(prev).add(result.case_id));
    } catch {
      setError("Could not save to local browser storage.");
    }
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    void runAnalysis(false);
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-slate-900">
            Neurological Case Assessment
          </h1>
          <p className="text-sm text-slate-600 mt-1">
            Load a peer-reviewed case in one click or enter custom clinical findings below.
          </p>
        </div>
        <button
          type="button"
          onClick={() => {
            setForm(structuredClone(EMPTY_FORM));
            setActiveDemoId(null);
            setHistoryInput("");
            setMedInput("");
            setResult(null);
            setError(null);
          }}
          className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-medium border border-slate-200 bg-white text-slate-700 hover:bg-slate-50"
        >
          <RotateCcw className="h-3.5 w-3.5" /> Reset Form
        </button>
      </div>

      {/* Quick Demo Case Selector */}
      <div className="bg-white rounded-xl border border-slate-200 p-4">
        <div className="flex items-center gap-2 text-xs font-semibold uppercase tracking-wide text-slate-500 mb-3">
          <FlaskConical className="h-3.5 w-3.5 text-teal-700" />
          One-Click Peer-Reviewed Demo Cases
        </div>
        <div className="flex flex-wrap gap-2">
          {DEMO_CASES.map((c) => (
            <button
              key={c.case_id}
              type="button"
              onClick={() => loadDemo(c.case_id)}
              className={`inline-flex items-center gap-2 px-3 py-1.5 rounded-lg text-xs font-medium border transition-colors ${
                activeDemoId === c.case_id
                  ? "bg-teal-700 text-white border-teal-700"
                  : "bg-slate-50 text-slate-700 border-slate-200 hover:border-teal-300 hover:bg-teal-50"
              }`}
            >
              <span>{c.short_label}</span>
              {activeDemoId !== c.case_id && (
                <span className="hidden sm:inline">
                  <TriageBadge level={c.triage_hint} className="text-[10px] py-0 px-1.5" />
                </span>
              )}
            </button>
          ))}
        </div>
        {activeDemoId && (
          <p className="text-xs text-slate-500 mt-2.5">
            Source:{" "}
            <span className="font-medium text-slate-700">
              {DEMO_CASES.find((d) => d.case_id === activeDemoId)?.source}
            </span>
          </p>
        )}
      </div>

      {/* Intake Form */}
      <form onSubmit={handleSubmit} className="bg-white rounded-xl border border-slate-200 shadow-sm p-6 space-y-6">
        {/* Section 1: Demographics & Vitals */}
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-6 gap-4">
          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1">
              Age (years) *
            </label>
            <input
              type="number"
              min={0}
              max={120}
              required
              value={form.patient_info.age}
              onChange={(e) =>
                setForm((p) => ({
                  ...p,
                  patient_info: { ...p.patient_info, age: Number(e.target.value) },
                }))
              }
              className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-teal-500"
            />
          </div>
          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1">
              Sex *
            </label>
            <select
              value={form.patient_info.gender}
              onChange={(e) =>
                setForm((p) => ({
                  ...p,
                  patient_info: {
                    ...p.patient_info,
                    gender: e.target.value as Gender,
                  },
                }))
              }
              className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm bg-white focus:outline-none focus:ring-2 focus:ring-teal-500"
            >
              <option value="female">Female</option>
              <option value="male">Male</option>
              <option value="other">Other</option>
            </select>
          </div>
          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1">
              Systolic BP (mmHg)
            </label>
            <input
              type="number"
              min={40}
              max={300}
              placeholder="120"
              value={form.vital_signs.bp_systolic ?? ""}
              onChange={(e) =>
                setForm((p) => ({
                  ...p,
                  vital_signs: {
                    ...p.vital_signs,
                    bp_systolic: e.target.value ? Number(e.target.value) : null,
                  },
                }))
              }
              className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-teal-500"
            />
          </div>
          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1">
              Diastolic BP (mmHg)
            </label>
            <input
              type="number"
              min={20}
              max={200}
              placeholder="80"
              value={form.vital_signs.bp_diastolic ?? ""}
              onChange={(e) =>
                setForm((p) => ({
                  ...p,
                  vital_signs: {
                    ...p.vital_signs,
                    bp_diastolic: e.target.value ? Number(e.target.value) : null,
                  },
                }))
              }
              className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-teal-500"
            />
          </div>
          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1">
              Heart Rate (bpm)
            </label>
            <input
              type="number"
              min={20}
              max={260}
              placeholder="72"
              value={form.vital_signs.heart_rate ?? ""}
              onChange={(e) =>
                setForm((p) => ({
                  ...p,
                  vital_signs: {
                    ...p.vital_signs,
                    heart_rate: e.target.value ? Number(e.target.value) : null,
                  },
                }))
              }
              className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-teal-500"
            />
          </div>
          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1">
              SpO2 (%)
            </label>
            <input
              type="number"
              min={40}
              max={100}
              placeholder="98"
              value={form.vital_signs.spo2 ?? ""}
              onChange={(e) =>
                setForm((p) => ({
                  ...p,
                  vital_signs: {
                    ...p.vital_signs,
                    spo2: e.target.value ? Number(e.target.value) : null,
                  },
                }))
              }
              className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-teal-500"
            />
          </div>
        </div>

        {/* Section 2: Chief Complaint & HPI */}
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1">
              Chief Complaint *
            </label>
            <input
              type="text"
              required
              minLength={3}
              placeholder="e.g., Sudden onset left-sided weakness and slurred speech"
              value={form.chief_complaint}
              onChange={(e) =>
                setForm((p) => ({ ...p, chief_complaint: e.target.value }))
              }
              className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-teal-500"
            />
            <HelpHint text="One-sentence summary of the main reason the patient is seeking care." />
          </div>
          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1">
              Past Medical History (comma-separated)
            </label>
            <input
              type="text"
              placeholder="e.g., Atrial fibrillation, Hypertension, Previous stroke"
              value={historyInput}
              onChange={(e) => setHistoryInput(e.target.value)}
              className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-teal-500"
            />
            <HelpHint text="Prior conditions improve differential accuracy (e.g., AFib raises stroke risk)." />
          </div>
        </div>

        <div>
          <label className="block text-xs font-semibold text-slate-700 mb-1">
            History of Present Illness (HPI) *
          </label>
          <textarea
            required
            rows={3}
            minLength={5}
            placeholder="Describe onset, progression, triggers, exam findings, and relevant context..."
            value={form.history_present_illness}
            onChange={(e) =>
              setForm((p) => ({ ...p, history_present_illness: e.target.value }))
            }
            className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-teal-500"
          />
          <HelpHint text="Automatically scanned by our 16-layer prompt-injection & XSS sanitizer before processing." />
        </div>

        {/* Section 3: Symptom Builder */}
        <div className="space-y-3">
          <div className="flex items-center justify-between">
            <label className="text-xs font-semibold uppercase tracking-wide text-slate-600">
              Symptoms ({form.symptoms.length})
            </label>
            <button
              type="button"
              onClick={addSymptom}
              className="inline-flex items-center gap-1 px-2.5 py-1 rounded-md text-xs font-semibold text-teal-700 bg-teal-50 border border-teal-200 hover:bg-teal-100"
            >
              <Plus className="h-3.5 w-3.5" /> Add Symptom
            </button>
          </div>
          <div className="space-y-2.5">
            {form.symptoms.map((sym, idx) => (
              <div
                key={idx}
                className="grid grid-cols-1 sm:grid-cols-12 gap-2.5 p-3 rounded-lg bg-slate-50 border border-slate-200/80 items-start"
              >
                <div className="sm:col-span-4">
                  <input
                    type="text"
                    required
                    placeholder="Symptom name (e.g., resting tremor)"
                    value={sym.name}
                    onChange={(e) => updateSymptom(idx, { name: e.target.value })}
                    className="w-full rounded-md border border-slate-300 bg-white px-2.5 py-1.5 text-sm focus:outline-none focus:ring-2 focus:ring-teal-500"
                  />
                </div>
                <div className="sm:col-span-2">
                  <select
                    value={sym.severity}
                    onChange={(e) =>
                      updateSymptom(idx, { severity: e.target.value as Severity })
                    }
                    className="w-full rounded-md border border-slate-300 bg-white px-2 py-1.5 text-sm focus:outline-none focus:ring-2 focus:ring-teal-500"
                  >
                    <option value="mild">Mild</option>
                    <option value="moderate">Moderate</option>
                    <option value="severe">Severe</option>
                  </select>
                </div>
                <div className="sm:col-span-2">
                  <input
                    type="number"
                    min={0}
                    max={36500}
                    title="Duration in days"
                    placeholder="Days"
                    value={sym.duration_days}
                    onChange={(e) =>
                      updateSymptom(idx, { duration_days: Number(e.target.value) })
                    }
                    className="w-full rounded-md border border-slate-300 bg-white px-2.5 py-1.5 text-sm focus:outline-none focus:ring-2 focus:ring-teal-500"
                  />
                </div>
                <div className="sm:col-span-3">
                  <input
                    type="text"
                    placeholder="Notes (optional)"
                    value={sym.description ?? ""}
                    onChange={(e) =>
                      updateSymptom(idx, { description: e.target.value })
                    }
                    className="w-full rounded-md border border-slate-300 bg-white px-2.5 py-1.5 text-sm focus:outline-none focus:ring-2 focus:ring-teal-500"
                  />
                </div>
                <div className="sm:col-span-1 flex justify-end">
                  <button
                    type="button"
                    aria-label="Remove symptom"
                    disabled={form.symptoms.length <= 1}
                    onClick={() => removeSymptom(idx)}
                    className="p-1.5 rounded-md text-slate-400 hover:text-rose-600 hover:bg-rose-50 disabled:opacity-30"
                  >
                    <Trash2 className="h-4 w-4" />
                  </button>
                </div>
              </div>
            ))}
          </div>
        </div>

        {/* Section 4: Medications with quick-add suggestions */}
        <div className="space-y-2.5">
          <label className="block text-xs font-semibold uppercase tracking-wide text-slate-600">
            Current Medications (checked automatically for interactions)
          </label>
          <div className="flex gap-2">
            <input
              list="formulary-meds"
              type="text"
              placeholder="Type medication (e.g., Warfarin, Aspirin, Sumatriptan) and press Add"
              value={medInput}
              onChange={(e) => setMedInput(e.target.value)}
              onKeyDown={(e) => {
                if (e.key === "Enter") {
                  e.preventDefault();
                  addMedication(medInput);
                }
              }}
              className="flex-1 rounded-lg border border-slate-300 px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-teal-500"
            />
            <datalist id="formulary-meds">
              {FORMULARY_SUGGESTIONS.map((m) => (
                <option key={m} value={m} />
              ))}
            </datalist>
            <button
              type="button"
              onClick={() => addMedication(medInput)}
              className="px-4 py-2 rounded-lg text-sm font-medium bg-slate-900 text-white hover:bg-slate-800"
            >
              Add
            </button>
          </div>
          {form.patient_info.current_medications.length > 0 && (
            <div className="flex flex-wrap gap-2 pt-1">
              {form.patient_info.current_medications.map((med) => (
                <span
                  key={med}
                  className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-teal-50 border border-teal-200 text-teal-900 text-xs font-medium"
                >
                  {med}
                  <button
                    type="button"
                    aria-label={`Remove ${med}`}
                    onClick={() => removeMedication(med)}
                    className="text-teal-600 hover:text-rose-600"
                  >
                    ×
                  </button>
                </span>
              ))}
            </div>
          )}
        </div>

        {error && (
          <div className="rounded-lg bg-rose-50 border border-rose-200 px-4 py-3 text-sm text-rose-800">
            {error}
          </div>
        )}

        {/* Submit Actions */}
        <div className="flex flex-wrap items-center gap-3 pt-2 border-t border-slate-100">
          <button
            type="submit"
            disabled={loading}
            className="inline-flex items-center gap-2 px-6 py-2.5 rounded-lg bg-teal-700 text-white text-sm font-semibold hover:bg-teal-800 disabled:opacity-60 transition-colors shadow-sm"
          >
            {loading ? (
              <>
                <Loader2 className="h-4 w-4 animate-spin" />
                Analyzing Case...
              </>
            ) : (
              <>
                <Activity className="h-4 w-4" />
                Run Neurological Analysis
              </>
            )}
          </button>

          {result && (
            <button
              type="button"
              disabled={loading}
              onClick={() => void runAnalysis(false)}
              className="inline-flex items-center gap-1.5 px-4 py-2.5 rounded-lg text-xs font-semibold border border-sky-200 bg-sky-50 text-sky-800 hover:bg-sky-100 transition-colors"
            >
              <Zap className="h-3.5 w-3.5" />
              Re-run (Test Cache HIT)
            </button>
          )}
        </div>
      </form>

      {result && (
        <DiagnosisResultsPanel
          result={result}
          onSaveCase={saveCurrentCase}
          isSaved={savedCaseIds.has(result.case_id)}
        />
      )}
    </div>
  );
}

export default function AssessPage() {
  return (
    <Suspense
      fallback={
        <div className="bg-white rounded-xl border border-slate-200 p-8 text-sm text-slate-500">
          Loading clinical assessment workspace...
        </div>
      }
    >
      <AssessWorkspace />
    </Suspense>
  );
}
