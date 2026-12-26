import crypto from "node:crypto";
import type {
  DiagnosisRequest,
  DiagnosisResponse,
  DifferentialDiagnosis,
  RedFlagAlert,
  SecurityDetection,
  TriageLevel,
} from "./types";
import { checkDrugInteractions, TREATMENT_GUIDELINES } from "./medical-knowledge";
import { sanitizeList, sanitizeText } from "./sanitizer";
import { diagnosisCache } from "./cache";
import { callGeminiClinicalAnalysis, redactApiKey } from "./gemini";

/**
 * Safety rail: Every individual differential diagnosis confidence AND overall weighted
 * confidence score is strictly capped at 0.85 (85%) so the system never presents itself
 * as a definitive medical diagnosis without clinician confirmation.
 */
export const MAX_CONFIDENCE = 0.85;

interface ConditionRule {
  condition: string;
  icd10: string;
  guidelineKey: keyof typeof TREATMENT_GUIDELINES;
  keywords: { term: string; weight: number; label: string }[];
  baseWeight: number;
  acuteBonus?: number;
  agePreference?: (age: number) => { bonus: number; note?: string };
  reasoning: string;
  suggested_workup: string[];
}

const CONDITION_RULES: ConditionRule[] = [
  {
    condition: "Acute Ischemic Stroke (Cerebral Infarction)",
    icd10: "I63.9",
    guidelineKey: "stroke",
    keywords: [
      { term: "facial droop", weight: 3.2, label: "Acute facial droop (FAST sign)" },
      { term: "left-sided weakness", weight: 3.4, label: "Focal unilateral motor weakness" },
      { term: "right-sided weakness", weight: 3.4, label: "Focal unilateral motor weakness" },
      { term: "dysarthria", weight: 2.8, label: "Dysarthria / slurred speech" },
      { term: "aphasia", weight: 2.8, label: "Aphasia / language deficit" },
      { term: "hemiparesis", weight: 2.8, label: "Hemiparesis" },
      { term: "weakness", weight: 1.5, label: "Motor weakness" },
      { term: "altered consciousness", weight: 2.2, label: "Altered mental status / GCS decline" },
      { term: "atrial fibrillation", weight: 2.3, label: "Atrial fibrillation (cardioembolic risk)" },
      { term: "previous ischemic stroke", weight: 2.2, label: "Prior ischemic stroke history" },
      { term: "previous stroke", weight: 2.0, label: "Prior stroke history" },
      { term: "hypertension", weight: 1.0, label: "Hypertension risk factor" },
      { term: "sudden onset", weight: 1.8, label: "Sudden-onset presentation" },
      { term: "speech", weight: 1.1, label: "Speech disturbance" },
    ],
    baseWeight: 0.25,
    acuteBonus: 1.6,
    agePreference: (age) =>
      age >= 55 ? { bonus: 1.1, note: "Age ≥55 increases cerebrovascular risk" } : { bonus: 0 },
    reasoning:
      "Acute focal neurological deficits (unilateral weakness, facial droop, dysarthria) with vascular risk factors strongly elevate suspicion for acute ischemic stroke. Hemorrhagic stroke must be ruled out immediately with non-contrast CT.",
    suggested_workup: [
      "STAT non-contrast head CT to exclude hemorrhage",
      "CT angiography (CTA) head/neck for large-vessel occlusion",
      "Point-of-care glucose, CBC, coagulation panel (INR/aPTT), ECG",
    ],
  },
  {
    condition: "Type 3 Hemiplegic Migraine (Migraine with Motor Aura)",
    icd10: "G43.109",
    guidelineKey: "hemiplegic migraine",
    keywords: [
      { term: "hemiparesis", weight: 3.1, label: "Transient unilateral motor weakness" },
      { term: "flickering", weight: 2.4, label: "Visual flickering aura" },
      { term: "visual disturbances", weight: 1.8, label: "Recurrent visual aura" },
      { term: "speech disturbances", weight: 2.1, label: "Reversible speech disturbance" },
      { term: "aphasia", weight: 2.0, label: "Reversible aphasia" },
      { term: "family history of migraine", weight: 2.8, label: "Strong familial migraine history" },
      { term: "recurrent", weight: 1.6, label: "Stereotyped recurrent attacks" },
      { term: "severe headache", weight: 1.4, label: "Severe unilateral headache" },
      { term: "negative prior stroke", weight: 2.2, label: "Prior negative stroke imaging" },
      { term: "ataxic gait", weight: 1.6, label: "Associated cerebellar/ataxic features" },
    ],
    baseWeight: 0.2,
    reasoning:
      "Recurrent, stereotyped episodes combining fully reversible visual aura, aphasia, and motor weakness (hemiparesis) alongside strong family history match hemiplegic migraine — a diagnosis of exclusion after ruling out stroke/TIA and seizure.",
    suggested_workup: [
      "Brain MRI with DWI (to exclude acute ischemia)",
      "MRA/CTA vascular imaging and EEG if spells are atypical",
      "Consider genetic panel (CACNA1A, ATP1A2, SCN1A) if familial",
    ],
  },
  {
    condition: "Chronic Migraine without Aura",
    icd10: "G43.709",
    guidelineKey: "migraine",
    keywords: [
      { term: "throbbing headache", weight: 3.2, label: "Throbbing unilateral headache" },
      { term: "photophobia", weight: 2.8, label: "Photophobia (light sensitivity)" },
      { term: "phonophobia", weight: 2.8, label: "Phonophobia (sound sensitivity)" },
      { term: "nausea", weight: 2.0, label: "Associated nausea" },
      { term: "chronic migraine", weight: 3.0, label: "Prior chronic migraine history" },
      { term: "one-sided", weight: 1.8, label: "Unilateral pain pattern" },
      { term: "headache", weight: 1.3, label: "Primary headache complaint" },
      { term: "13 days", weight: 1.4, label: "High monthly headache frequency" },
      { term: "cgrp", weight: 1.4, label: "Refractory migraine therapy history" },
    ],
    baseWeight: 0.3,
    agePreference: (age) =>
      age >= 18 && age <= 58 ? { bonus: 0.6, note: "Typical peak migraine age bracket" } : { bonus: 0 },
    reasoning:
      "Recurrent unilateral, pulsating headaches accompanied by photophobia, phonophobia, and nausea satisfy core ICHD-3 clinical features of migraine; frequency and chronicity favor chronic migraine management.",
    suggested_workup: [
      "Structured headache diary (monthly migraine days & trigger tracking)",
      "Screen for medication-overuse headache and secondary red flags",
      "Repeat brain MRI only if new focal deficits or pattern change",
    ],
  },
  {
    condition: "New-Onset Generalized Tonic-Clonic Seizures (Epilepsy Evaluation)",
    icd10: "G40.309",
    guidelineKey: "epilepsy",
    keywords: [
      { term: "tonic-clonic", weight: 4.0, label: "Generalized tonic-clonic activity" },
      { term: "seizure", weight: 3.2, label: "Witnessed seizure event(s)" },
      { term: "post-ictal", weight: 2.9, label: "Post-ictal confusion state" },
      { term: "urinary incontinence", weight: 2.4, label: "Ictal urinary incontinence" },
      { term: "oxygen desaturation", weight: 1.9, label: "Transient ictal hypoxia" },
      { term: "stiffening", weight: 1.8, label: "Tonic motor phase" },
      { term: "radiation", weight: 1.8, label: "Prior cranial radiation (structural risk)" },
      { term: "altered consciousness", weight: 1.2, label: "Loss/alteration of consciousness" },
    ],
    baseWeight: 0.25,
    acuteBonus: 1.2,
    reasoning:
      "Clustered episodes of body stiffening, rhythmic motor activity, urinary incontinence, and post-ictal confusion are hallmark features of generalized tonic-clonic seizures. Structural, metabolic, and neoplastic triggers require prompt evaluation.",
    suggested_workup: [
      "STAT serum glucose, BMP (Na/Ca/Mg), CBC, lactate, toxicology screen",
      "Contrast-enhanced brain MRI with epilepsy protocol",
      "Routine or continuous EEG within 24–48 hours",
    ],
  },
  {
    condition: "Relapsing-Remitting Multiple Sclerosis (RRMS)",
    icd10: "G35",
    guidelineKey: "multiple sclerosis",
    keywords: [
      { term: "heat intolerance", weight: 3.5, label: "Heat intolerance (Uhthoff phenomenon)" },
      { term: "bladder dysfunction", weight: 2.5, label: "Neurogenic bladder urgency/nocturia" },
      { term: "extreme fatigue", weight: 2.2, label: "Severe MS-pattern fatigue" },
      { term: "hemisensory deficit", weight: 2.4, label: "Subacute sensory relapse" },
      { term: "stumbling gait", weight: 2.1, label: "Gait instability / ataxia" },
      { term: "visual disturbances", weight: 2.0, label: "Visual acuity fluctuations / optic neuritis" },
      { term: "paresthesia", weight: 2.0, label: "Numbness and paresthesias" },
      { term: "demyelinating", weight: 2.8, label: "Demyelinating disease history" },
      { term: "tremors", weight: 1.0, label: "Intention/action tremor" },
    ],
    baseWeight: 0.2,
    agePreference: (age) =>
      age >= 20 && age <= 50 ? { bonus: 1.0, note: "Peak MS presentation age (20–50 yrs)" } : { bonus: 0 },
    reasoning:
      "Multifocal neurological deficits separated in time and space (visual fluctuations, sensory relapse, gait ataxia, bladder dysfunction) with classic heat sensitivity (Uhthoff phenomenon) strongly point to CNS demyelination.",
    suggested_workup: [
      "Brain and cervical/thoracic spine MRI with gadolinium contrast",
      "Lumbar puncture for CSF oligoclonal bands and IgG index",
      "Serum B12, neuromyelitis optica (AQP4-IgG), and MOG-IgG to exclude mimics",
    ],
  },
  {
    condition: "Early-Stage Parkinson's Disease",
    icd10: "G20",
    guidelineKey: "parkinson",
    keywords: [
      { term: "resting tremor", weight: 3.8, label: "Asymmetric resting tremor" },
      { term: "bradykinesia", weight: 3.5, label: "Bradykinesia (slowness of movement)" },
      { term: "cogwheel rigidity", weight: 3.5, label: "Cogwheel rigidity on exam" },
      { term: "rigidity", weight: 2.6, label: "Muscle rigidity" },
      { term: "tremor", weight: 2.1, label: "Tremor" },
      { term: "stiffness", weight: 1.6, label: "Asymmetric stiffness" },
      { term: "shuffling", weight: 2.3, label: "Shuffling gait" },
      { term: "postural instability", weight: 2.2, label: "Balance / postural impairment" },
    ],
    baseWeight: 0.2,
    agePreference: (age) =>
      age >= 60 ? { bonus: 1.3, note: "Age ≥60 matches idiopathic PD epidemiology" } : { bonus: 0 },
    reasoning:
      "The classic asymmetric triad of resting tremor, bradykinesia, and cogwheel rigidity evolving gradually over ~1 year in an older adult strongly aligns with idiopathic early Parkinson's disease.",
    suggested_workup: [
      "Structured MDS-UPDRS motor examination and medication review",
      "Consider levodopa/carbidopa diagnostic challenge",
      "DaTscan SPECT imaging if essential tremor vs. PD remains uncertain",
    ],
  },
  {
    condition: "Cognitive Impairment / Suspected Alzheimer's Disease",
    icd10: "G30.9",
    guidelineKey: "alzheimer",
    keywords: [
      { term: "memory loss", weight: 3.4, label: "Progressive memory decline" },
      { term: "memory", weight: 2.0, label: "Memory complaints" },
      { term: "confusion", weight: 1.7, label: "Disorientation / confusion" },
      { term: "cognitive", weight: 2.4, label: "Cognitive impairment" },
      { term: "dementia", weight: 3.2, label: "Suspected dementia syndrome" },
      { term: "word-finding", weight: 2.0, label: "Anomia / word-finding difficulty" },
      { term: "executive", weight: 2.0, label: "Executive dysfunction" },
    ],
    baseWeight: 0.15,
    agePreference: (age) =>
      age >= 65 ? { bonus: 1.0, note: "Age ≥65 increases neurodegenerative risk" } : { bonus: 0 },
    reasoning:
      "Gradual cognitive and memory changes warrant structured neuropsychological testing and exclusion of reversible metabolic, affective, or vascular causes.",
    suggested_workup: [
      "MoCA or MMSE cognitive screening + depression screen",
      "TSH, vitamin B12, folate, metabolic panel, and RPR/syphilis if indicated",
      "Structural brain MRI to evaluate hippocampal atrophy and vascular burden",
    ],
  },
  {
    condition: "Peripheral Neuropathic Pain / Radiculopathy",
    icd10: "G62.9",
    guidelineKey: "neuropathic",
    keywords: [
      { term: "burning", weight: 2.8, label: "Burning neuropathic pain" },
      { term: "tingling", weight: 2.5, label: "Tingling / paresthesia" },
      { term: "numbness", weight: 2.3, label: "Focal or distal numbness" },
      { term: "paresthesia", weight: 2.6, label: "Paresthesia" },
      { term: "radiating", weight: 1.8, label: "Radiating pain distribution" },
      { term: "neuropathy", weight: 3.2, label: "Known/suspected neuropathy" },
      { term: "electric", weight: 2.5, label: "Electric-shock pain quality" },
      { term: "diabetes", weight: 2.0, label: "Diabetes mellitus risk factor" },
    ],
    baseWeight: 0.15,
    reasoning:
      "Sensory paresthesias, numbness, or burning pain suggest peripheral nerve, plexus, or nerve-root irritation requiring metabolic and electrodiagnostic evaluation.",
    suggested_workup: [
      "HbA1c, fasting glucose, vitamin B12, TSH, SPEP",
      "EMG / nerve conduction studies (NCS) if persistent or progressive",
      "Spine MRI if dermatomal weakness or sphincter symptoms are present",
    ],
  },
];

