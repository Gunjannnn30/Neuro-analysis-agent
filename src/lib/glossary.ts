export interface GlossaryEntry {
  term: string;
  category: "Symptoms & Care" | "Medicines" | "App Safety";
  short: string;
  detail: string;
}

export const GLOSSARY_ENTRIES: GlossaryEntry[] = [
  {
    term: "Possible causes (differential diagnosis / DDx)",
    category: "Symptoms & Care",
    short: "A shortlist of conditions that could explain the symptoms.",
    detail:
      "Doctors compare several possibilities side by side and rule out the most serious ones first.",
  },
  {
    term: "Urgency level (triage)",
    category: "Symptoms & Care",
    short: "Emergency, Urgent, or Routine.",
    detail:
      "Shows whether symptoms look like an immediate emergency, need a prompt doctor visit, or look routine.",
  },
  {
    term: "Confidence limit (85%)",
    category: "App Safety",
    short: "Scores never go above 85%.",
    detail:
      "Typing symptoms cannot replace an exam, lab tests, or brain scans, so the app never claims certainty.",
  },
  {
    term: "Rule-based analysis",
    category: "App Safety",
    short: "Built-in symptom scoring that works without any AI key.",
    detail:
      "Matches typed symptoms and history against written rules so you always get consistent results.",
  },
  {
    term: "AI enhancement (optional)",
    category: "App Safety",
    short: "Lets you optionally use your own Google Gemini key.",
    detail:
      "When turned on, entered case text is sent to Google Gemini. Safety limits (85% cap and emergency alerts) still apply.",
  },
  {
    term: "FAST warning signs",
    category: "Symptoms & Care",
    short: "Face drooping, Arm weakness, Speech trouble, Time to get help.",
    detail:
      "These are sudden stroke warning signs — call emergency services right away.",
  },
  {
    term: "Medical code (ICD-10)",
    category: "Symptoms & Care",
    short: "Standard short code for a condition (for example, I63.9).",
    detail:
      "Doctors and hospitals use these shared codes to label conditions consistently.",
  },
  {
    term: "Medicine conflict (interaction)",
    category: "Medicines",
    short: "When two medicines change how each other works.",
    detail:
      "“Do not combine” means avoid together; “Serious risk” needs close medical attention; “Use with caution” may need dose changes or monitoring.",
  },
  {
    term: "Image quality check (imaging QA)",
    category: "App Safety",
    short: "Checks brightness, contrast, sharpness, and left-right balance.",
    detail:
      "Runs on PNG/JPEG/WebP files inside your browser. It cannot read MRI/CT scans or detect disease.",
  },
  {
    term: "Temporary memory (cache)",
    category: "App Safety",
    short: "Short-term memory that speeds up repeated identical checks.",
    detail:
      "Saved for up to 1 hour on the server; personal AI-key runs are never stored there.",
  },
  {
    term: "Input safety check",
    category: "App Safety",
    short: "Removes unsafe commands or web scripts before analysis.",
    detail:
      "Protects the app if someone pastes hidden instructions (prompt injection) or HTML code into a text box.",
  },
  {
    term: "API sign-in token (JWT)",
    category: "App Safety",
    short: "A signed digital pass used by developers calling the API.",
    detail:
      "Regular visitors do not need one. The server checks the signature and expiration date before accepting it.",
  },
];
