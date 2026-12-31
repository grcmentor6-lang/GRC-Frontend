import type { Desk } from "./model";
import { stepKey, type Progress } from "./progress";
import { REGISTERS } from "./registers";
import { RATINGS, STATUSES, WAITING, actions, clauseBars, controlRow, controls, risks, riskRow, table, toneOf, type DashDef, type Part, type Row, type Tone } from "./dash";

/**
 * What each step changes on a dashboard, before and after (owner, 30 Dec 2026; research and the step map in
 * docs/dash-effects/). A **gauge** is one split of a fixed set of rows; a step in EFFECTS moves one gauge.
 * Before = the learner's work with this step and everything after it taken out (`asOf`); after = with it. Both are
 * counted from the learner's own cells, so neither can show an answer the learner has not given.
 */
export type DashId = DashDef["id"];
export interface Gauge { dash: DashId; title: string; unit: [string, string]; /** What the step panel and the dashboard say of it. */ note: string; parts: (desk: Desk, p: Progress) => Part[]; /** Already drawn by the dashboard's own charts: not repeated as a panel there. */ drawn?: boolean }
/** A row whose cell is still empty. */
export const EMPTY = "Not filled in yet";

type Cell = ReturnType<typeof table>[number];
/** Neutral categories: no value is better than another, so none wears a status colour. */
const PLAIN: Tone[] = ["l1", "l2", "l3", "l4", "none"];
/** A split in a fixed order. `names`: every value a cell can take, so a cell holding anything else (blank, "Decided in step 4") counts as empty. */
function split(rows: Row[], names: [string, Tone][], empty = EMPTY): Part[] {
  const known = new Map(names);
  return [...names, [empty, "todo"] as [string, Tone]].map(([name, tone]) => ({ name, tone, rows: rows.filter((r) => (known.has(r.status) ? r.status : empty) === name).map((r) => ({ ...r, tone })) })).filter((x) => x.rows.length);
}
/** `own` off: the worked row is one of the office's too, and the dashboard counts it (VUL-0007, T10.1's first setting). */
/** A register column, split. `as`: what a cell says, in the words the chart uses. */
const col = (key: string, ci: number, id: number, title: number, names: [string, Tone][], as: (v: string) => string = (v) => v, only: (x: Cell) => boolean = () => true, own = true) => (desk: Desk, p: Progress) =>
  split(table(desk, p, key, own).filter(only).map((x) => ({ id: x.at(id), title: id === title ? "" : x.at(title), status: as(x.at(ci)), tone: "none", held: x.held })), names);
/** Is it filled at all: for text, dates and names, where the value itself is nobody's to compare. */
const filled = (key: string, cis: number[], id: number, title: number, done: string, only: (x: Cell) => boolean = () => true) => (desk: Desk, p: Progress) =>
  split(table(desk, p, key, true).filter(only).map((x) => ({ id: x.at(id), title: id === title ? "" : x.at(title), status: cis.every((c) => x.at(c)) ? done : "", tone: "none", held: x.held })), [[done, "good"]]);
