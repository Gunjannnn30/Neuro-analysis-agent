import type { DrugInteractionResult, InteractionSeverity } from "./types";

export interface DrugInteractionEntry {
  id: string;
  drug1: string;
  drug2: string;
  aliases1: string[];
  aliases2: string[];
  severity: InteractionSeverity;
  description: string;
  mechanism: string;
  plain_explanation: string;
  clinical_effects: string[];
  recommendations: string[];
  references: string;
}

/**
 * Evidence-based neurological drug interaction database (14 curated pairs).
 * Unlike naive exact-name lookups, every pair carries class-member aliases
 * (e.g., SSRIs -> sertraline/fluoxetine/paroxetine/escitalopram/citalopram)
 * so real clinical medication lists match reliably.
 *
 * Educational decision-support reference only — verify with Micromedex/Lexicomp.
 */
export const DRUG_INTERACTIONS: DrugInteractionEntry[] = [
  {
    id: "di-01",
    drug1: "Levodopa",
    drug2: "Non-selective MAO Inhibitors",
    aliases1: ["levodopa", "carbidopa-levodopa", "sinemet", "l-dopa"],
    aliases2: ["phenelzine", "tranylcypromine", "isocarboxazid", "mao inhibitor", "maoi"],
    severity: "contraindicated",
    description: "Risk of life-threatening hypertensive crisis; absolute contraindication.",
    mechanism:
      "Non-selective MAO inhibition prevents breakdown of dopamine/norepinephrine generated from levodopa, causing excessive catecholamine surge.",
    plain_explanation:
      "Both drugs raise stress-like brain chemicals. Taken together, blood pressure can spike dangerously high.",
    clinical_effects: [
      "Hypertensive crisis (BP > 180/120 mmHg, severe headache, chest pain)",
      "Risk of intracranial hemorrhage",
      "Tachycardia and cardiac arrhythmias",
      "Hyperpyrexia (dangerous fever)",
    ],
    recommendations: [
      "CONTRAINDICATED — do not co-administer.",
      "Allow at least a 14-day washout after stopping a non-selective MAO inhibitor before starting levodopa.",
      "MAO-B selective agents (selegiline, rasagiline) at therapeutic doses are generally compatible with levodopa.",
    ],
    references: "Parkinson's Disease Treatment Guidelines 2023; Br J Clin Pharmacol 1975",
  },
  {
    id: "di-02",
    drug1: "Ergotamines",
    drug2: "Triptans",
    aliases1: ["ergotamine", "dihydroergotamine", "dhe", "cafergot"],
    aliases2: ["sumatriptan", "rizatriptan", "eletriptan", "zolmitriptan", "almotriptan", "naratriptan"],
    severity: "contraindicated",
    description: "Additive prolonged vasospasm and ischemic risk; strict 24-hour washout required.",
    mechanism:
      "Both medication classes activate 5-HT1B/1D receptors to constrict cranial and systemic blood vessels, compounding vasoconstriction.",
    plain_explanation:
      "Both migraine medicines tighten blood vessels. Taking them within 24 hours can squeeze vessels too tightly and restrict blood flow.",
    clinical_effects: [
      "Prolonged arterial vasospasm",
      "Coronary ischemia or myocardial infarction",
      "Cerebral ischemia / stroke risk",
      "Cold, pale, painful extremities",
    ],
    recommendations: [
      "CONTRAINDICATED within 24 hours of each other.",
      "Wait a full 24 hours after an ergotamine before taking any triptan (and vice versa).",
      "Select one acute migraine class per attack; evaluate preventive therapy if attacks are frequent.",
    ],
    references: "Headache 2008;48:3-5; FDA Triptan Prescribing Information 2024",
  },
  {
    id: "di-03",
    drug1: "Warfarin",
    drug2: "Aspirin",
    aliases1: ["warfarin", "coumadin", "anticoagulant"],
    aliases2: ["aspirin", "acetylsalicylic acid", "asa"],
    severity: "severe",
    description: "Concurrent use markedly increases major bleeding risk.",
    mechanism:
      "Additive hemostatic suppression: warfarin depletes vitamin K-dependent clotting factors while aspirin irreversibly inhibits platelet aggregation.",
    plain_explanation:
      "Warfarin thins the blood and aspirin stops platelets from sticking together, doubling down on bleeding risk.",
    clinical_effects: [
      "Gastrointestinal or intracranial major bleeding",
      "Prolonged bleeding time",
      "Easy bruising and petechiae",
    ],
    recommendations: [
      "Co-prescribe only when specifically indicated (e.g., mechanical heart valve).",
      "Monitor INR closely and consider gastroprotection (PPI).",
      "Educate patient on bleeding warning signs (melena, severe headache, hematuria).",
    ],
    references: "Micromedex 2024; ACC/AHA Anticoagulation Guidelines",
  },
  {
    id: "di-04",
    drug1: "SSRIs",
    drug2: "Triptans",
    aliases1: ["sertraline", "fluoxetine", "paroxetine", "escitalopram", "citalopram", "ssri"],
    aliases2: ["sumatriptan", "rizatriptan", "eletriptan", "zolmitriptan", "triptan"],
    severity: "severe",
    description: "Potential risk of serotonin syndrome from additive serotonergic activity.",
    mechanism:
      "SSRIs inhibit serotonin reuptake while triptans act as 5-HT1B/1D agonists, increasing synaptic serotonin signaling.",
    plain_explanation:
      "Combining an antidepressant and a triptan migraine drug can occasionally overload serotonin levels, causing agitation, fever, or tremor.",
    clinical_effects: [
      "Serotonin syndrome: agitation, confusion, hyperthermia",
      "Autonomic instability: tachycardia, sweating, labile blood pressure",
      "Neuromuscular signs: tremor, hyperreflexia, clonus",
    ],
    recommendations: [
      "Use with caution; absolute risk is low but clinically serious.",
      "Initiate lowest effective triptan dose and observe for 2–4 hours after first dose.",
      "Counsel patient on warning symptoms and consider non-serotonergic alternatives if concerned.",
    ],
    references: "FDA Drug Safety Communication 2006; Neurology 2010;74:1358",
  },
  {
    id: "di-05",
    drug1: "Valproate / Valproic Acid",
    drug2: "Lamotrigine",
    aliases1: ["valproate", "valproic acid", "divalproex", "depakote", "sodium valproate"],
    aliases2: ["lamotrigine", "lamictal"],
    severity: "severe",
    description: "Valproate doubles lamotrigine plasma levels, sharply raising severe rash (SJS/TEN) risk.",
    mechanism:
      "Valproate inhibits hepatic UGT1A4 glucuronidation, the primary clearance pathway for lamotrigine, extending half-life ~2-fold.",
    plain_explanation:
      "Valproate slows down how fast the body clears lamotrigine, so levels build up and increase the chance of a dangerous skin reaction.",
    clinical_effects: [
      "~2× increase in serum lamotrigine concentration",
      "5–10× elevated risk of Stevens-Johnson syndrome (SJS) / TEN",
      "Toxicity: ataxia, diplopia, dizziness, nausea",
    ],
    recommendations: [
      "Halve the standard lamotrigine starting dose and slow the titration schedule.",
      "Monitor closely for any skin rash, especially during the first 8 weeks.",
      "Stop lamotrigine immediately at the first sign of an unexplained rash.",
    ],
    references: "Epilepsia 2009;50(Suppl 4):2-4; Lamotrigine Prescribing Information 2024",
  },
  {
    id: "di-06",
    drug1: "Gabapentinoids",
    drug2: "Opioids",
    aliases1: ["gabapentin", "pregabalin", "neurontin", "lyrica"],
    aliases2: ["morphine", "oxycodone", "hydrocodone", "fentanyl", "hydromorphone", "codeine", "opioid"],
    severity: "severe",
    description: "Additive CNS and respiratory depression risk.",
    mechanism:
      "Dual central depression via voltage-gated calcium channel modulation (gabapentinoids) and μ-opioid receptor agonism (opioids).",
    plain_explanation:
      "Both medicines slow down brain and breathing signals; together they can cause heavy drowsiness or dangerously slow breathing.",
    clinical_effects: [
      "Severe sedation and somnolence",
      "Dose-dependent respiratory depression",
      "Elevated fall risk (especially in older adults)",
      "Increased risk of overdose events",
    ],
    recommendations: [
      "Use lowest effective doses and titrate slowly with close monitoring.",
      "Avoid in patients with COPD or untreated sleep apnea where feasible.",
      "Consider prescribing rescue naloxone and reviewing ongoing need regularly.",
    ],
    references: "FDA Drug Safety Communication 2019; Br J Clin Pharmacol 2019;85:291",
  },
  {
    id: "di-07",
    drug1: "Tricyclic Antidepressants (TCAs)",
    drug2: "Tramadol",
    aliases1: ["amitriptyline", "nortriptyline", "desipramine", "imipramine", "tca"],
    aliases2: ["tramadol", "ultram"],
    severity: "severe",
    description: "Increases seizure susceptibility and serotonin syndrome risk.",
    mechanism:
      "Both TCAs and tramadol lower the seizure threshold and inhibit serotonin/norepinephrine reuptake simultaneously.",
    plain_explanation:
      "Taken together, this antidepressant and pain reliever raise the risk of seizures and serotonin overload.",
    clinical_effects: [
      "Lowered seizure threshold (increased seizure risk)",
      "Serotonin syndrome",
      "Additive anticholinergic effects: confusion, dry mouth, urinary retention",
    ],
    recommendations: [
      "Avoid combination when non-tramadol analgesic alternatives are suitable.",
      "Screen for prior seizure history, head trauma, or CNS infection.",
      "Educate patient on seizure and serotonin syndrome warning signs.",
    ],
    references: "Seizure 2005;14:129; Psychosomatics 2010;51:239",
  },
  {
    id: "di-08",
    drug1: "Carbamazepine",
    drug2: "Oral Contraceptives",
    aliases1: ["carbamazepine", "tegretol", "oxcarbazepine"],
    aliases2: ["ethinyl estradiol", "levonorgestrel", "oral contraceptive", "birth control pill", "estrogen"],
    severity: "moderate",
    description: "Enzyme induction lowers hormonal contraceptive efficacy.",
    mechanism:
      "Carbamazepine strongly induces hepatic CYP3A4, accelerating clearance of estrogen and progestin hormones.",
    plain_explanation:
      "Carbamazepine speeds up the liver so birth-control hormones leave the body too quickly, making them less effective.",
    clinical_effects: [
      "Reduced contraceptive reliability & risk of unintended pregnancy",
      "Breakthrough bleeding and irregular cycles",
    ],
    recommendations: [
      "Recommend non-enzyme-affected contraception (copper/LNG IUD or backup barrier method).",
      "Consider non-enzyme-inducing antiseizure alternatives (e.g., levetiracetam, lamotrigine).",
    ],
    references: "Epilepsia 2006;47(Suppl 1):33-34; Contraception 2012;86:325",
  },
  {
    id: "di-09",
    drug1: "Phenytoin",
    drug2: "Warfarin",
    aliases1: ["phenytoin", "dilantin"],
    aliases2: ["warfarin", "coumadin"],
    severity: "moderate",
    description: "Complex bidirectional interaction destabilizing INR and phenytoin levels.",
    mechanism:
      "Phenytoin initially induces warfarin metabolism, competes for albumin binding, and is inhibited by warfarin via CYP2C9.",
    plain_explanation:
      "These two drugs pull blood-clotting tests up and down unpredictably, requiring frequent lab checks.",
    clinical_effects: [
      "Fluctuating INR (early drop, later spike)",
      "Unpredictable bleeding or clotting risk",
      "Potential phenytoin toxicity (ataxia, nystagmus, confusion)",
    ],
    recommendations: [
      "Check INR twice weekly for the first month after starting/stopping, then weekly.",
      "Monitor serum phenytoin levels if warfarin dose changes.",
      "Consider levetiracetam as a non-interacting antiseizure alternative.",
    ],
    references: "Clin Pharmacokinet 1984;9:309; Thromb Haemost 2003;90:998",
  },
  {
    id: "di-10",
    drug1: "Propranolol",
    drug2: "Rizatriptan",
    aliases1: ["propranolol", "inderal"],
    aliases2: ["rizatriptan", "maxalt"],
    severity: "moderate",
    description: "Propranolol raises rizatriptan exposure by approximately 70%.",
    mechanism:
      "Propranolol inhibits MAO-A-mediated first-pass clearance of rizatriptan, increasing systemic AUC.",
    plain_explanation:
      "Propranolol slows down rizatriptan breakdown, making each tablet act stronger than expected.",
    clinical_effects: [
      "~70% higher rizatriptan plasma AUC",
      "Enhanced dizziness, somnolence, fatigue, or chest tightness",
    ],
    recommendations: [
      "Reduce rizatriptan dose to 5 mg (max 10 mg in 24 hours) during propranolol co-therapy.",
      "Alternative: sumatriptan is not significantly affected by propranolol.",
    ],
    references: "J Clin Pharmacol 1999;39:192; Rizatriptan Prescribing Information 2024",
  },
  {
    id: "di-11",
    drug1: "Topiramate",
    drug2: "Carbonic Anhydrase Inhibitors",
    aliases1: ["topiramate", "topamax"],
    aliases2: ["acetazolamide", "zonisamide", "diamox", "methazolamide"],
    severity: "moderate",
    description: "Elevated risk of metabolic acidosis and kidney stones.",
    mechanism:
      "Dual inhibition of renal carbonic anhydrase accelerates bicarbonate loss and alkalinizes urine.",
    plain_explanation:
      "Both medicines change kidney acid balance in the same direction, which can cause kidney stones and fatigue.",
    clinical_effects: [
      "Metabolic acidosis (serum bicarbonate < 17 mEq/L)",
      "2–4× higher risk of nephrolithiasis (kidney stones)",
      "Hypercalciuria and chronic bone loss risk",
    ],
    recommendations: [
      "Avoid combination when alternatives are available.",
      "Maintain hydration (2–3 L/day) and check serum bicarbonate every 3–6 months.",
    ],
    references: "Epilepsia 2000;41(Suppl 1):S61; Kidney Int 2006;70:1937",
  },
  {
    id: "di-12",
    drug1: "Lithium",
    drug2: "NSAIDs",
    aliases1: ["lithium", "lithobid"],
    aliases2: ["ibuprofen", "naproxen", "indomethacin", "diclofenac", "ketorolac", "nsaid"],
    severity: "moderate",
    description: "NSAIDs impair renal clearance of lithium, risking lithium toxicity.",
    mechanism:
      "Prostaglandin inhibition reduces renal blood flow and GFR, decreasing tubular excretion of lithium by 20–60%.",
    plain_explanation:
      "Over-the-counter anti-inflammatory painkillers slow the kidneys from flushing out lithium, causing levels to climb.",
    clinical_effects: [
      "Lithium toxicity: coarse tremor, confusion, ataxia, slurred speech",
      "GI symptoms: nausea, vomiting, diarrhea",
      "Severe cases: seizures, arrhythmias, renal injury",
    ],
    recommendations: [
      "Prefer acetaminophen (paracetamol) for routine pain/fever.",
      "If an NSAID is unavoidable, monitor serum lithium levels weekly and assess renal function.",
    ],
    references: "J Clin Psychiatry 2002;63:1134; Am J Psychiatry 1998;155:1465",
  },
  {
    id: "di-13",
    drug1: "Metoclopramide",
    drug2: "Antipsychotics",
    aliases1: ["metoclopramide", "reglan"],
    aliases2: ["haloperidol", "risperidone", "olanzapine", "quetiapine", "chlorpromazine", "antipsychotic"],
    severity: "moderate",
    description: "Additive dopamine D2 blockade raises extrapyramidal symptom (EPS) risk.",
    mechanism:
      "Both agents antagonize nigrostriatal D2 receptors, increasing motor side-effect liability.",
    plain_explanation:
      "This anti-nausea drug and antipsychotic both block dopamine, which can trigger muscle stiffness or involuntary movements.",
    clinical_effects: [
      "Extrapyramidal symptoms: acute dystonia, akathisia, parkinsonism",
      "Tardive dyskinesia risk with prolonged use",
      "Rare neuroleptic malignant syndrome (NMS)",
    ],
    recommendations: [
      "Consider ondansetron (non-dopaminergic) as a safer anti-emetic alternative.",
      "If co-administered, use lowest dose for shortest duration and monitor for movement symptoms.",
    ],
    references: "Drug Saf 2004;27:1043; Mov Disord 2013;28:863",
  },
  {
    id: "di-14",
    drug1: "Phenytoin",
    drug2: "Carbamazepine",
    aliases1: ["phenytoin", "dilantin"],
    aliases2: ["carbamazepine", "tegretol"],
    severity: "moderate",
    description: "Mutual hepatic enzyme induction alters blood levels of both drugs.",
    mechanism:
      "Both induce and are cleared by CYP3A4/CYP2C enzymes, creating variable plasma exposure and toxic metabolite buildup.",
    plain_explanation:
      "Each seizure medicine speeds up the liver's cleanup of the other, risking breakthrough seizures or unpredictable side effects.",
    clinical_effects: [
      "20–50% drop in serum phenytoin levels (variable carbamazepine shifts)",
      "Breakthrough seizure risk",
      "Carbamazepine-10,11-epoxide metabolite accumulation",
    ],
    recommendations: [
      "Perform therapeutic drug monitoring every 2–4 weeks during titration.",
      "Consider non-interacting antiseizure therapy (levetiracetam, lacosamide).",
    ],
    references: "Ther Drug Monit 1986;8:387; Epilepsy Res 1996;26:151",
  },
];

