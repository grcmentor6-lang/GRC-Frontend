// GENERATED from public/desk/sample.json for the landing page (the file itself is served to enrolled learners only).
// landing-data.test.ts fails if any value here drifts from the course content. Regenerate, do not edit by hand.

/** Task steps in each of the programme's weeks, week 1 first. */
export const WEEK_STEPS = [20, 13, 16, 22, 19, 19, 19, 21, 20, 22, 13, 12];
export const WEEK_THEMES = ["Foundation I: ISO/IEC 27001, the ISMS cycle and the organisation's context", "Foundation II: Scope, processes and the baseline gap", "Leadership, policy and roles (Clause 5)", "Risk assessment and assets (Clauses 6.1.1, 6.1.2, 8.2)", "Risk treatment, SoA and objectives (Clauses 6.1.3, 6.2, 6.3, 8.3)", "Support: competence, awareness, communication and documents (Clause 7)", "Organizational controls I: access, identity and suppliers", "Organizational controls II: incidents, continuity, legal and privacy", "Physical controls and technological controls I", "Technological controls II: configuration, network, crypto, development and change (Clause 8.1)", "Performance evaluation: measurement, internal audit and maturity review (Clauses 9.1, 9.2)", "Management review, improvement and certification readiness (Clauses 9.3, 10)"];
export const TOTAL_STEPS = 216;
export const TOTAL_TASKS = 25;

/** One real step, shown in four parts by the landing page's story: F1.1 step 2. Never its answer. */
export const STORY = {
  task: "F1.1",
  taskTitle: "Onboarding to the ISMS implementation programme",
  owner: "Cybersecurity Program Manager",
  step: 2,
  steps: 6,
  question: "A colleague asks for your login so they can finish a step for you while you are offline. What do you do?",
  options: ["Share it but change the password later", "Share it just for today", "Refuse and tell the programme office with \"Report a problem\""],
  doc: "SITL-POL-024",
  docTitle: "Mentorship Programme Conduct and Data Policy",
  docSection: "3.1",
  artefact: "ADM-UND",
  keyResult: "KR2: Undertaking signed and 4 data rules ticked; both conduct decisions correct",
};

/** The task the page's sheets are drawn from: what it has you read, then its first eight steps. */
export const FLOW = {
  task: "T4.1",
  steps: 11,
  reading: ["SITL-POL-002", "SITL-ERM-001", "SITL-STD-001", "SITL-POL-004", "SITL-TSA-16 Asset_System_Map sheet", "Dataset SPR-02", "Lead Implementer task library", "Maturity Model, Levels 1–4"],
  work: [[1, "Activity", "Fill the risk assessment method card"], [2, "Decision", "What must the risk assessment process produce"], [3, "Decision", "Who must be identified for each risk"], [4, "Activity", "Open the control implementation tracker and the LI tasks of this sprint"], [5, "Decision, per row", "implementation status of each sprint control"], [6, "Decision, per row", "maturity level of each sprint control"], [7, "Activity", "Build the full evidence pack for the deep-dive controls A.5.9, A.5.12"], [8, "Activity", "Record the first evidence item for the other sprint controls"]] as [number, string, string][],
};