function capConfidence(value: number): number {
  return Math.min(MAX_CONFIDENCE, Math.max(0.12, Math.round(value * 100) / 100));
}

function buildSearchCorpus(req: DiagnosisRequest): string {
  const parts = [
    req.chief_complaint,
    req.history_present_illness,
    ...req.symptoms.map((s) => `${s.name} ${s.description ?? ""}`),
    ...req.patient_info.medical_history,
  ];
  return parts.join(" ").toLowerCase();
}

function detectRedFlags(
  req: DiagnosisRequest,
  corpus: string,
  interactionCount: number,
  hasContraindicated: boolean
): RedFlagAlert[] {
  const flags: RedFlagAlert[] = [];
  const minDuration = Math.min(...req.symptoms.map((s) => s.duration_days));
  const vitals = req.vital_signs;

  // FAST screening on free text. People write "left arm weakness" or "weakness on
  // the left side", not "left-sided weakness", so match the parts instead of one
  // exact phrase. Laterality plus weakness is the arm/leg leg of FAST.
  const hasLaterality =
    /\b(left|right)\b/.test(corpus) ||
    /one[- ]sided|one side|hemiparesis|hemiplegi/.test(corpus);
  const hasWeakness =
    /weakness|\bweak\b|cannot move|can't move|cant move|unable to move|paralysis|paralysed|paralyzed|droop/.test(
      corpus
    );
  const hasSpeechSign =
    /slurr|dysarthria|aphasia|word[- ]finding|trouble speaking|difficulty speaking|cannot speak|can't speak|speech/.test(
      corpus
    );
  const hasFaceSign = /facial droop|face droop|drooping face|face is drooping|facial palsy/.test(corpus);
  const hasSuddenOnset = /sudden|out of nowhere|all of a sudden|woke up with/.test(corpus);

  const hasStrokeSigns =
    hasFaceSign ||
    (hasLaterality && hasWeakness && (hasSpeechSign || hasSuddenOnset)) ||
    (hasWeakness && hasSpeechSign && hasSuddenOnset);

  if (hasStrokeSigns && minDuration <= 7) {
    flags.push({
      code: "RF-STROKE",
      title: "Acute Stroke Alert (FAST Criteria)",
      severity: "critical",
      detail: "Acute focal motor weakness with facial droop and/or speech deficit detected.",
      action: "Activate emergency services (stroke protocol) and obtain immediate non-contrast head CT.",
    });
  }

  if (
    corpus.includes("tonic-clonic") ||
    corpus.includes("convulsion") ||
    ((corpus.includes("seizure") || corpus.includes("seizures") || corpus.includes("fit")) &&
      minDuration <= 2)
  ) {
    flags.push({
      code: "RF-SEIZURE",
      title: "Acute / Clustered Seizure Warning",
      severity: "critical",
      detail: "Recent generalized seizure activity carries airway, hypoxia, and status epilepticus risks.",
      action: "Ensure airway/oxygenation, check point-of-care glucose, and obtain emergent neurology evaluation.",
    });
  }

  if (corpus.includes("altered consciousness") || corpus.includes("gcs")) {
    flags.push({
      code: "RF-AMS",
      title: "Altered Consciousness / Declining GCS",
      severity: "critical",
      detail: "Rapid decline in mental status requires immediate stabilization and neuroimaging.",
      action: "Immediate ED resuscitation assessment (ABCs) and urgent CT head.",
    });
  }

  if (typeof vitals.spo2 === "number" && vitals.spo2 < 94) {
    flags.push({
      code: "RF-HYPOXIA",
      title: `Hypoxia Detected (SpO2 ${vitals.spo2}%)`,
      severity: "critical",
      detail: "Oxygen saturation is below 94%, increasing secondary neurological injury risk.",
      action: "Provide supplemental oxygen and investigate cardiopulmonary/airway cause urgently.",
    });
  }

  if (typeof vitals.bp_systolic === "number" && vitals.bp_systolic >= 180) {
    flags.push({
      code: "RF-HTN-CRISIS",
      title: `Severe Hypertension (SBP ${vitals.bp_systolic} mmHg)`,
      severity: "critical",
      detail: "Systolic BP ≥180 mmHg raises risk of hypertensive encephalopathy or hemorrhagic stroke.",
      action: "Repeat BP confirmation and evaluate for acute end-organ damage.",
    });
  } else if (typeof vitals.bp_systolic === "number" && vitals.bp_systolic >= 160) {
    flags.push({
      code: "RF-HTN-STAGE2",
      title: `Elevated Blood Pressure (${vitals.bp_systolic}/${vitals.bp_diastolic ?? "?"} mmHg)`,
      severity: "warning",
      detail: "Elevated BP is a major modifiable cerebrovascular risk factor.",
      action: "Monitor serial blood pressure and manage per clinical context.",
    });
  }

  if (hasContraindicated) {
    flags.push({
      code: "RF-DRUG-CONTRA",
      title: "Contraindicated Medication Pair",
      severity: "critical",
      detail: "Active medication list contains an absolutely contraindicated neurological drug combination.",
      action: "Review the Drug Interactions section immediately before administering further doses.",
    });
  } else if (interactionCount > 0) {
    flags.push({
      code: "RF-DRUG-INT",
      title: `${interactionCount} Drug Interaction${interactionCount > 1 ? "s" : ""} Flagged`,
      severity: "warning",
      detail: "Potentially clinically significant medication interaction(s) detected in current regimen.",
      action: "Verify doses, monitoring labs, and safer alternatives with a pharmacist/physician.",
    });
  }

  if (typeof vitals.heart_rate === "number" && (vitals.heart_rate > 110 || vitals.heart_rate < 50)) {
    flags.push({
      code: "RF-HR",
      title: `Abnormal Heart Rate (${vitals.heart_rate} bpm)`,
      severity: "warning",
      detail: "Heart rate falls outside typical resting range (50–110 bpm).",
      action: "Correlate with ECG, volume status, medications, and post-ictal/autonomic state.",
    });
  }

  return flags;
}