const SEVERITY_RANK: Record<InteractionSeverity, number> = {
  contraindicated: 0,
  severe: 1,
  moderate: 2,
  minor: 3,
};

function matchesAlias(input: string, aliases: string[]): boolean {
  const norm = input.toLowerCase().trim();
  if (!norm) return false;
  return aliases.some(
    (alias) => norm === alias || norm.includes(alias) || (norm.length >= 5 && alias.includes(norm))
  );
}

/**
 * Checks every unique pair of medications against the 14 curated interaction entries
 * with drug-class alias resolution, returning matches sorted by clinical severity.
 */
export function checkDrugInteractions(medications: string[]): DrugInteractionResult[] {
  const cleaned = Array.from(
    new Set(
      medications
        .map((m) => m.trim())
        .filter((m) => m.length >= 2)
    )
  );
  if (cleaned.length < 2) return [];

  const found = new Map<string, DrugInteractionResult>();

  for (let i = 0; i < cleaned.length; i++) {
    for (let j = i + 1; j < cleaned.length; j++) {
      const a = cleaned[i];
      const b = cleaned[j];

      for (const entry of DRUG_INTERACTIONS) {
        if (found.has(entry.id)) continue;

        const direct = matchesAlias(a, entry.aliases1) && matchesAlias(b, entry.aliases2);
        const reverse = matchesAlias(a, entry.aliases2) && matchesAlias(b, entry.aliases1);

        if (direct || reverse) {
          found.set(entry.id, {
            id: entry.id,
            drug1: entry.drug1,
            drug2: entry.drug2,
            matched_input: direct ? [a, b] : [b, a],
            severity: entry.severity,
            description: entry.description,
            mechanism: entry.mechanism,
            plain_explanation: entry.plain_explanation,
            clinical_effects: entry.clinical_effects,
            recommendations: entry.recommendations,
            references: entry.references,
          });
        }
      }
    }
  }

  return Array.from(found.values()).sort(
    (a, b) => SEVERITY_RANK[a.severity] - SEVERITY_RANK[b.severity]
  );
}