const tones = (names: string[]): [string, Tone][] => names.map((n) => [n, toneOf(n)]);
const plain = (names: string[]): [string, Tone][] => names.map((n, i) => [n, PLAIN[i % PLAIN.length]]);
const head = (v: string) => v.split(/[:(—]/)[0].trim();

const LEVELS = ["Level 1", "Level 2", "Level 3", "Level 4"];
const ANNEX: [string, string] = ["control", "controls"];
const RISKS: [string, string] = ["risk", "risks"];
const rated = (when: "before" | "after") => (desk: Desk, p: Progress): Part[] => {
  const rows = risks(desk, p, when).map((r) => riskRow(r, when));
  // The learner's own risks join as they are scored; until then the register says how many are still to come.
  const left = REGISTERS["T4.2 RR"].rows.length - rows.filter((r) => r.mine).length;
  return split([...rows, ...Array.from({ length: left }, (_, i): Row => ({ id: `${i}`, title: "", status: "", tone: "todo", held: "T4.2" }))], tones(RATINGS), "Yours, not scored yet");
};

export const GAUGES = {
  "controls-status": { dash: "controls", drawn: true, title: "Controls by status", unit: ANNEX, note: "All 93 controls of Annex A.", parts: (d, p) => split(controls(d, p).map(controlRow), tones(STATUSES), WAITING) },
  "controls-level": { dash: "controls", drawn: true, title: "Controls by maturity level", unit: ANNEX, note: "Level 1 is the least mature.", parts: (d, p) => split(controls(d, p).map((c) => ({ ...controlRow(c), status: c.level })), [...tones(LEVELS), ["Not applicable", "none"]], WAITING) },
  "controls-evidence": { dash: "controls", drawn: true, title: "Controls with evidence", unit: ANNEX, note: "Whether a file proves the control works.", parts: (d, p) => split(controls(d, p).map((c) => ({ ...controlRow(c), status: !c.evidence ? "" : /^None\b/.test(c.evidence) ? "No evidence" : "With evidence" })), [["With evidence", "good"], ["No evidence", "bad"]], WAITING) },
  "soa-applicable": { dash: "controls", title: "Controls the office needs", unit: ANNEX, note: "Which Annex A controls apply, from the Statement of Applicability.", parts: col("T5.2", 4, 1, 2, [["Applicable", "l3"], ["Not applicable", "none"]]) },
  "soa-source": { dash: "controls", title: "Why each control is needed", unit: ANNEX, note: "The source recorded for each control in the Statement of Applicability.", parts: col("T5.2", 5, 1, 2, plain(["Risk", "Legal requirement", "Contractual requirement", "Business need", "Not applicable"]), (v) => (/^None/.test(v) ? "Not applicable" : v)) },

  "clause-status": { dash: "clauses", drawn: true, title: "Clause requirements by status", unit: ["requirement", "requirements"], note: "The 25 requirements of clauses 4 to 10.", parts: (d, p) => split(clauseBars(d, p).status.flatMap((b) => b.parts.flatMap((x) => x.rows)), tones(["Fully met", "Partially met", "Not met"])) },
  "clause-level": { dash: "clauses", drawn: true, title: "Clause requirements by maturity level", unit: ["requirement", "requirements"], note: "Level 1 is the least mature.", parts: (d, p) => split(table(d, p, "F2.2").map((x) => ({ id: x.at(0).split(" ")[0], title: x.at(0).split(" ").slice(1).join(" "), status: x.at(4).slice(0, 7), tone: "none", held: x.held })), tones(LEVELS)) },
  "clause-plan": { dash: "clauses", title: "The three gaps to close first", unit: ["gap", "gaps"], note: "Each needs an owner and a date.", parts: filled("F2.2 PLAN", [1, 2, 3], 1, 2, "With an owner and a date") },

  "risk-before": { dash: "risk", drawn: true, title: "Risks before treatment", unit: RISKS, note: "The office's register, with your three risks.", parts: rated("before") },
  "risk-after": { dash: "risk", drawn: true, title: "Risks after the controls that work", unit: RISKS, note: "The same risks, once working controls are counted.", parts: rated("after") },
  "risk-option": { dash: "risk", title: "What happens to your three risks", unit: RISKS, note: "The treatment option chosen for each.", parts: col("T5.1", 4, 1, 2, plain(["Modify (reduce)", "Avoid", "Retain (accept)", "Share"])) },
  "risk-dates": { dash: "risk", title: "Treatments with a date", unit: RISKS, note: "A due date, or the record that the risk is accepted.", parts: col("T5.1", 8, 1, 2, [["With a due date", "good"], ["Accepted, no due date", "none"]], (v) => (/^None/.test(v) ? "Accepted, no due date" : v ? "With a due date" : "")) },

  "policy-items": { dash: "policies", title: "What the security policy covers", unit: ["item", "items"], note: "The seven items Clause 5.2 asks the policy for.", parts: col("T3.1", 1, 0, 3, tones(["Found", "Gap"])) },
  "policy-status": { dash: "policies", title: "Topic policies by review status", unit: ["policy", "policies"], note: "Twelve topics ISO/IEC 27002 expects a policy for.", parts: col("T3.1 SET", 5, 1, 0, [["Current", "good"], ["Overdue", "high"], ["Missing", "bad"]]) },
  "documents-kind": { dash: "policies", title: "Documents and records", unit: ["item", "items"], note: "A document is kept up to date. A record is kept as proof.", parts: col("T6.2", 4, 0, 1, plain(["Maintained, a document", "Retained, a record"]), (v) => (/^Maintained/.test(v) ? "Maintained, a document" : /^Retained/.test(v) ? "Retained, a record" : "")) },

  "process-owner": { dash: "people", title: "Security processes with an owner", unit: ["process", "processes"], note: "The ten processes that run the security programme.", parts: filled("F2.1 PROC", [2], 0, 1, "With an owner") },
  "process-raci": { dash: "people", title: "Processes with clear roles", unit: ["process", "processes"], note: "One role does the work, one role answers for it.", parts: filled("T3.2", [2, 3], 0, 1, "Responsible and Accountable named") },
  "competence": { dash: "people", title: "Role holders by competence", unit: ["person", "people"], note: "Whether there is proof that each person can do the role.", parts: col("T6.1", 6, 1, 2, [["Proof on file", "good"], ["No proof on file", "warn"], ["Action needed", "bad"]], (v) => (/^Gap/.test(v) ? "Action needed" : /no documented/.test(v) ? "No proof on file" : v ? "Proof on file" : "")) },
  "messages": { dash: "people", title: "Security messages planned", unit: ["message", "messages"], note: "Each needs a time, an audience and a way to send it.", parts: filled("T6.1 COMM", [1, 2, 3], 0, 0, "Planned") },

  "access": { dash: "access", title: "Access against what the job needs", unit: ["role", "roles"], note: "Twelve roles in three systems.", parts: col("T7.1", 7, 1, 2, [["Right for the job", "good"], ["More than the job needs", "bad"]], (v) => (/^Yes/.test(v) ? "More than the job needs" : v === "No" ? "Right for the job" : "")) },

  "supplier-tier": { dash: "suppliers", title: "Suppliers by tier", unit: ["supplier", "suppliers"], note: "The tier decides how closely a supplier is checked.", parts: col("T7.2", 7, 0, 1, plain(["Critical tier", "High tier", "Medium tier", "Low tier"]), (v) => v && `${v} tier`) },
  "supplier-clauses": { dash: "suppliers", drawn: true, title: "Contract clauses, all suppliers", unit: ["clause", "clauses"], note: "Eight clauses are checked in each of three contracts.", parts: col("T7.2 CL", 6, 0, 0, tones(["Covered", "Falls short", "Missing", "Not required"]), (v) => v.replace(" for this supplier", "")) },
  "supplier-shared": { dash: "suppliers", title: "Who secures the cloud service", unit: ["part", "parts"], note: "The nine parts of Deskline's service.", parts: col("T7.2 CLD", 2, 0, 1, plain(["The provider", "The Manila office"]), (v) => (/provider/.test(v) ? "The provider" : /customer/.test(v) ? "The Manila office" : ""), (x) => x.at(0) !== "Service model") },

  "exercise": { dash: "resilience", title: "The practice incident, by phase", unit: ["event", "events"], note: "Which phases of incident handling the exercise covered.", parts: col("T8.1", 3, 0, 2, plain(["Planning and preparation", "Assessment and decision", "Response", "Collection of evidence", "Learning"]), head) },
  "deadline": { dash: "resilience", title: "Time limit for telling the regulator", unit: ["time limit", "time limits"], note: "When the breach was found, and the latest time to report it.", parts: filled("T8.1 CLOCK", [2, 3], 0, 1, "Worked out") },
  "recovery": { dash: "resilience", title: "Recovery test, service by service", unit: ["service", "services"], note: "From the recovery test: time down and data lost, against the office's own limits.", parts: col("T8.2", 10, 1, 2, tones(["Met", "Not met"])) },

  "obligation-type": { dash: "obligations", title: "Obligations by type", unit: ["obligation", "obligations"], note: "What the office must do by law, by regulation or by contract.", parts: col("T8.2 OBL", 4, 1, 3, plain(["Statutory", "Regulatory", "Contractual"]), undefined, (x) => x.at(0) === "OBL-REG") },
  "obligation-owner": { dash: "obligations", title: "Obligations linked to a policy", unit: ["obligation", "obligations"], note: "The policy that carries each obligation also names its owner.", parts: filled("T8.2 OBL", [5, 6], 1, 3, "With a policy and an owner", (x) => x.at(0) === "OBL-REG") },

  "walkthrough": { dash: "findings", drawn: true, title: "Physical walkthrough", unit: ["photo", "photos"], note: "What the twenty photos of the office show.", parts: col("T9.1 PHY", 4, 0, 2, tones(["Good practice", "Gap"])) },
  "vulnerabilities": { dash: "findings", drawn: true, title: "Vulnerability fixes", unit: ["finding", "findings"], note: "Fixed, or still inside the time allowed.", parts: col("T9.2", 13, 0, 3, tones(["Within SLA", "Breach"]), (v) => v.split(" — ")[0], undefined, false) },
  "settings": { dash: "findings", drawn: true, title: "Configuration settings", unit: ["setting", "settings"], note: "Whether each system is still set up as the baseline says.", parts: col("T10.1", 6, 0, 3, tones(["Compliant", "Drift"]), undefined, undefined, false) },
  "keys": { dash: "findings", title: "Encryption keys on record", unit: ["key", "keys"], note: "Where each is kept, who owns it and when it is changed.", parts: filled("T10.1 CRY", [4, 5, 6, 7, 8], 0, 1, "On record") },
  "changes": { dash: "findings", drawn: true, title: "Changes tested", unit: ["change", "changes"], note: "The 25 changes in your sample.", parts: col("T10.2", 6, 0, 1, tones(["Pass", "Deviation"]), undefined, (x) => !x.row[0].startsWith("Conclusion")) },
  "gates": { dash: "findings", title: "Checks in the development pipeline", unit: ["check", "checks"], note: "Whether each stage stops unsafe software.", parts: col("T10.2 SDLC", 4, 0, 1, [["In place", "good"], ["Partly", "warn"], ["Not there", "bad"]], (v) => ({ Yes: "In place", Partly: "Partly", No: "Not there" })[head(v)] ?? "") },
  "review-level": { dash: "findings", title: "Review cards by maturity level", unit: ["card", "cards"], note: "Nine ways of working, rated.", parts: col("T11.2 RV", 4, 1, 2, tones(LEVELS), (v) => v.slice(0, 7)) },
  "review-class": { dash: "findings", drawn: true, title: "Review cards by classification", unit: ["card", "cards"], note: "NC is a nonconformity, OFI an opportunity for improvement.", parts: col("T11.2 RV", 6, 1, 2, tones(["Conforming", "OFI", "Minor NC", "Major NC"])) },
  "actions": { dash: "findings", drawn: true, title: "Corrective actions", unit: ["action", "actions"], note: "Where each stands once its proof is checked.", parts: (d, p) => split([...actions(d, p).flatMap((x) => x.rows), ...table(d, p, "T12.1").filter((x) => !x.at(7)).map((x): Row => ({ id: x.at(0), title: x.at(2), status: "", tone: "todo", held: x.held }))], tones(["Closed", "Open", "Overdue"]), "Not checked yet") },

  "objectives": { dash: "measures", title: "Security objectives", unit: ["objective", "objectives"], note: "Each needs a person who answers for it and a date.", parts: filled("T5.2 OBJ", [1, 4, 5], 0, 1, "With an owner and a date") },
  "measure-cards": { dash: "measures", title: "Measures defined", unit: ["measure", "measures"], note: "Each has a target and a threshold.", parts: filled("T11.1", [2, 5], 2, 3, "Defined") },
  "measure-status": { dash: "measures", drawn: true, title: "Measures against target", unit: ["measure", "measures"], note: "Green is at target, amber near it, red below the threshold.", parts: col("T11.1 DASH", 7, 2, 3, tones(["Green", "Amber", "Red"])) },
  "go-live": { dash: "measures", title: "When each measure goes live", unit: ["measure", "measures"], note: "The quarter of 2027 it starts to be measured.", parts: col("T12.1 ROAD", 7, 1, 2, plain(["Q1 2027", "Q2 2027", "Q3 2027", "Q4 2027"]), head) },

  "audits": { dash: "audit", title: "Audits planned", unit: ["audit", "audits"], note: "The audit programme for the next twelve months.", parts: col("T11.2", 5, 1, 2, plain(["Twice a year", "Once a year"]), (v) => v && `${v} a year`) },
  "nonconformities": { dash: "audit", title: "Nonconformities by grade", unit: ["nonconformity", "nonconformities"], note: "A major one can hold up certification.", parts: col("T11.2 NCR", 7, 1, 2, [["Minor", "warn"], ["Major", "bad"]]) },
  "review-inputs": { dash: "audit", title: "Management review inputs", unit: ["input", "inputs"], note: "What top management must have in front of it (Clause 9.3.2).", parts: col("T12.1 MR", 1, 0, 0, tones(["Available", "Missing"])) },
  "stage-1": { dash: "audit", title: "Readiness for the Stage 1 audit", unit: ["decision", "decisions"], note: "The certification body's first visit.", parts: col("T12.1 READY", 1, 0, 0, [["Ready", "good"], ["Not ready", "bad"]], (v) => ({ Yes: "Ready", No: "Not ready" })[v] ?? "") },
  "requests": { dash: "audit", title: "Auditor's requests", unit: ["request", "requests"], note: "Whether the office has a file that answers each one.", parts: col("T12.2", 3, 0, 2, [["With a file", "good"], ["No evidence", "bad"]], (v) => (/^No evidence/.test(v) ? "No evidence" : v ? "With a file" : "")) },
  "sent": { dash: "audit", title: "Evidence sent to the auditor", unit: ["request", "requests"], note: "Each with the time it was received.", parts: col("T12.2", 7, 0, 2, [["Sent", "good"], ["Not sent", "bad"]], (v) => (/^Not sent/.test(v) ? "Not sent" : v ? "Sent" : "")) },
  "response": { dash: "audit", title: "Answer to the auditor's finding", unit: ["part", "parts"], note: "The correction, the cause and the action that stops it coming back.", parts: filled("T12.2 NCR", [1, 2, 3], 0, 0, "Answered") },
} satisfies Record<string, Gauge>;
export type GaugeId = keyof typeof GAUGES;
export const gaugesOf = (dash: DashId): Gauge[] => Object.values<Gauge>(GAUGES).filter((g) => g.dash === dash && !g.drawn);

export interface Effect { gauge: GaugeId; /** Why a team watches this number. It never says what the number should be. */ why: string }
const STATUS = "Management can see which protections really work.", LEVEL = "Management can see where work depends on one person, or is never checked.", PROOF = "An auditor asks for the file. A control without one does not count as working.";
/** The four steps of a control sprint: status, level, the two controls studied closely, the rest. */
const sprint = (t: string, status: number, level: number, ...proof: number[]): Record<string, Effect> => ({
  [stepKey(t, status)]: { gauge: "controls-status", why: STATUS },
  [stepKey(t, level)]: { gauge: "controls-level", why: LEVEL },
  ...Object.fromEntries(proof.map((n) => [stepKey(t, n), { gauge: "controls-evidence", why: PROOF }])),
});
export const EFFECTS: Record<string, Effect> = {
  "F2.1-5": { gauge: "process-owner", why: "Management knows whom to ask about each process." },
  "F2.2-2": { gauge: "clause-status", why: "It tells management how far the office is from certification." },
  "F2.2-3": { gauge: "clause-level", why: "A low level means the work is done by habit, not by a method that lasts." },
  "F2.2-4": { gauge: "clause-level", why: "A low level means the work is done by habit, not by a method that lasts." },
  "F2.2-5": { gauge: "clause-plan", why: "A gap with no owner and no date does not get closed." },
  "T3.1-2": { gauge: "policy-items", why: "This is the first document an auditor opens." },
  "T3.1-6": { gauge: "policy-status", why: "An out-of-date policy is one of the first things an auditor finds." },
  "T3.2-1": { gauge: "process-raci", why: "When nobody answers for a process, nobody notices when it stops." },
  ...sprint("T3.2", 4, 5, 6, 7),
  ...sprint("T4.1", 5, 6, 7, 8),
  "T4.2-3": { gauge: "risk-before", why: "Your risks now stand beside the rest of the office's, so management can compare them." },
  "T4.2-5": { gauge: "risk-after", why: "What is still high once working controls are counted is what management must act on." },
  ...sprint("T4.2", 7, 8, 9, 10),
  "T5.1-2": { gauge: "risk-option", why: "Management sees which risks it will pay to reduce, and which it will live with." },
  "T5.1-6": { gauge: "risk-dates", why: "A treatment without a date is only a wish." },
  "T5.2-2": { gauge: "soa-source", why: "Each control must have a reason, or it costs money for nothing." },
  "T5.2-3": { gauge: "soa-applicable", why: "The certification body reads this list to know what to check." },
  ...sprint("T5.2", 7, 8, 9),
  "T5.2-11": { gauge: "objectives", why: "Management can ask one person, on one date, how it went." },
  "T6.1-2": { gauge: "competence", why: "A role is only filled when there is proof the person can do it." },
  "T6.1-5": { gauge: "messages", why: "Staff cannot follow a rule nobody told them about." },
  ...sprint("T6.1", 7, 8, 9),
  "T6.2-1": { gauge: "documents-kind", why: "Changing a record destroys proof, so the office must know which is which." },
  ...sprint("T6.2", 4, 5, 6, 7),
  "T7.1-1": { gauge: "access", why: "Access nobody needs is how a small mistake becomes a large breach." },
  ...sprint("T7.1", 3, 4, 5, 6),
  "T7.2-1": { gauge: "supplier-tier", why: "It decides which suppliers get the most checking." },
  "T7.2-2": { gauge: "supplier-clauses", why: "What a contract does not say, a supplier does not have to do." },
  ...sprint("T7.2", 4, 5, 6, 7),
  "T7.2-8": { gauge: "supplier-shared", why: "Buying a cloud service does not hand over every job." },
  "T8.1-2": { gauge: "exercise", why: "A phase that was never practised is where a real incident goes wrong." },
  "T8.1-4": { gauge: "deadline", why: "Missing it is a breach of the law by itself." },
  ...sprint("T8.1", 6, 7, 8, 9),
  "T8.2-1": { gauge: "recovery", why: "It shows which services would stay down longer than the business can bear." },
  "T8.2-3": { gauge: "obligation-type", why: "The office cannot keep a duty it has not written down." },
  ...sprint("T8.2", 5, 6, 7, 8),
  "T9.1-2": { gauge: "walkthrough", why: "Walking the office finds what paperwork does not show." },
  ...sprint("T9.1", 6, 7, 8, 9),
  "T9.2-1": { gauge: "vulnerabilities", why: "A hole left open past its deadline is the one attackers use." },
  ...sprint("T9.2", 4, 5, 6, 7),
  "T10.1-1": { gauge: "settings", why: "Systems drift away from their safe settings unless someone checks." },
  "T10.1-2": { gauge: "keys", why: "A key nobody tracks is a key nobody changes." },
  ...sprint("T10.1", 4, 5, 6, 7),
  "T10.2-2": { gauge: "changes", why: "It shows how often a change to a live system skips a safety step." },
  "T10.2-3": { gauge: "gates", why: "A missing check is a way for unsafe software to reach customers." },
  ...sprint("T10.2", 5, 6, 7, 8),
  "T11.1-4": { gauge: "measure-cards", why: "Management can only steer by numbers that have a target." },
  "T11.1-6": { gauge: "measure-status", why: "Management sees at a glance which targets are missed." },
  "T11.2-1": { gauge: "audits", why: "A planned year means nothing is left unchecked." },
  "T11.2-3": { gauge: "review-level", why: "It shows which ways of working need help first." },
  "T11.2-4": { gauge: "review-class", why: "It shows which findings put certification at risk." },
  "T11.2-5": { gauge: "nonconformities", why: "Once written down, someone has to fix it." },
  "T12.1-1": { gauge: "actions", why: "What owners report as done is not always done. Only proof closes an action." },
  "T12.1-3": { gauge: "review-inputs", why: "Top management cannot review the programme on half the facts." },
  "T12.1-4": { gauge: "stage-1", why: "Going to the first audit unprepared costs money and time." },
  "T12.1-5": { gauge: "go-live", why: "Management knows when each number can be relied on." },
  "T12.2-3": { gauge: "requests", why: "An unanswered request becomes a finding." },
  "T12.2-4": { gauge: "sent", why: "It proves what the auditor received, and when." },
  "T12.2-5": { gauge: "response", why: "The auditor closes a finding only when all three parts are answered." },
};

/** The learner's work as it stood just before a step (`after` false) or just after it: later steps, and later tasks, taken out. */
export function asOf(desk: Desk, p: Progress, task: string, n: number, after: boolean): Progress {
  const from = desk.order.indexOf(task);
  const later = new Set(desk.order.slice(from + 1)), cut = (m: number) => (after ? m > n : m >= n);
  const drop = (t: string, m: number) => later.has(t) || (t === task && cut(m));
  /** "T5.1-3" and "T5.1-3#dash" → its task and step. */
  const keep = <T,>(o: Record<string, T> | undefined) => Object.fromEntries(Object.entries(o ?? {}).filter(([k]) => { const m = k.match(/^([FT]\d+\.\d+)-(\d+)/); return !m || !drop(m[1], Number(m[2])); })) as Record<string, T>;
  const gone = new Set(desk.order.flatMap((t) => desk.tasks[t].steps.filter((s) => s.did && drop(t, Number(s.n))).map((s) => s.did!)));
  const grids: Progress["grids"] = {};
  for (const [k, g] of Object.entries(p.grids ?? {})) {
    const [t, code] = k.split("|");
    if (later.has(t)) continue;
    const reg = t === task ? Object.entries(REGISTERS).find(([key, r]) => key.split(" ")[0] === t && r.code === code)?.[1] : undefined;
    const cells = new Set(reg ? Object.entries(reg.steps).filter(([m]) => cut(Number(m))).flatMap(([, cs]) => cs) : []);
    // A cell an earlier step filled too stays: this step only changed it.
    const had = new Set(reg ? Object.entries(reg.steps).filter(([m]) => !cut(Number(m))).flatMap(([, cs]) => cs) : []);
    grids[k] = cells.size ? Object.fromEntries(Object.entries(g).filter(([c]) => { const ci = Number(c.split(",")[1]); return !cells.has(ci) || had.has(ci); })) : g;
  }
  return { ...p, grids, picks: keep(p.picks), rowChecks: keep(p.rowChecks), decisions: Object.fromEntries(Object.entries(p.decisions ?? {}).filter(([id]) => !gone.has(id))), done: keep(p.done), submitted: Object.fromEntries(Object.entries(p.submitted).filter(([t]) => !later.has(t) && t !== task)) };
}

export interface Change { name: string; tone: Tone; before: number; after: number }
export interface StepEffect { gauge: Gauge; why: string; before: Part[]; after: Part[]; total: number; changes: Change[] }
export const effectOf = (task: string, n: number): Effect | undefined => EFFECTS[stepKey(task, n)];
export function stepEffect(desk: Desk, p: Progress, task: string, n: number): StepEffect | null {
  const e = effectOf(task, n);
  if (!e) return null;
  const gauge: Gauge = GAUGES[e.gauge];
  const [before, after] = [false, true].map((x) => gauge.parts(desk, asOf(desk, p, task, n, x)));
  const count = (ps: Part[], name: string) => ps.find((x) => x.name === name)?.rows.length ?? 0;
  const all = new Map([...after, ...before].map((x) => [x.name, x.tone]));
  // In the gauge's own order, which `after` and `before` both keep; what is still empty comes last.
  const changes = [...all].map(([name, tone]) => ({ name, tone, before: count(before, name), after: count(after, name) })).sort((a, b) => Number(a.tone === "todo") - Number(b.tone === "todo"));
  return { gauge, why: e.why, before, after, total: after.reduce((t, x) => t + x.rows.length, 0), changes };
}
