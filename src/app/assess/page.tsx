"use client";

import React, { Suspense, useEffect, useRef, useState } from "react";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import {
  Activity,
  AlertTriangle,
  ChevronDown,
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
import { TriageBadge } from "@/components/Badge";
import { DiagnosisResultsPanel } from "@/components/DiagnosisResultsPanel";
import { useAiSettings } from "@/components/AiSettingsContext";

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

const SEVERITY_OPTIONS: { value: Severity; label: string }[] = [
  { value: "mild", label: "Mild" },
  { value: "moderate", label: "Moderate" },
  { value: "severe", label: "Severe" },
];

const SAMPLE_LABELS: Record<string, string> = {
  "demo-003-acute-stroke": "Sudden weakness and slurred speech",
  "demo-001-chronic-migraine": "Frequent one-sided headaches",
  "demo-006-parkinsons": "Hand tremor at rest, on two medicines",
  "demo-002-hemiplegic-migraine": "Migraine with temporary weakness",
  "demo-004-multiple-sclerosis": "Heat sensitivity, fatigue, numbness",
  "demo-005-epilepsy": "Repeated sudden seizures",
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
  const {
    apiKey: sessionGeminiKey,
    enabled: aiEnabled,
    selectedModel: sessionGeminiModel,
  } = useAiSettings();
  const [draft, setDraft] = useState<FormDraft>(EMPTY_DRAFT);
  const [activeDemoId, setActiveDemoId] = useState<string | null>(null);
  const [medInput, setMedInput] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [result, setResult] = useState<DiagnosisResponse | null>(null);
  const [savedCaseIds, setSavedCaseIds] = useState<Set<string>>(new Set());
  const reportRef = useRef<HTMLDivElement | null>(null);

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
      return { ...prev, current_medications: [...prev.current_medications, trimmed] };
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
      setError("Add an age between 0 and 120 before running the assessment.");
      return;
    }
    const payload = buildPayload();
    if (payload.symptoms.length === 0) {
      setError("Add at least one symptom. The engine has nothing to reason about otherwise.");
      return;
    }

    setLoading(true);
    try {
      const headers: Record<string, string> = { "Content-Type": "application/json" };
      if (aiEnabled && sessionGeminiKey.trim()) {
        headers["x-gemini-api-key"] = sessionGeminiKey.trim();
        headers["x-ai-enabled"] = "true";
        if (sessionGeminiModel) headers["x-gemini-model"] = sessionGeminiModel;
      }
      const res = await fetch("/api/v1/diagnosis", {
        method: "POST",
        headers,
        body: JSON.stringify(payload),
      });
      const data = await res.json();
      if (!res.ok) {
        setError(data.error || "Something in the form was rejected. Check the required fields.");
        return;
      }
      setResult(data as DiagnosisResponse);
      requestAnimationFrame(() => {
        reportRef.current?.scrollIntoView({ behavior: "smooth", block: "start" });
      });
    } catch {
      setError("Could not reach the server. Check your connection and try again.");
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
      setError("Could not save to this browser. Storage may be blocked or full.");
    }
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    void runAnalysis();
  };

  const resetAll = () => {
    setDraft(EMPTY_DRAFT);
    setActiveDemoId(null);
    setMedInput("");
    setResult(null);
    setError(null);
  };

  const hasOptionalFilled =
    draft.current_medications.length > 0 ||
    draft.medical_history_text.trim().length > 0 ||
    draft.bp_systolic !== "" ||
    draft.bp_diastolic !== "" ||
    draft.heart_rate !== "" ||
    draft.spo2 !== "";

  const touched = Boolean(activeDemoId || draft.chief_complaint || result);

  return (
    <div className="container page">
      <div className="flex flex-wrap items-end justify-between gap-4 mb-8">
        <div>
          <p className="eyebrow mb-3">Assessment</p>
          <h1 className="h1">Describe what is happening</h1>
          <p className="lede mt-2 max-w-[52ch]">
            Three fields are enough to start. Everything else is optional and only sharpens the
            ranking.
          </p>
        </div>
        {touched && (
          <button type="button" onClick={resetAll} className="btn btn-secondary btn-sm">
            <RotateCcw className="h-3.5 w-3.5" aria-hidden="true" /> Start over
          </button>
        )}
      </div>

      <div className="split">
        <div className="split-main">
          <form onSubmit={handleSubmit} className="card" noValidate>
            {activeDemoId && (
              <div className="form-section" style={{ background: "var(--teal-soft)" }}>
                <p className="text-sm" style={{ color: "var(--teal-dark)" }}>
                  Loaded the sample case{" "}
                  <strong>{SAMPLE_LABELS[activeDemoId] ?? activeDemoId}</strong>. Edit anything, then
                  run the assessment.
                </p>
              </div>
            )}

            <div className="form-section">
              <div className="form-section-head">
                <span className="form-section-num">01</span>
                <h2 className="h2">About you</h2>
              </div>
              <div className="field-row field-row-2">
                <div>
                  <label htmlFor="patient-age" className="field-label">
                    Age in years <span className="req">*</span>
                  </label>
                  <input
                    id="patient-age"
                    type="number"
                    min={0}
                    max={120}
                    inputMode="numeric"
                    required
                    placeholder="45"
                    value={draft.age}
                    onChange={(e) =>
                      setDraft((p) => ({
                        ...p,
                        age: e.target.value === "" ? "" : Number(e.target.value),
                      }))
                    }
                    className="field"
                  />
                </div>
                <div>
                  <label htmlFor="patient-sex" className="field-label">
                    Sex <span className="req">*</span>
                  </label>
                  <select
                    id="patient-sex"
                    value={draft.gender}
                    onChange={(e) => setDraft((p) => ({ ...p, gender: e.target.value as Gender }))}
                    className="field"
                  >
                    <option value="female">Female</option>
                    <option value="male">Male</option>
                    <option value="other">Other</option>
                  </select>
                  <p className="field-hint">Some conditions differ by sex in how likely they are.</p>
                </div>
              </div>
            </div>

            <div className="form-section">
              <div className="form-section-head">
                <span className="form-section-num">02</span>
                <h2 className="h2">What is happening</h2>
              </div>
              <div className="stack-sm">
                <div>
                  <label htmlFor="chief-complaint" className="field-label">
                    Main concern <span className="req">*</span>
                  </label>
                  <input
                    id="chief-complaint"
                    type="text"
                    required
                    minLength={3}
                    placeholder="Sudden weakness on the left side and slurred speech"
                    value={draft.chief_complaint}
                    onChange={(e) => setDraft((p) => ({ ...p, chief_complaint: e.target.value }))}
                    className="field"
                  />
                  <p className="field-hint">One sentence, in your own words.</p>
                </div>

                <div>
                  <label htmlFor="hpi" className="field-label">
                    What happened <span className="req">*</span>
                  </label>
                  <textarea
                    id="hpi"
                    required
                    minLength={5}
                    rows={3}
                    placeholder="When did it start, what were you doing, and how has it changed since?"
                    value={draft.history_present_illness}
                    onChange={(e) =>
                      setDraft((p) => ({ ...p, history_present_illness: e.target.value }))
                    }
                    className="field"
                  />
                  <p className="field-hint">
                    Checked for unsafe input before it reaches the reasoning engine.
                  </p>
                </div>

                <div className="pt-2">
                  <div className="flex items-center justify-between gap-3 mb-3">
                    <span className="field-label" style={{ marginBottom: 0 }}>
                      Symptoms <span className="req">*</span>{" "}
                      <span className="caption">({draft.symptoms.length})</span>
                    </span>
                    <button type="button" onClick={addSymptom} className="btn btn-secondary btn-sm">
                      <Plus className="h-3.5 w-3.5" aria-hidden="true" /> Add symptom
                    </button>
                  </div>

                  <div className="stack-sm">
                    {draft.symptoms.map((sym, idx) => (
                      <div key={idx} className="symptom-row">
                        <div>
                          <label htmlFor={`sym-name-${idx}`} className="field-label">
                            Symptom {idx + 1}
                          </label>
                          <input
                            id={`sym-name-${idx}`}
                            type="text"
                            required
                            placeholder="resting tremor"
                            value={sym.name}
                            onChange={(e) => updateSymptom(idx, { name: e.target.value })}
                            className="field"
                          />
                        </div>
                        <div>
                          <span className="field-label" id={`sym-sev-label-${idx}`}>
                            Strength
                          </span>
                          <div className="seg" role="group" aria-labelledby={`sym-sev-label-${idx}`}>
                            {SEVERITY_OPTIONS.map((opt) => (
                              <button
                                key={opt.value}
                                type="button"
                                aria-pressed={sym.severity === opt.value}
                                onClick={() => updateSymptom(idx, { severity: opt.value })}
                              >
                                {opt.label}
                              </button>
                            ))}
                          </div>
                        </div>
                        <div>
                          <label htmlFor={`sym-days-${idx}`} className="field-label">
                            Days
                          </label>
                          <input
                            id={`sym-days-${idx}`}
                            type="number"
                            min={0}
                            max={36500}
                            inputMode="numeric"
                            placeholder="3"
                            value={sym.duration_days}
                            onChange={(e) =>
                              updateSymptom(idx, {
                                duration_days: e.target.value === "" ? "" : Number(e.target.value),
                              })
                            }
                            className="field"
                          />
                        </div>
                        <div className="flex md:justify-end">
                          <button
                            type="button"
                            aria-label={`Remove symptom ${idx + 1}`}
                            disabled={draft.symptoms.length <= 1}
                            onClick={() => removeSymptom(idx)}
                            className="btn btn-ghost btn-sm"
                            style={{ minHeight: 40, width: 40 }}
                          >
                            <Trash2 className="h-4 w-4" aria-hidden="true" />
                          </button>
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              </div>
            </div>

            <details className="disclosure form-section" open={hasOptionalFilled}>
              <summary className="flex items-center justify-between gap-3">
                <span>
                  <span className="form-section-num">03</span>{" "}
                  <span className="h3">Optional details</span>
                  <span className="caption block mt-1">
                    Medicines, past conditions and vital signs. Each one can change the ranking.
                  </span>
                </span>
                <ChevronDown className="chev h-4 w-4 shrink-0" aria-hidden="true" />
              </summary>

              <div className="stack mt-5" style={{ gap: 20 }}>
                <div>
                  <label htmlFor="assess-med-input" className="field-label">
                    Medicines you take
                  </label>
                  <div className="flex gap-2">
                    <input
                      id="assess-med-input"
                      list="formulary-meds"
                      type="text"
                      placeholder="Warfarin"
                      value={medInput}
                      onChange={(e) => setMedInput(e.target.value)}
                      onKeyDown={(e) => {
                        if (e.key === "Enter") {
                          e.preventDefault();
                          addMedication(medInput);
                        }
                      }}
                      className="field"
                    />
                    <datalist id="formulary-meds">
                      {FORMULARY_SUGGESTIONS.map((m) => (
                        <option key={m} value={m} />
                      ))}
                    </datalist>
                    <button
                      type="button"
                      onClick={() => addMedication(medInput)}
                      className="btn btn-secondary shrink-0"
                    >
                      Add
                    </button>
                  </div>
                  {draft.current_medications.length > 0 ? (
                    <div className="flex flex-wrap gap-2 mt-3">
                      {draft.current_medications.map((med) => (
                        <span key={med} className="chip chip-teal">
                          {med}
                          <button
                            type="button"
                            aria-label={`Remove ${med}`}
                            onClick={() => removeMedication(med)}
                          >
                            <X className="h-3 w-3" aria-hidden="true" />
                          </button>
                        </span>
                      ))}
                    </div>
                  ) : (
                    <p className="field-hint">
                      Each pair is checked against the 14-interaction table as you add them.
                    </p>
                  )}
                </div>

                <div>
                  <label htmlFor="pmh" className="field-label">
                    Past conditions
                  </label>
                  <input
                    id="pmh"
                    type="text"
                    placeholder="High blood pressure, atrial fibrillation"
                    value={draft.medical_history_text}
                    onChange={(e) =>
                      setDraft((p) => ({ ...p, medical_history_text: e.target.value }))
                    }
                    className="field"
                  />
                  <p className="field-hint">Separate with commas.</p>
                </div>

                <div>
                  <span className="field-label">Vital signs, if you have them</span>
                  <div className="field-row field-row-4">
                    <div>
                      <label htmlFor="bp-sys" className="caption">
                        BP top (systolic)
                      </label>
                      <input
                        id="bp-sys"
                        type="number"
                        min={40}
                        max={300}
                        inputMode="numeric"
                        placeholder="120"
                        value={draft.bp_systolic}
                        onChange={(e) =>
                          setDraft((p) => ({
                            ...p,
                            bp_systolic: e.target.value === "" ? "" : Number(e.target.value),
                          }))
                        }
                        className="field"
                      />
                    </div>
                    <div>
                      <label htmlFor="bp-dia" className="caption">
                        BP bottom (diastolic)
                      </label>
                      <input
                        id="bp-dia"
                        type="number"
                        min={20}
                        max={200}
                        inputMode="numeric"
                        placeholder="80"
                        value={draft.bp_diastolic}
                        onChange={(e) =>
                          setDraft((p) => ({
                            ...p,
                            bp_diastolic: e.target.value === "" ? "" : Number(e.target.value),
                          }))
                        }
                        className="field"
                      />
                    </div>
                    <div>
                      <label htmlFor="hr" className="caption">
                        Heart rate (bpm)
                      </label>
                      <input
                        id="hr"
                        type="number"
                        min={20}
                        max={260}
                        inputMode="numeric"
                        placeholder="72"
                        value={draft.heart_rate}
                        onChange={(e) =>
                          setDraft((p) => ({
                            ...p,
                            heart_rate: e.target.value === "" ? "" : Number(e.target.value),
                          }))
                        }
                        className="field"
                      />
                    </div>
                    <div>
                      <label htmlFor="spo2" className="caption">
                        Oxygen (%)
                      </label>
                      <input
                        id="spo2"
                        type="number"
                        min={40}
                        max={100}
                        inputMode="numeric"
                        placeholder="98"
                        value={draft.spo2}
                        onChange={(e) =>
                          setDraft((p) => ({
                            ...p,
                            spo2: e.target.value === "" ? "" : Number(e.target.value),
                          }))
                        }
                        className="field"
                      />
                    </div>
                  </div>
                </div>
              </div>
            </details>

            <div className="form-section" style={{ background: "var(--surface-2)" }}>
              {error && (
                <div role="alert" className="notice notice-danger mb-4">
                  <AlertTriangle className="h-4 w-4 shrink-0 mt-0.5" aria-hidden="true" />
                  <span>{error}</span>
                </div>
              )}

              <button type="submit" disabled={loading} className="btn btn-primary btn-lg w-full sm:w-auto">
                {loading ? (
                  <>
                    <Loader2 className="h-4 w-4 spin" aria-hidden="true" /> Reading the notes...
                  </>
                ) : (
                  <>
                    <Activity className="h-4 w-4" aria-hidden="true" /> Get the assessment
                  </>
                )}
              </button>

              <p className="field-hint mt-3" style={{ maxWidth: "52ch" }}>
                This does not diagnose and does not replace a clinician. Confidence is capped at 85%.{" "}
                {aiEnabled && sessionGeminiKey.trim() ? (
                  <>
                    <strong style={{ color: "var(--teal-dark)" }}>AI enhancement is on</strong> for
                    this session, so your text is also sent to Google Gemini.{" "}
                    <Link href="/settings" className="link">
                      Change
                    </Link>
                  </>
                ) : (
                  <>
                    Running on the built-in rule engine.{" "}
                    <Link href="/settings" className="link">
                      Add an AI key
                    </Link>
                  </>
                )}
              </p>
            </div>
          </form>

          {loading && (
            <div className="card card-pad mt-6" aria-live="polite">
              <div className="skeleton h-4 w-40 mb-3" />
              <div className="skeleton h-3 w-full mb-2" />
              <div className="skeleton h-3 w-11/12 mb-2" />
              <div className="skeleton h-3 w-9/12" />
            </div>
          )}

          {result && (
            <div ref={reportRef} className="mt-8 scroll-mt-24">
              <DiagnosisResultsPanel
                result={result}
                onSaveCase={saveCurrentCase}
                isSaved={savedCaseIds.has(result.case_id)}
              />
            </div>
          )}
        </div>

        <aside className="rail">
          <div className="card card-pad">
            <h2 className="h3 mb-3">What you get back</h2>
            <ul className="stack-sm text-sm" style={{ color: "var(--text-2)" }}>
              <li>Up to three explanations, ranked, with the score for each.</li>
              <li>The exact clues from your words that pushed a condition up.</li>
              <li>A clear urgency level and the warning signs behind it.</li>
              <li>Medicine conflicts, if any, with the reason for each.</li>
              <li>Tests a clinician may consider, in plain words.</li>
            </ul>
          </div>

          <div className="notice notice-danger">
            <div>
              <strong>Emergency signs.</strong> Sudden weakness, a drooping face, slurred speech, a
              first seizure or losing consciousness: call emergency services now, before using this
              page.
            </div>
          </div>

          <div className="card">
            <div className="card-head">
              <h2 className="h3">Sample cases</h2>
              <span className="caption">{DEMO_CASES.length}</span>
            </div>
            <div className="p-2">
              {DEMO_CASES.map((c) => {
                const active = activeDemoId === c.case_id;
                return (
                  <button
                    key={c.case_id}
                    type="button"
                    aria-pressed={active}
                    onClick={() => loadDemo(c.case_id)}
                    className="w-full text-left px-3 py-2.5 rounded-lg hover:bg-[var(--surface-2)]"
                    style={active ? { background: "var(--teal-soft)" } : undefined}
                  >
                    <span className="flex items-center justify-between gap-2">
                      <span className="text-sm font-medium">{SAMPLE_LABELS[c.case_id] ?? c.short_label}</span>
                      <TriageBadge level={c.triage_hint} />
                    </span>
                  </button>
                );
              })}
            </div>
          </div>
        </aside>
      </div>
    </div>
  );
}

export default function AssessPage() {
  return (
    <Suspense
      fallback={
        <div className="container page">
          <div className="skeleton h-8 w-64 mb-4" />
          <div className="skeleton h-4 w-96" />
        </div>
      }
    >
      <AssessWorkspace />
    </Suspense>
  );
}
