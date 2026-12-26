import type { DemoCase } from "./types";

/**
 * Six peer-reviewed neurological demo cases curated from open medical literature
 * (PubMed Central, Frontiers in Neurology, University of Utah Medical Library).
 * No real patient identifiers are included.
 */
export const DEMO_CASES: DemoCase[] = [
  {
    case_id: "demo-001-chronic-migraine",
    short_label: "Chronic Migraine",
    category: "Headache Disorder",
    triage_hint: "urgent",
    case_name: "Chronic Migraine — 45F",
    expected_diagnosis: "Chronic Migraine without Aura",
    source: "PMC10198612 — Anti-CGRP monoclonal antibody case report (2023)",
    payload: {
      patient_info: {
        age: 45,
        gender: "female",
        medical_history: [
          "Ependymoma (resected at age 30)",
          "Chronic migraine since age 22",
          "Weak neck muscles post-surgery",
        ],
        current_medications: ["Sumatriptan", "Sertraline"],
        allergies: [],
      },
      symptoms: [
        {
          name: "throbbing headache",
          severity: "severe",
          duration_days: 365,
          description: "Unilateral alternating forehead pain radiating to neck; 13 days/month, 9/10 severity.",
        },
        {
          name: "photophobia",
          severity: "moderate",
          duration_days: 365,
          description: "Light sensitivity during migraine attacks.",
        },
        {
          name: "phonophobia",
          severity: "moderate",
          duration_days: 365,
          description: "Sound sensitivity during episodes.",
        },
        {
          name: "nausea",
          severity: "moderate",
          duration_days: 365,
          description: "Nausea present during attacks, rare vomiting.",
        },
      ],
      vital_signs: { bp_systolic: 120, bp_diastolic: 69, heart_rate: 58, temperature: 37.0, spo2: 99 },
      imaging_studies: ["Prior post-op brain MRI (stable)"],
      chief_complaint: "Debilitating one-sided throbbing headaches occurring 13 days per month",
      history_present_illness:
        "45-year-old female with long-standing chronic migraine since age 22 now experiencing 13 headache days monthly lasting ~12 hours each, rated 9/10 with photophobia, phonophobia, and nausea.",
    },
  },
  {
    case_id: "demo-002-hemiplegic-migraine",
    short_label: "Hemiplegic Migraine",
    category: "Rare Migraine Variant",
    triage_hint: "urgent",
    case_name: "Type 3 Hemiplegic Migraine — 57F",
    expected_diagnosis: "Type 3 Hemiplegic Migraine (SCN1A variant)",
    source: "Frontiers in Neurology — Late-onset Type 3 hemiplegic migraine (2024)",
    payload: {
      patient_info: {
        age: 57,
        gender: "female",
        medical_history: [
          "Recurrent neurological episodes for 6 years",
          "Strong family history of migraine",
          "Negative prior stroke workup",
        ],
        current_medications: ["Propranolol", "Rizatriptan"],
        allergies: [],
      },
      symptoms: [
        {
          name: "visual disturbances",
          severity: "severe",
          duration_days: 2190,
          description: "Recurring flickering aura in both visual fields.",
        },
        {
          name: "hemiparesis",
          severity: "severe",
          duration_days: 2190,
          description: "Transient unilateral body weakness during attacks.",
        },
        {
          name: "speech disturbances",
          severity: "severe",
          duration_days: 2190,
          description: "Reversible aphasia and word-finding difficulty.",
        },
        {
          name: "severe headache",
          severity: "severe",
          duration_days: 2190,
          description: "One-sided headache lasting 3–7 days per episode.",
        },
        {
          name: "ataxic gait",
          severity: "moderate",
          duration_days: 2190,
          description: "Imbalance during acute attacks.",
        },
      ],
      vital_signs: { bp_systolic: 124, bp_diastolic: 80, heart_rate: 75, temperature: 37.3, spo2: 98 },
      imaging_studies: ["Prior stroke MRI negative"],
      chief_complaint: "Recurrent visual flickering, speech loss, one-sided weakness, and prolonged headache",
      history_present_illness:
        "57-year-old female with 6-year history of recurrent 3–7 day episodes occurring 3 times monthly, featuring visual aura, unilateral numbness, aphasia, hemiparesis, and severe headache with strong maternal migraine history.",
    },
  },
  {
    case_id: "demo-003-acute-stroke",
    short_label: "Acute Ischemic Stroke",
    category: "Neurovascular Emergency",
    triage_hint: "emergency",
    case_name: "Acute Ischemic Stroke — 66M",
    expected_diagnosis: "Right Frontal Cerebral Infarct (Acute Ischemic Stroke)",
    source: "PMC7447108 — Acute ischaemic stroke in a 66-year-old man (2020)",
    payload: {
      patient_info: {
        age: 66,
        gender: "male",
        medical_history: [
          "COPD",
          "Atrial fibrillation",
          "Previous ischemic stroke",
          "Hypertension",
        ],
        current_medications: ["Warfarin", "Aspirin"],
        allergies: [],
      },
      symptoms: [
        {
          name: "left-sided weakness",
          severity: "severe",
          duration_days: 1,
          description: "Left arm power 2/5 and bilateral leg weakness developing acutely.",
        },
        {
          name: "facial droop",
          severity: "mild",
          duration_days: 1,
          description: "Mild acute left facial droop.",
        },
        {
          name: "dysarthria",
          severity: "moderate",
          duration_days: 1,
          description: "Slurred speech and articulation difficulty.",
        },
        {
          name: "altered consciousness",
          severity: "severe",
          duration_days: 1,
          description: "Rapid GCS decline from 15 toward obtundation.",
        },
        {
          name: "respiratory distress",
          severity: "severe",
          duration_days: 1,
          description: "SpO2 88–92% requiring supplemental oxygen.",
        },
      ],
      vital_signs: { bp_systolic: 168, bp_diastolic: 96, heart_rate: 96, temperature: 37.1, spo2: 90 },
      imaging_studies: [],
      chief_complaint: "Sudden onset left-sided weakness, facial droop, and slurred speech",
      history_present_illness:
        "66-year-old male with atrial fibrillation, COPD, and prior stroke presents with acute onset left-sided weakness (2/5), facial droop, dysarthria, declining consciousness, and hypoxia.",
    },
  },
  {
    case_id: "demo-004-multiple-sclerosis",
    short_label: "Multiple Sclerosis",
    category: "Demyelinating Disease",
    triage_hint: "urgent",
    case_name: "Relapsing-Remitting MS — 35F",
    expected_diagnosis: "Multiple Sclerosis (Relapsing-Remitting)",
    source: "University of Utah Medical Library — MS Clinical Case 1",
    payload: {
      patient_info: {
        age: 35,
        gender: "female",
        medical_history: ["Progressive intermittent neurologic symptoms over 5 years"],
        current_medications: ["Gabapentin", "Oxycodone"],
        allergies: [],
      },
      symptoms: [
        {
          name: "heat intolerance",
          severity: "moderate",
          duration_days: 1825,
          description: "Symptoms transiently worsen in warm environments (Uhthoff phenomenon).",
        },
        {
          name: "extreme fatigue",
          severity: "severe",
          duration_days: 1825,
          description: "Persistent disabling exhaustion.",
        },
        {
          name: "visual disturbances",
          severity: "moderate",
          duration_days: 1825,
          description: "Fluctuating visual acuity suggestive of prior optic neuritis.",
        },
        {
          name: "stumbling gait",
          severity: "moderate",
          duration_days: 1825,
          description: "Mild tandem gait instability.",
        },
        {
          name: "hemisensory deficit",
          severity: "moderate",
          duration_days: 60,
          description: "Subacute right-sided numbness and paresthesia.",
        },
        {
          name: "bladder dysfunction",
          severity: "moderate",
          duration_days: 365,
          description: "Urgency and nocturia.",
        },
      ],
      vital_signs: { bp_systolic: 118, bp_diastolic: 75, heart_rate: 72, temperature: 37.0, spo2: 99 },
      imaging_studies: [],
      chief_complaint: "Progressive gait instability, visual fluctuations, fatigue, and new right-sided numbness",
      history_present_illness:
        "35-year-old female with 5-year history of relapsing visual changes, severe fatigue, heat intolerance, and bladder urgency presenting with subacute right-sided numbness and weakness over 2 months.",
    },
  },
  {
    case_id: "demo-005-epilepsy",
    short_label: "Generalized Seizures",
    category: "Epilepsy / Acute Event",
    triage_hint: "emergency",
    case_name: "New-Onset Tonic-Clonic Seizures — 25F",
    expected_diagnosis: "New-Onset Generalized Tonic-Clonic Seizures",
    source: "PMC2664602 — 25-Year-Old Woman With New-Onset Seizures (2009)",
    payload: {
      patient_info: {
        age: 25,
        gender: "female",
        medical_history: [
          "Childhood AML treated with cranial radiation and chemotherapy",
          "Excised basal cell carcinoma",
        ],
        current_medications: ["Valproate", "Lamotrigine"],
        allergies: [],
      },
      symptoms: [
        {
          name: "generalized tonic-clonic seizures",
          severity: "severe",
          duration_days: 1,
          description: "Three 3-minute seizures within hours with body stiffening and jerking.",
        },
        {
          name: "post-ictal confusion",
          severity: "moderate",
          duration_days: 1,
          description: "Prolonged confusion after each event.",
        },
        {
          name: "urinary incontinence",
          severity: "moderate",
          duration_days: 1,
          description: "Loss of bladder control during episode.",
        },
        {
          name: "oxygen desaturation",
          severity: "severe",
          duration_days: 1,
          description: "Transient SpO2 drop during ictal phase.",
        },
      ],
      vital_signs: { bp_systolic: 108, bp_diastolic: 61, heart_rate: 112, temperature: 36.8, spo2: 92 },
      imaging_studies: [],
      chief_complaint: "Three witnessed generalized tonic-clonic seizures within several hours",
      history_present_illness:
        "25-year-old female with prior childhood cranial radiation presents after three new-onset generalized tonic-clonic seizures lasting ~3 minutes each with incontinence, transient desaturation, and post-ictal confusion.",
    },
  },
  {
    case_id: "demo-006-parkinsons",
    short_label: "Early Parkinson's",
    category: "Movement Disorder",
    triage_hint: "emergency",
    case_name: "Early Parkinson's Disease — 70M",
    expected_diagnosis: "Early-Stage Parkinson's Disease",
    source: "PMC3002647 — Pharmacotherapy in Parkinson's disease (2010)",
    payload: {
      patient_info: {
        age: 70,
        gender: "male",
        medical_history: ["No significant prior neurological conditions"],
        current_medications: ["Levodopa", "Phenelzine"],
        allergies: [],
      },
      symptoms: [
        {
          name: "resting tremor",
          severity: "mild",
          duration_days: 365,
          description: "Asymmetric intermittent left-hand tremor worse at rest.",
        },
        {
          name: "bradykinesia",
          severity: "mild",
          duration_days: 365,
          description: "Noticeable slowing of fine motor tasks over 1 year.",
        },
        {
          name: "cogwheel rigidity",
          severity: "mild",
          duration_days: 365,
          description: "Mild asymmetric muscle stiffness on passive exam.",
        },
      ],
      vital_signs: { bp_systolic: 128, bp_diastolic: 82, heart_rate: 68, temperature: 37.0, spo2: 98 },
      imaging_studies: [],
      chief_complaint: "One-year history of intermittent left-hand tremor at rest and slowness",
      history_present_illness:
        "70-year-old male reports 12 months of mild resting tremor in the left hand that improves with voluntary movement, accompanied by asymmetric bradykinesia and cogwheel rigidity.",
    },
  },
];
