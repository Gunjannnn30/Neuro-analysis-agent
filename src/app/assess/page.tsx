"use client";

import React, { Suspense, useEffect, useState } from "react";
import { useSearchParams } from "next/navigation";
import {
  Activity,
  ChevronDown,
  FlaskConical,
  Loader2,
  Plus,
  RotateCcw,
  Trash2,
  X,
} from "lucide-react";
import { DEMO_CASES } from "@/lib/demo-cases";
import { FORMULARY_SUGGESTIONS } from "@/lib/medical-knowledge";
import type {
  DiagnosisRequest,
  DiagnosisResponse,
  Gender,
  Severity,
  StoredCase,
} from "@/lib/types";
import { HelpHint, TriageBadge } from "@/components/Badge";
import { DiagnosisResultsPanel } from "@/components/DiagnosisResultsPanel";

const STORAGE_KEY = "neuro_analysis_cases_v1";

interface SymptomDraft {
  name: string;
  severity: Severity;
  duration_days: number | "";
  description: string;
}

interface FormDraft {
  age: number | "";
  gender: Gender;
  bp_systolic: number | "";
  bp_diastolic: number | "";
  heart_rate: number | "";
  spo2: number | "";
  chief_complaint: string;
  history_present_illness: string;
  medical_history_text: string;
  current_medications: string[];
  symptoms: SymptomDraft[];
}

const EMPTY_DRAFT: FormDraft = {
  age: "",
  gender: "female",
  bp_systolic: "",
  bp_diastolic: "",
  heart_rate: "",
  spo2: "",
  chief_complaint: "",
  history_present_illness: "",
  medical_history_text: "",
  current_medications: [],
  symptoms: [{ name: "", severity: "moderate", duration_days: "", description: "" }],
};

function draftFromDemo(payload: DiagnosisRequest): FormDraft {
  return {
    age: payload.patient_info.age,
    gender: payload.patient_info.gender,
    bp_systolic: payload.vital_signs.bp_systolic ?? "",
    bp_diastolic: payload.vital_signs.bp_diastolic ?? "",
    heart_rate: payload.vital_signs.heart_rate ?? "",
    spo2: payload.vital_signs.spo2 ?? "",
    chief_complaint: payload.chief_complaint,
    history_present_illness: payload.history_present_illness,
    medical_history_text: payload.patient_info.medical_history.join(", "),
    current_medications: [...payload.patient_info.current_medications],
    symptoms: payload.symptoms.map((s) => ({
      name: s.name,
      severity: s.severity,
      duration_days: s.duration_days,
      description: s.description ?? "",
    })),
  };
}