function runDeterministicClinicalEngine(req: DiagnosisRequest): {
  diagnosis: DifferentialDiagnosis[];
  overallConfidence: number;
  capApplied: boolean;
  recommendations: string[];
  riskFactors: string[];
  nextSteps: string[];
} {
  const corpus = buildSearchCorpus(req);
  const minDuration = Math.min(...req.symptoms.map((s) => s.duration_days));
  const isAcute = minDuration <= 3;

  const scored = CONDITION_RULES.map((rule) => {
    let score = rule.baseWeight;
    const matched: string[] = [];

    for (const kw of rule.keywords) {
      if (corpus.includes(kw.term)) {
        score += kw.weight;
        if (!matched.includes(kw.label)) matched.push(kw.label);
      }
    }

    if (isAcute && rule.acuteBonus) {
      score += rule.acuteBonus;
      matched.push("Acute onset (≤3 days)");
    }

    if (rule.agePreference) {
      const pref = rule.agePreference(req.patient_info.age);
      score += pref.bonus;
      if (pref.note && matched.length > 0) matched.push(pref.note);
    }

    return { rule, score, matched };
  });

  scored.sort((a, b) => b.score - a.score);
  const topScore = scored[0].score;
  const totalTop3 = scored.slice(0, 3).reduce((acc, s) => acc + s.score, 0) || 1;

  let anyCapApplied = false;

  const diagnosis: DifferentialDiagnosis[] = scored.slice(0, 3).map((item, idx) => {
    // Blend relative strength against top 3 with absolute symptom saturation so
    // strong classical matches score ~0.78–0.85 while weak/sparse matches score lower.
    const saturation = Math.min(1, item.score / 11);
    const relative = item.score / totalTop3;
    const rawConf =
      idx === 0
        ? Math.max(0.32, Math.min(0.95, 0.52 * saturation + 0.55 * relative + (topScore > 9 ? 0.14 : 0)))
        : Math.max(0.18, Math.min(0.72, 0.48 * saturation + 0.42 * relative));

    if (rawConf > MAX_CONFIDENCE) anyCapApplied = true;

    return {
      condition: item.rule.condition,
      icd10: item.rule.icd10,
      confidence: capConfidence(rawConf),
      reasoning: item.rule.reasoning,
      matched_evidence:
        item.matched.length > 0
          ? item.matched.slice(0, 6)
          : ["Limited keyword match — complete neurological history & exam required"],
      suggested_workup: item.rule.suggested_workup,
    };
  });

  // Weighted confidence score across top 3 (50% / 30% / 20%), hard-capped at 85%
  const weights = [0.5, 0.3, 0.2];
  const rawOverall = diagnosis.reduce(
    (sum, dx, i) => sum + dx.confidence * (weights[i] ?? 0.1),
    0
  );
  // Also rescale primary signal so a strong acute stroke doesn't look artificially low just because #2/#3 are smaller
  const blendedOverall = Math.max(rawOverall, diagnosis[0].confidence * 0.92);
  if (blendedOverall > MAX_CONFIDENCE) anyCapApplied = true;
  const overallConfidence = capConfidence(blendedOverall);

  const primaryRule = scored[0].rule;
  const recommendations = [
    ...(TREATMENT_GUIDELINES[primaryRule.guidelineKey] ?? []),
    "Document baseline neurological exam (mental status, cranial nerves, motor/sensory, reflexes, gait).",
  ];

  const riskFactors: string[] = [];
  if (req.patient_info.age >= 65) {
    riskFactors.push("Advanced age (≥65 yrs) increases vascular and neurodegenerative risk");
  }
  for (const h of req.patient_info.medical_history.slice(0, 6)) {
    riskFactors.push(`Medical history: ${h}`);
  }
  if (req.vital_signs.bp_systolic && req.vital_signs.bp_systolic >= 140) {
    riskFactors.push(
      `Elevated blood pressure (${req.vital_signs.bp_systolic}/${req.vital_signs.bp_diastolic ?? "?"} mmHg)`
    );
  }
  if (req.vital_signs.spo2 && req.vital_signs.spo2 < 95) {
    riskFactors.push(`Reduced oxygen saturation (SpO2 ${req.vital_signs.spo2}%)`);
  }
  if (riskFactors.length === 0) {
    riskFactors.push("No major baseline risk factors explicitly documented");
  }

  const nextSteps = [
    ...primaryRule.suggested_workup,
    "Confirm differential ranking with an attending physician or neurologist.",
  ];

  return {
    diagnosis,
    overallConfidence,
    capApplied: anyCapApplied,
    recommendations,
    riskFactors,
    nextSteps,
  };
}

