import { z } from "zod";

export const GenderSchema = z.enum(["male", "female", "other"]);
export type Gender = z.infer<typeof GenderSchema>;

export const SeveritySchema = z.enum(["mild", "moderate", "severe"]);
export type Severity = z.infer<typeof SeveritySchema>;

export const InteractionSeveritySchema = z.enum([
  "contraindicated",
  "severe",
  "moderate",
  "minor",
]);
export type InteractionSeverity = z.infer<typeof InteractionSeveritySchema>;

export const TriageLevelSchema = z.enum([
  "emergency",
  "urgent",
  "routine",
]);
export type TriageLevel = z.infer<typeof TriageLevelSchema>;

export const SymptomSchema = z.object({
  name: z.string().trim().min(1, "Symptom name is required").max(120),
  severity: SeveritySchema,
  duration_days: z.number().int().min(0).max(36500),
  description: z.string().max(500).optional().default(""),
});
export type Symptom = z.infer<typeof SymptomSchema>;

export const VitalSignsSchema = z.object({
  bp_systolic: z.number().min(40).max(300).nullable().optional(),
  bp_diastolic: z.number().min(20).max(200).nullable().optional(),
  heart_rate: z.number().min(20).max(260).nullable().optional(),
  temperature: z.number().min(30).max(44).nullable().optional(),
  spo2: z.number().min(40).max(100).nullable().optional(),
});
export type VitalSigns = z.infer<typeof VitalSignsSchema>;

export const PatientInfoSchema = z.object({
  age: z.number().int().min(0, "Age must be >= 0").max(120, "Age must be <= 120"),
  gender: GenderSchema,
  medical_history: z.array(z.string().max(200)).max(50).default([]),
  current_medications: z.array(z.string().max(120)).max(50).default([]),
  allergies: z.array(z.string().max(120)).max(50).default([]),
});
export type PatientInfo = z.infer<typeof PatientInfoSchema>;

export const DiagnosisRequestSchema = z.object({
  patient_info: PatientInfoSchema,
  symptoms: z
    .array(SymptomSchema)
    .min(1, "At least one symptom is required")
    .max(25, "Maximum 25 symptoms per assessment"),
  vital_signs: VitalSignsSchema.default({}),
  imaging_studies: z.array(z.string().max(200)).max(20).default([]),
  chief_complaint: z
    .string()
    .trim()
    .min(3, "Chief complaint must be at least 3 characters")
    .max(500),
  history_present_illness: z
    .string()
    .trim()
    .min(5, "History of present illness must be at least 5 characters")
    .max(2500),
});
export type DiagnosisRequest = z.infer<typeof DiagnosisRequestSchema>;

export interface DifferentialDiagnosis {
  condition: string;
  icd10: string;
  confidence: number; // Strictly capped at 0.85 to enforce clinical validation
  reasoning: string;
  matched_evidence: string[];
  suggested_workup: string[];
}

export interface DrugInteractionResult {
  id: string;
  drug1: string;
  drug2: string;
  matched_input: [string, string];
  severity: InteractionSeverity;
  description: string;
  mechanism: string;
  plain_explanation: string;
  clinical_effects: string[];
  recommendations: string[];
  references: string;
}

export interface SecurityDetection {
  layer_id: number;
  layer_name: string;
  category: string;
  severity: "high" | "medium";
  matched_text: string;
  explanation: string;
}

export interface SecurityScanResult {
  original_length: number;
  sanitized_text: string;
  is_flagged: boolean;
  risk_level: "safe" | "medium" | "high";
  detections: SecurityDetection[];
}

export interface RedFlagAlert {
  code: string;
  title: string;
  severity: "critical" | "warning";
  detail: string;
  action: string;
}

export interface DiagnosisResponse {
  case_id: string;
  timestamp: string;
  engine: "deterministic-clinical-v2" | "gemini-enhanced-v2";
  ai_notice?: string;
  triage_level: TriageLevel;
  confidence: number; // Weighted score, strictly capped at 0.85
  confidence_cap_applied: boolean;
  red_flags: RedFlagAlert[];
  diagnosis: DifferentialDiagnosis[];
  drug_interactions: DrugInteractionResult[];
  recommendations: string[];
  risk_factors: string[];
  next_steps: string[];
  security_report: {
    inputs_scanned: number;
    flagged_attempts: number;
    detections: SecurityDetection[];
  };
  cache_meta: {
    hit: boolean;
    key: string;
    latency_ms: number;
    ttl_seconds: number;
  };
  disclaimer: string;
}

export interface DemoCase {
  case_id: string;
  short_label: string;
  category: string;
  triage_hint: TriageLevel;
  case_name: string;
  expected_diagnosis: string;
  source: string;
  payload: DiagnosisRequest;
}

export interface StoredCase {
  case_id: string;
  created_at: string;
  label: string;
  patient_age: number;
  patient_gender: Gender;
  chief_complaint: string;
  top_condition: string;
  icd10: string;
  confidence: number;
  triage_level: TriageLevel;
  interaction_count: number;
  cache_hit: boolean;
  latency_ms: number;
  request: DiagnosisRequest;
  response: DiagnosisResponse;
}

export interface CacheStats {
  entries: number;
  max_entries: number;
  hits: number;
  misses: number;
  hit_rate_percent: number;
  ttl_seconds: number;
  estimated_cost_saved_usd: number;
  avg_hit_latency_ms: number;
  avg_miss_latency_ms: number;
}