export const FORMULARY_SUGGESTIONS: string[] = [
  "Warfarin",
  "Aspirin",
  "Levodopa",
  "Phenelzine",
  "Tranylcypromine",
  "Sertraline",
  "Fluoxetine",
  "Sumatriptan",
  "Rizatriptan",
  "Ergotamine",
  "Valproate",
  "Lamotrigine",
  "Carbamazepine",
  "Ethinyl Estradiol",
  "Phenytoin",
  "Propranolol",
  "Topiramate",
  "Acetazolamide",
  "Zonisamide",
  "Lithium",
  "Ibuprofen",
  "Naproxen",
  "Gabapentin",
  "Pregabalin",
  "Morphine",
  "Oxycodone",
  "Metoclopramide",
  "Haloperidol",
  "Risperidone",
  "Amitriptyline",
  "Tramadol",
  "Levetiracetam",
  "Amlodipine",
];

export const DRUG_CHECK_PRESETS = [
  {
    label: "Levodopa + Phenelzine",
    severity: "contraindicated" as const,
    meds: ["Levodopa", "Phenelzine"],
  },
  {
    label: "Ergotamine + Sumatriptan",
    severity: "contraindicated" as const,
    meds: ["Ergotamine", "Sumatriptan"],
  },
  {
    label: "Warfarin + Aspirin",
    severity: "severe" as const,
    meds: ["Warfarin", "Aspirin"],
  },
  {
    label: "Fluoxetine (SSRI) + Rizatriptan",
    severity: "severe" as const,
    meds: ["Fluoxetine", "Rizatriptan"],
  },
  {
    label: "Valproate + Lamotrigine",
    severity: "severe" as const,
    meds: ["Valproate", "Lamotrigine"],
  },
  {
    label: "Polypharmacy (5 drugs)",
    severity: "severe" as const,
    meds: ["Gabapentin", "Oxycodone", "Warfarin", "Phenytoin", "Ibuprofen"],
  },
];