function AssessWorkspace() {
  const searchParams = useSearchParams();
  const [draft, setDraft] = useState<FormDraft>(EMPTY_DRAFT);
  const [activeDemoId, setActiveDemoId] = useState<string | null>(null);
  const [medInput, setMedInput] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [result, setResult] = useState<DiagnosisResponse | null>(null);
  const [savedCaseIds, setSavedCaseIds] = useState<Set<string>>(new Set());

  const loadDemo = (demoId: string) => {
    const found = DEMO_CASES.find((d) => d.case_id === demoId);
    if (!found) return;
    setDraft(draftFromDemo(found.payload));
    setActiveDemoId(found.case_id);
    setResult(null);
    setError(null);
  };

  useEffect(() => {
    const demoParam = searchParams.get("demo");
    if (demoParam) loadDemo(demoParam);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [searchParams]);

  const updateSymptom = (idx: number, patch: Partial<SymptomDraft>) => {
    setDraft((prev) => ({
      ...prev,
      symptoms: prev.symptoms.map((s, i) => (i === idx ? { ...s, ...patch } : s)),
    }));
  };

  const addSymptom = () => {
    setDraft((prev) => ({
      ...prev,
      symptoms: [
        ...prev.symptoms,
        { name: "", severity: "moderate", duration_days: "", description: "" },
      ],
    }));
  };

  const removeSymptom = (idx: number) => {
    setDraft((prev) => ({
      ...prev,
      symptoms: prev.symptoms.filter((_, i) => i !== idx),
    }));
  };

  const addMedication = (med: string) => {
    const trimmed = med.trim();
    if (!trimmed) return;
    setDraft((prev) => {
      if (prev.current_medications.some((m) => m.toLowerCase() === trimmed.toLowerCase())) {
        return prev;
      }
      return {
        ...prev,
        current_medications: [...prev.current_medications, trimmed],
      };
    });
    setMedInput("");
  };

  const removeMedication = (med: string) => {
    setDraft((prev) => ({
      ...prev,
      current_medications: prev.current_medications.filter((m) => m !== med),
    }));
  };

  const buildPayload = (): DiagnosisRequest => ({
    patient_info: {
      age: typeof draft.age === "number" ? draft.age : Number(draft.age),
      gender: draft.gender,
      medical_history: draft.medical_history_text
        .split(",")
        .map((s) => s.trim())
        .filter(Boolean),
      current_medications: draft.current_medications,
      allergies: [],
    },
    symptoms: draft.symptoms
      .filter((s) => s.name.trim().length > 0)
      .map((s) => ({
        name: s.name.trim(),
        severity: s.severity,
        duration_days: s.duration_days === "" ? 1 : Number(s.duration_days),
        description: s.description.trim(),
      })),
    vital_signs: {
      bp_systolic: draft.bp_systolic === "" ? null : Number(draft.bp_systolic),
      bp_diastolic: draft.bp_diastolic === "" ? null : Number(draft.bp_diastolic),
      heart_rate: draft.heart_rate === "" ? null : Number(draft.heart_rate),
      spo2: draft.spo2 === "" ? null : Number(draft.spo2),
    },
    imaging_studies: [],
    chief_complaint: draft.chief_complaint.trim(),
    history_present_illness: draft.history_present_illness.trim(),
  });

  const runAnalysis = async () => {
    setError(null);
    if (draft.age === "") {
      setError("Please enter the patient's age (0 to 120).");
      return;
    }
    const payload = buildPayload();
    if (payload.symptoms.length === 0) {
      setError("Please enter at least one symptom before running the assessment.");
      return;
    }

    setLoading(true);
    try {
      const res = await fetch("/api/v1/diagnosis", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });
      const data = await res.json();
      if (!res.ok) {
        setError(data.error || "Please check that required fields are filled out properly.");
        return;
      }
      setResult(data as DiagnosisResponse);
    } catch {
      setError("Could not reach the server. Please check your connection and try again.");
    } finally {
      setLoading(false);
    }
  };

  const saveCurrentCase = () => {
    if (!result || savedCaseIds.has(result.case_id)) return;
    const payload = buildPayload();
    const stored: StoredCase = {
      case_id: result.case_id,
      created_at: result.timestamp,
      label:
        DEMO_CASES.find((d) => d.case_id === activeDemoId)?.short_label ||
        result.diagnosis[0]?.condition.split("(")[0].trim() ||
        "Assessment",
      patient_age: payload.patient_info.age,
      patient_gender: payload.patient_info.gender,
      chief_complaint: payload.chief_complaint,
      top_condition: result.diagnosis[0]?.condition ?? "Evaluation required",
      icd10: result.diagnosis[0]?.icd10 ?? "R29.898",
      confidence: result.confidence,
      triage_level: result.triage_level,
      interaction_count: result.drug_interactions.length,
      cache_hit: result.cache_meta.hit,
      latency_ms: result.cache_meta.latency_ms,
      request: payload,
      response: result,
    };

    try {
      const existing = JSON.parse(localStorage.getItem(STORAGE_KEY) || "[]") as StoredCase[];
      localStorage.setItem(STORAGE_KEY, JSON.stringify([stored, ...existing].slice(0, 50)));
      setSavedCaseIds((prev) => new Set(prev).add(result.case_id));
    } catch {
      setError("Could not save to browser storage.");
    }
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    void runAnalysis();
  };

  const inputCls =
    "w-full min-h-[42px] rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900 placeholder:text-slate-400";

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1 className="text-2xl sm:text-3xl font-bold tracking-tight text-slate-900">
            Symptom &amp; safety assessment
          </h1>
          <p className="text-sm text-slate-600 mt-1 max-w-2xl">
            Fill in what you know below to get possible causes (differential diagnosis), urgency level (triage), and medication conflict warnings.
          </p>
        </div>
        <button
          type="button"
          onClick={() => {
            setDraft(EMPTY_DRAFT);
            setActiveDemoId(null);
            setMedInput("");
            setResult(null);
            setError(null);
          }}
          className="inline-flex items-center gap-1.5 min-h-[40px] px-3.5 rounded-lg text-xs font-semibold border border-slate-300 bg-white text-slate-700 hover:bg-slate-50"
        >
          <RotateCcw className="h-3.5 w-3.5" aria-hidden="true" /> Clear form
        </button>
      </div>

      {/* Collapsible Sample Case Picker — calm & accessible on mobile too */}
      <details
        open={Boolean(activeDemoId)}
        className="group bg-white rounded-xl border border-slate-200"
      >
        <summary className="disclosure-summary cursor-pointer px-5 py-3.5 flex items-center justify-between gap-3 hover:bg-slate-50 rounded-xl">
          <span className="flex items-center gap-2 text-sm font-medium text-slate-800">
            <FlaskConical className="h-4 w-4 text-teal-700 shrink-0" aria-hidden="true" />
            {activeDemoId
              ? `Sample loaded: ${DEMO_CASES.find((d) => d.case_id === activeDemoId)?.short_label}`
              : "Want to explore first? Load a sample case"}
          </span>
          <ChevronDown
            className="h-4 w-4 text-slate-500 transition-transform group-open:rotate-180 shrink-0"
            aria-hidden="true"
          />
        </summary>
        <div className="px-5 pb-4 pt-3 border-t border-slate-100 space-y-3">
          <div className="flex flex-wrap gap-2">
            {DEMO_CASES.map((c) => {
              const active = activeDemoId === c.case_id;
              return (
                <button
                  key={c.case_id}
                  type="button"
                  aria-pressed={active}
                  onClick={() => loadDemo(c.case_id)}
                  className={`inline-flex items-center gap-2 min-h-[40px] px-3 py-1.5 rounded-lg text-xs font-medium border transition-colors ${
                    active
                      ? "bg-teal-700 text-white border-teal-700"
                      : "bg-slate-50 text-slate-800 border-slate-200 hover:border-teal-400 hover:bg-teal-50"
                  }`}
                >
                  <span>{c.short_label}</span>
                  {!active && (
                    <TriageBadge
                      level={c.triage_hint}
                      className="text-[10px] py-0 px-1.5"
                    />
                  )}
                </button>
              );
            })}
          </div>
          {activeDemoId && (
            <p className="text-xs text-slate-600">
              Adapted from:{" "}
              <span className="font-medium text-slate-800">
                {DEMO_CASES.find((d) => d.case_id === activeDemoId)?.source}
              </span>
            </p>
          )}
        </div>
      </details>

      {/* Main Intake Form */}
      <form
        onSubmit={handleSubmit}
        className="bg-white rounded-xl border border-slate-200 p-5 sm:p-6 space-y-8"
      >
        {/* Step 1: About the patient */}
        <section className="space-y-4">
          <h2 className="text-base font-semibold text-slate-900">
            1. About the patient
          </h2>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label htmlFor="patient-age" className="block text-sm font-medium text-slate-800 mb-1.5">
                Age (years) <span className="text-rose-700">*</span>
              </label>
              <input
                id="patient-age"
                type="number"
                min={0}
                max={120}
                required
                placeholder="e.g., 45"
                value={draft.age}
                onChange={(e) =>
                  setDraft((p) => ({
                    ...p,
                    age: e.target.value === "" ? "" : Number(e.target.value),
                  }))
                }
                className={inputCls}
              />
            </div>
            <div>
              <label htmlFor="patient-sex" className="block text-sm font-medium text-slate-800 mb-1.5">
                Sex <span className="text-rose-700">*</span>
              </label>
              <select
                id="patient-sex"
                value={draft.gender}
                onChange={(e) =>
                  setDraft((p) => ({ ...p, gender: e.target.value as Gender }))
                }
                className={inputCls}
              >
                <option value="female">Female</option>
                <option value="male">Male</option>
                <option value="other">Other</option>
              </select>
            </div>
          </div>

          <details className="rounded-lg bg-slate-50 border border-slate-200">
            <summary className="disclosure-summary cursor-pointer px-4 py-3 text-xs font-semibold text-slate-700 flex items-center justify-between">
              <span>Optional: Add vital signs (blood pressure, heart rate, oxygen)</span>
              <ChevronDown className="h-4 w-4 text-slate-500" aria-hidden="true" />
            </summary>
            <div className="px-4 pb-4 pt-2 border-t border-slate-200 grid grid-cols-2 sm:grid-cols-4 gap-3">
              <div>
                <label htmlFor="bp-sys" className="block text-xs font-medium text-slate-700 mb-1">
                  Top BP (systolic)
                </label>
                <input
                  id="bp-sys"
                  type="number"
                  min={40}
                  max={300}
                  placeholder="e.g., 120"
                  value={draft.bp_systolic}
                  onChange={(e) =>
                    setDraft((p) => ({
                      ...p,
                      bp_systolic: e.target.value === "" ? "" : Number(e.target.value),
                    }))
                  }
                  className={inputCls}
                />
              </div>
              <div>
                <label htmlFor="bp-dia" className="block text-xs font-medium text-slate-700 mb-1">
                  Bottom BP (diastolic)
                </label>
                <input
                  id="bp-dia"
                  type="number"
                  min={20}
                  max={200}
                  placeholder="e.g., 80"
                  value={draft.bp_diastolic}
                  onChange={(e) =>
                    setDraft((p) => ({
                      ...p,
                      bp_diastolic: e.target.value === "" ? "" : Number(e.target.value),
                    }))
                  }
                  className={inputCls}
                />
              </div>
              <div>
                <label htmlFor="hr" className="block text-xs font-medium text-slate-700 mb-1">
                  Heart rate (bpm)
                </label>
                <input
                  id="hr"
                  type="number"
                  min={20}
                  max={260}
                  placeholder="e.g., 72"
                  value={draft.heart_rate}
                  onChange={(e) =>
                    setDraft((p) => ({
                      ...p,
                      heart_rate: e.target.value === "" ? "" : Number(e.target.value),
                    }))
                  }
                  className={inputCls}
                />
              </div>
              <div>
                <label htmlFor="spo2" className="block text-xs font-medium text-slate-700 mb-1">
                  Oxygen (SpO2 %)
                </label>
                <input
                  id="spo2"
                  type="number"
                  min={40}
                  max={100}
                  placeholder="e.g., 98"
                  value={draft.spo2}
                  onChange={(e) =>
                    setDraft((p) => ({
                      ...p,
                      spo2: e.target.value === "" ? "" : Number(e.target.value),
                    }))
                  }
                  className={inputCls}
                />
              </div>
            </div>
          </details>
        </section>

        {/* Step 2: Main concern & story */}
        <section className="space-y-4 border-t border-slate-100 pt-6">
          <h2 className="text-base font-semibold text-slate-900">
            2. What is happening?
          </h2>

          <div>
            <label htmlFor="chief-complaint" className="block text-sm font-medium text-slate-800 mb-1.5">
              Main concern <span className="text-rose-700">*</span>
            </label>
            <input
              id="chief-complaint"
              type="text"
              required
              minLength={3}
              aria-describedby="cc-hint"
              placeholder="e.g., Sudden weakness on left side and slurred speech"
              value={draft.chief_complaint}
              onChange={(e) =>
                setDraft((p) => ({ ...p, chief_complaint: e.target.value }))
              }
              className={inputCls}
            />
            <HelpHint
              id="cc-hint"
              text="A short one-sentence summary (clinicians call this the chief complaint)."
            />
          </div>

          <div>
            <label htmlFor="hpi" className="block text-sm font-medium text-slate-800 mb-1.5">
              Symptom story <span className="text-rose-700">*</span>
            </label>
            <textarea
              id="hpi"
              required
              rows={3}
              minLength={5}
              aria-describedby="hpi-hint"
              placeholder="When did symptoms start? Are they getting better, worse, or coming in waves?"
              value={draft.history_present_illness}
              onChange={(e) =>
                setDraft((p) => ({ ...p, history_present_illness: e.target.value }))
              }
              className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2.5 text-sm text-slate-900 placeholder:text-slate-400"
            />
            <HelpHint
              id="hpi-hint"
              text="Include timing, triggers, and any exam notes. Text is automatically screened for safety."
            />
          </div>

          <div>
            <label htmlFor="pmh" className="block text-sm font-medium text-slate-800 mb-1.5">
              Past health conditions{" "}
              <span className="text-xs font-normal text-slate-600">(optional, separated by commas)</span>
            </label>
            <input
              id="pmh"
              type="text"
              placeholder="e.g., High blood pressure, atrial fibrillation, migraine"
              value={draft.medical_history_text}
              onChange={(e) =>
                setDraft((p) => ({ ...p, medical_history_text: e.target.value }))
              }
              className={inputCls}
            />
          </div>
        </section>

        {/* Step 3: Symptom list */}
        <section className="space-y-4 border-t border-slate-100 pt-6">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div>
              <h2 className="text-base font-semibold text-slate-900">
                3. Specific symptoms ({draft.symptoms.length})
              </h2>
              <p className="text-xs text-slate-600 mt-0.5">
                List each symptom separately with how strong it feels and how many days it has lasted.
              </p>
            </div>
            <button
              type="button"
              onClick={addSymptom}
              className="inline-flex items-center gap-1.5 min-h-[40px] px-3.5 rounded-lg text-xs font-semibold text-teal-900 bg-teal-50 border border-teal-200 hover:bg-teal-100"
            >
              <Plus className="h-4 w-4" aria-hidden="true" /> Add symptom
            </button>
          </div>

          <div className="space-y-3">
            {draft.symptoms.map((sym, idx) => (
              <div
                key={idx}
                className="grid grid-cols-1 sm:grid-cols-12 gap-3 p-4 rounded-lg bg-slate-50 border border-slate-200 items-end"
              >
                <div className="sm:col-span-4">
                  <label
                    htmlFor={`sym-name-${idx}`}
                    className="block text-xs font-medium text-slate-700 mb-1"
                  >
                    Symptom
                  </label>
                  <input
                    id={`sym-name-${idx}`}
                    type="text"
                    required
                    placeholder="e.g., resting tremor"
                    value={sym.name}
                    onChange={(e) => updateSymptom(idx, { name: e.target.value })}
                    className={inputCls}
                  />
                </div>
                <div className="sm:col-span-2">
                  <label
                    htmlFor={`sym-sev-${idx}`}
                    className="block text-xs font-medium text-slate-700 mb-1"
                  >
                    Strength
                  </label>
                  <select
                    id={`sym-sev-${idx}`}
                    value={sym.severity}
                    onChange={(e) =>
                      updateSymptom(idx, { severity: e.target.value as Severity })
                    }
                    className={inputCls}
                  >
                    <option value="mild">Mild</option>
                    <option value="moderate">Moderate</option>
                    <option value="severe">Severe</option>
                  </select>
                </div>
                <div className="sm:col-span-2">
                  <label
                    htmlFor={`sym-days-${idx}`}
                    className="block text-xs font-medium text-slate-700 mb-1"
                  >
                    Days
                  </label>
                  <input
                    id={`sym-days-${idx}`}
                    type="number"
                    min={0}
                    max={36500}
                    placeholder="e.g., 3"
                    value={sym.duration_days}
                    onChange={(e) =>
                      updateSymptom(idx, {
                        duration_days:
                          e.target.value === "" ? "" : Number(e.target.value),
                      })
                    }
                    className={inputCls}
                  />
                </div>
                <div className="sm:col-span-3">
                  <label
                    htmlFor={`sym-note-${idx}`}
                    className="block text-xs font-medium text-slate-700 mb-1"
                  >
                    Extra note (optional)
                  </label>
                  <input
                    id={`sym-note-${idx}`}
                    type="text"
                    placeholder="Short detail"
                    value={sym.description}
                    onChange={(e) =>
                      updateSymptom(idx, { description: e.target.value })
                    }
                    className={inputCls}
                  />
                </div>
                <div className="sm:col-span-1 flex justify-end">
                  <button
                    type="button"
                    aria-label={`Remove symptom ${idx + 1}`}
                    disabled={draft.symptoms.length <= 1}
                    onClick={() => removeSymptom(idx)}
                    className="inline-flex items-center justify-center w-10 h-10 rounded-lg text-slate-500 hover:text-rose-700 hover:bg-rose-50 disabled:opacity-35 disabled:hover:bg-transparent"
                  >
                    <Trash2 className="h-4 w-4" aria-hidden="true" />
                  </button>
                </div>
              </div>
            ))}
          </div>
        </section>

        {/* Step 4: Medications */}
        <section className="space-y-3 border-t border-slate-100 pt-6">
          <div>
            <h2 className="text-base font-semibold text-slate-900">
              4. Current medicines{" "}
              <span className="text-xs font-normal text-slate-600">(optional)</span>
            </h2>
            <p className="text-xs text-slate-600 mt-0.5">
              We automatically check these against 14 high-priority neurological drug conflicts.
            </p>
          </div>
          <div className="flex flex-col sm:flex-row sm:items-end gap-2">
            <div className="flex-1">
              <label
                htmlFor="assess-med-input"
                className="block text-xs font-medium text-slate-700 mb-1"
              >
                Medicine name
              </label>
              <input
                id="assess-med-input"
                list="formulary-meds"
                type="text"
                placeholder="e.g., Warfarin, Aspirin, Sumatriptan"
                value={medInput}
                onChange={(e) => setMedInput(e.target.value)}
                onKeyDown={(e) => {
                  if (e.key === "Enter") {
                    e.preventDefault();
                    addMedication(medInput);
                  }
                }}
                className={inputCls}
              />
            </div>
            <datalist id="formulary-meds">
              {FORMULARY_SUGGESTIONS.map((m) => (
                <option key={m} value={m} />
              ))}
            </datalist>
            <button
              type="button"
              onClick={() => addMedication(medInput)}
              className="min-h-[42px] px-5 rounded-lg text-sm font-semibold bg-slate-900 text-white hover:bg-slate-800 shrink-0"
            >
              Add medicine
            </button>
          </div>
          {draft.current_medications.length > 0 && (
            <div className="flex flex-wrap gap-2 pt-1">
              {draft.current_medications.map((med) => (
                <span
                  key={med}
                  className="inline-flex items-center gap-1 pl-3 pr-1.5 py-1 rounded-full bg-teal-50 border border-teal-200 text-teal-900 text-xs font-medium"
                >
                  {med}
                  <button
                    type="button"
                    aria-label={`Remove ${med}`}
                    onClick={() => removeMedication(med)}
                    className="inline-flex items-center justify-center w-6 h-6 rounded-full hover:bg-teal-100 hover:text-rose-700"
                  >
                    <X className="h-3.5 w-3.5" aria-hidden="true" />
                  </button>
                </span>
              ))}
            </div>
          )}
        </section>

        {error && (
          <div
            role="alert"
            className="rounded-lg bg-rose-50 border border-rose-200 px-4 py-3 text-sm text-rose-900"
          >
            {error}
          </div>
        )}

        <div className="pt-4 border-t border-slate-100 flex flex-col sm:flex-row sm:items-center gap-3">
          <button
            type="submit"
            disabled={loading}
            className="inline-flex items-center justify-center gap-2 min-h-[48px] px-6 rounded-lg bg-teal-700 text-white text-sm font-semibold hover:bg-teal-800 disabled:opacity-60 transition-colors shadow-sm"
          >
            {loading ? (
              <>
                <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />
                Reviewing symptoms...
              </>
            ) : (
              <>
                <Activity className="h-4 w-4" aria-hidden="true" />
                Get assessment
              </>
            )}
          </button>
          <span className="text-xs text-slate-600">
            Educational results only — capped at 85% confidence.
          </span>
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
        <div className="bg-white rounded-xl border border-slate-200 p-8 text-sm text-slate-600">
          Loading assessment form...
        </div>
      }
    >
      <AssessWorkspace />
    </Suspense>
  );
}