/**
 * Optional Gemini enhancement using either a user-supplied session key or server GEMINI_API_KEY.
 * Sends key via x-goog-api-key header (never query string), redacts any error text,
 * enforces the 85% confidence ceiling, and falls back safely to deterministic rules on any error.
 */
async function tryGeminiEnhancement(
  req: DiagnosisRequest,
  fallback: ReturnType<typeof runDeterministicClinicalEngine>,
  options?: { apiKey?: string; model?: string; enabled?: boolean }
): Promise<{
  result: ReturnType<typeof runDeterministicClinicalEngine>;
  engine: "deterministic-clinical-v2" | "gemini-enhanced-v2";
  aiNotice?: string;
}> {
  if (options?.enabled === false) {
    return { result: fallback, engine: "deterministic-clinical-v2" };
  }

  const userKey = options?.apiKey?.trim() || "";
  const envKey = process.env.GEMINI_API_KEY?.trim() || "";
  const activeKey = userKey || envKey;

  if (!activeKey) {
    return { result: fallback, engine: "deterministic-clinical-v2" };
  }

  const gemini = await callGeminiClinicalAnalysis(activeKey, req, options?.model);
  if (!gemini.ok || !gemini.data) {
    return {
      result: fallback,
      engine: "deterministic-clinical-v2",
      aiNotice: gemini.notice ? redactApiKey(gemini.notice, activeKey) : undefined,
    };
  }

  let capApplied = false;
  const dxList: DifferentialDiagnosis[] = gemini.data.differential_diagnoses
    .slice(0, 3)
    .map((d) => {
      const raw = typeof d.confidence === "number" ? d.confidence : 0.5;
      if (raw > MAX_CONFIDENCE) capApplied = true;
      return {
        condition: redactApiKey(
          String(d.condition || "Medical evaluation recommended"),
          activeKey
        ),
        icd10: String(d.icd10 || "R29.898"),
        confidence: capConfidence(raw),
        reasoning: redactApiKey(
          String(d.reasoning || "Please review with a clinician."),
          activeKey
        ),
        matched_evidence: Array.isArray(d.matched_evidence)
          ? d.matched_evidence.slice(0, 6).map((s) => redactApiKey(String(s), activeKey))
          : [],
        suggested_workup: Array.isArray(d.suggested_workup)
          ? d.suggested_workup.slice(0, 4).map((s) => redactApiKey(String(s), activeKey))
          : [],
      };
    });

  const weights = [0.5, 0.3, 0.2];
  const weighted = dxList.reduce(
    (acc, d, i) => acc + d.confidence * (weights[i] ?? 0.1),
    0
  );
  if (weighted > MAX_CONFIDENCE) capApplied = true;

  return {
    engine: "gemini-enhanced-v2",
    result: {
      diagnosis: dxList,
      overallConfidence: capConfidence(Math.max(weighted, dxList[0].confidence * 0.9)),
      capApplied,
      recommendations: Array.isArray(gemini.data.recommendations)
        ? gemini.data.recommendations.slice(0, 6).map((s) => redactApiKey(String(s), activeKey))
        : fallback.recommendations,
      riskFactors: Array.isArray(gemini.data.risk_factors)
        ? gemini.data.risk_factors.slice(0, 6).map((s) => redactApiKey(String(s), activeKey))
        : fallback.riskFactors,
      nextSteps: Array.isArray(gemini.data.next_steps)
        ? gemini.data.next_steps.slice(0, 5).map((s) => redactApiKey(String(s), activeKey))
        : fallback.nextSteps,
    },
  };
}