export const TREATMENT_GUIDELINES: Record<string, string[]> = {
  stroke: [
    "Activate emergency stroke protocol; obtain immediate non-contrast head CT to exclude hemorrhage.",
    "Evaluate eligibility for IV thrombolysis (alteplase/tenecteplase) within the 4.5-hour window.",
    "Screen for large-vessel occlusion (CTA) for mechanical thrombectomy up to 24 hours.",
    "Initiate antiplatelet therapy within 24–48 hours once hemorrhage is excluded (unless thrombolyzed).",
    "Manage BP per acute ischemic stroke guidelines and admit to a dedicated stroke unit.",
  ],
  "hemiplegic migraine": [
    "Exclude stroke/TIA and seizure first via urgent diffusion-weighted MRI and vascular imaging.",
    "Avoid vasoconstrictive acute therapies (triptans and ergotamines) due to historical ischemia concerns.",
    "Consider preventive agents (verapamil, flunarizine, acetazolamide, or topiramate) under specialist care.",
    "Evaluate genetic testing (CACNA1A, ATP1A2, SCN1A) when family history is suggestive.",
  ],
  migraine: [
    "Consider triptans (if no vascular contraindication) or NSAIDs/gepants for acute attacks.",
    "Evaluate preventive therapy if ≥4 headache days/month (propranolol, topiramate, CGRP mAbs).",
    "Screen for medication-overuse headache and counsel on sleep, hydration, and trigger diaries.",
  ],
  epilepsy: [
    "Ensure ABCs (airway, breathing, oxygenation) immediately and rule out status epilepticus.",
    "Order EEG within 24–48 hours and epilepsy-protocol brain MRI for first unprovoked seizure.",
    "Check serum glucose, electrolytes, toxicology, and infection screen for reversible triggers.",
    "Discuss antiseizure therapy (levetiracetam, lamotrigine, valproate) and local driving safety laws.",
  ],
  "multiple sclerosis": [
    "Obtain contrast-enhanced MRI of brain and cervical/thoracic spine to assess dissemination in space/time.",
    "Consider CSF oligoclonal band testing and visual evoked potentials to support diagnosis.",
    "Manage acute disabling relapses with high-dose IV methylprednisolone per neurology guidance.",
    "Review long-term disease-modifying therapy (DMT) options and screen for heat sensitivity / fatigue.",
  ],
  parkinson: [
    "Evaluate response to a levodopa/carbidopa trial or consider DaTscan if diagnosis is uncertain.",
    "Discuss MAO-B inhibitors (rasagiline, selegiline) for early mild motor symptoms.",
    "Refer for physical therapy, gait/balance training, and occupational therapy early.",
    "Screen non-motor features (sleep, mood, autonomic symptoms, constipation).",
  ],
  alzheimer: [
    "Perform standardized cognitive screening (MoCA / MMSE) and establish functional baseline.",
    "Rule out reversible causes: B12/folate deficiency, hypothyroidism, depression, normal-pressure hydrocephalus.",
    "Evaluate cholinesterase inhibitors (donepezil, rivastigmine) for mild–moderate cognitive decline.",
    "Provide caregiver safety counseling and address modifiable vascular risk factors.",
  ],
  neuropathic: [
    "First-line pharmacotherapy: gabapentinoids (gabapentin/pregabalin), duloxetine, or low-dose TCAs.",
    "Screen underlying causes: HbA1c/diabetes, vitamin B12, renal/hepatic labs, toxic exposures.",
    "Combine topical agents (lidocaine/capsaicin) and physical therapy for localized neuropathic pain.",
  ],
};

export function getInteractionStats() {
  return {
    total: DRUG_INTERACTIONS.length,
    contraindicated: DRUG_INTERACTIONS.filter((d) => d.severity === "contraindicated").length,
    severe: DRUG_INTERACTIONS.filter((d) => d.severity === "severe").length,
    moderate: DRUG_INTERACTIONS.filter((d) => d.severity === "moderate").length,
    minor: DRUG_INTERACTIONS.filter((d) => d.severity === "minor").length,
  };
}