export async function analyzePatientCase(
  rawRequest: DiagnosisRequest,
  options?: {
    bypassCache?: boolean;
    geminiApiKey?: string;
    geminiModel?: string;
    aiEnabled?: boolean;
  }
): Promise<DiagnosisResponse> {
  const startMs = performance.now();
  const usingUserKey = Boolean(options?.geminiApiKey?.trim() && options?.aiEnabled !== false);

  // 1. Run 16-layer prompt injection & XSS sanitization across ALL untrusted inputs
  const detections: SecurityDetection[] = [];
  let inputsScanned = 0;

  const ccScan = sanitizeText(rawRequest.chief_complaint, {
    maxLength: 500,
    allowNewlines: false,
  });
  inputsScanned += 1;
  detections.push(...ccScan.detections);

  const hpiScan = sanitizeText(rawRequest.history_present_illness, {
    maxLength: 2500,
    allowNewlines: true,
  });
  inputsScanned += 1;
  detections.push(...hpiScan.detections);

  const historyScan = sanitizeList(rawRequest.patient_info.medical_history, 50, 200);
  inputsScanned += rawRequest.patient_info.medical_history.length;
  detections.push(...historyScan.detections);

  const medsScan = sanitizeList(rawRequest.patient_info.current_medications, 50, 120);
  inputsScanned += rawRequest.patient_info.current_medications.length;
  detections.push(...medsScan.detections);

  const sanitizedSymptoms = rawRequest.symptoms.map((sym) => {
    const nameScan = sanitizeText(sym.name, { maxLength: 120, allowNewlines: false });
    const descScan = sanitizeText(sym.description ?? "", { maxLength: 500, allowNewlines: false });
    inputsScanned += 2;
    detections.push(...nameScan.detections, ...descScan.detections);
    return {
      ...sym,
      name: nameScan.sanitized_text || "unspecified symptom",
      description: descScan.sanitized_text,
    };
  });

  const sanitizedRequest: DiagnosisRequest = {
    ...rawRequest,
    chief_complaint: ccScan.sanitized_text || "Neurological evaluation",
    history_present_illness: hpiScan.sanitized_text || "No additional history provided.",
    patient_info: {
      ...rawRequest.patient_info,
      medical_history: historyScan.sanitized,
      current_medications: medsScan.sanitized,
    },
    symptoms: sanitizedSymptoms,
  };

  // 2. Deterministic SHA-256 LRU/TTL cache lookup (bypassed when a user-provided key is active
  //    so responses never leak across users or stale rule-based hits)
  const shouldBypassCache = Boolean(options?.bypassCache || usingUserKey);
  const cacheKey = diagnosisCache.buildDiagnosisKey(sanitizedRequest);
  if (!shouldBypassCache) {
    const cached = diagnosisCache.get(cacheKey);
    if (cached) {
      const hitLatency = Math.max(0.2, Math.round((performance.now() - startMs) * 10) / 10);
      diagnosisCache.recordHit(hitLatency);
      return {
        ...cached,
        case_id: `NA-${crypto.randomUUID().slice(0, 8).toUpperCase()}`,
        timestamp: new Date().toISOString(),
        security_report: {
          inputs_scanned: inputsScanned,
          flagged_attempts: detections.length,
          detections,
        },
        cache_meta: {
          hit: true,
          key: cacheKey,
          latency_ms: hitLatency,
          ttl_seconds: diagnosisCache.getStats().ttl_seconds,
        },
      };
    }
  }

  // 3. Drug interaction check with class-alias matching
  const drugInteractions = checkDrugInteractions(
    sanitizedRequest.patient_info.current_medications
  );
  const hasContraindicated = drugInteractions.some((d) => d.severity === "contraindicated");

  // 4. Core rule-based scoring engine (+ optional Gemini enhancement)
  const deterministic = runDeterministicClinicalEngine(sanitizedRequest);
  const { result: clinical, engine, aiNotice } = await tryGeminiEnhancement(
    sanitizedRequest,
    deterministic,
    {
      apiKey: options?.geminiApiKey,
      model: options?.geminiModel,
      enabled: options?.aiEnabled,
    }
  );

  // 5. Red-flag triage detection
  const corpus = buildSearchCorpus(sanitizedRequest);
  const redFlags = detectRedFlags(
    sanitizedRequest,
    corpus,
    drugInteractions.length,
    hasContraindicated
  );

  const hasCritical = redFlags.some((f) => f.severity === "critical");
  const triageLevel: TriageLevel = hasCritical
    ? "emergency"
    : redFlags.length > 0 || clinical.diagnosis[0]?.icd10 === "G35" || clinical.diagnosis[0]?.icd10 === "G43.109"
      ? "urgent"
      : "routine";

  // Append top interaction warnings cleanly into risk_factors & recommendations
  const riskFactors = [...clinical.riskFactors];
  const recommendations = [...clinical.recommendations];
  for (const di of drugInteractions) {
    riskFactors.unshift(
      `${di.severity.toUpperCase()} Drug Interaction: ${di.drug1} + ${di.drug2} — ${di.description}`
    );
    if (di.recommendations[0]) {
      recommendations.unshift(`[Medication Safety] ${di.recommendations[0]}`);
    }
  }

  const latencyMs = Math.max(0.8, Math.round((performance.now() - startMs) * 10) / 10);
  diagnosisCache.recordMiss(latencyMs);

  const response: DiagnosisResponse = {
    case_id: `NA-${crypto.randomUUID().slice(0, 8).toUpperCase()}`,
    timestamp: new Date().toISOString(),
    engine,
    ...(aiNotice ? { ai_notice: aiNotice } : {}),
    triage_level: triageLevel,
    confidence: clinical.overallConfidence,
    confidence_cap_applied: clinical.capApplied,
    red_flags: redFlags,
    diagnosis: clinical.diagnosis,
    drug_interactions: drugInteractions,
    recommendations: Array.from(new Set(recommendations)).slice(0, 10),
    risk_factors: Array.from(new Set(riskFactors)).slice(0, 10),
    next_steps: Array.from(new Set(clinical.nextSteps)).slice(0, 6),
    security_report: {
      inputs_scanned: inputsScanned,
      flagged_attempts: detections.length,
      detections,
    },
    cache_meta: {
      hit: false,
      key: cacheKey,
      latency_ms: latencyMs,
      ttl_seconds: diagnosisCache.getStats().ttl_seconds,
    },
    disclaimer:
      "Educational symptom-review tool only. Not a medical device and not a diagnosis, scan reading, or replacement for a clinician.",
  };

  if (!usingUserKey && !aiNotice) {
    diagnosisCache.set(cacheKey, response);
  }
  return response;
}
