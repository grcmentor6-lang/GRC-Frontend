import type { IconName } from "@/components/ui/icon";
import type { Desk } from "./model";
import { localizable } from "./names";
import { stepKey, type Progress } from "./progress";
import { REGISTERS, SPRINTS, band, kpiBounds, standing } from "./registers";

/**
 * The desk's dashboards: a learner's own register rows, counted (docs/CHARTS_AND_TABLES_PLAN.md).
 *
 * What keeps answers safe (30 Dec 2026, when a step began to show its dashboard before and after): **only what the
 * learner has put in a cell is counted**, and an empty cell is counted as empty. A row's name waits for its task's
 * hand-in (`held`): the counts move at once, but a list of names could answer a later step (T8.1 step 10 asks for the
 * one control without evidence). Every dashboard is open from the start (owner, 31 Dec 2026): it shows the office as it
 * stands **before** the learner's work, and a step's work joins once the step is complete (`counted`). What a dashboard
 * works out for itself waits for the step that asks it (`ratedYet`, `treatedYet`). Values are read through `standing`, as every later task reads them: where a check corrected a row, the
 * corrected value counts. That value is already on the learner's screen; no key is read here.
 */
export type Tone = "good" | "warn" | "high" | "bad" | "none" | "todo" | "l1" | "l2" | "l3" | "l4";
/** `held`: the task, still open, whose table the row is in: counted, not named. */
export interface Row { id: string; title: string; status: string; tone: Tone; meta?: string; mine?: boolean; held?: string }
export interface Part { name: string; tone: Tone; rows: Row[] }
/** One stacked bar. `waits`: the task that fills it, while that task is not handed in. */
export interface Bar { label: string; sub?: string; parts: Part[]; waits?: string }

export interface DashDef {
  id: "summary" | "risk" | "controls" | "clauses" | "policies" | "people" | "access" | "suppliers" | "resilience" | "obligations" | "findings" | "measures" | "audit";
  name: string;
  icon: IconName;
  /** The question it answers for management: what makes it this dashboard and not another. */
  asks: string;
  shows: string;
  /** The tasks whose tables it counts. */
  from: string[];
}
/** Tool key → the dashboard drawn from its tables, in the header's order: the page for management first (owner, 29 Dec 2026). */
export const DASHES: Record<string, DashDef> = {
  "risk|Mitigation Tracker": { id: "summary", name: "Management summary", icon: "gauge", asks: "How is the whole programme doing?", shows: "your whole programme on one page, ready to print", from: ["T12.1"] },
  "risk|Score Risk": { id: "risk", name: "Risk dashboard", icon: "alertTriangle", asks: "What could go wrong, and how bad would it be?", shows: "a heatmap of the office's risks before and after treatment, with your own three once you add them", from: ["T4.2", "T5.1"] },
  "frameworks|Map Control": { id: "controls", name: "Controls dashboard", icon: "shield", asks: "Which protections really work?", shows: "all 93 controls by status, their maturity sprint by sprint, and which have evidence", from: [...SPRINTS].sort((a, b) => a.n - b.n).map((s) => s.task) },
  "frameworks|Gap Finder": { id: "clauses", name: "Clauses dashboard", icon: "layers", asks: "How far is the office from certification?", shows: "clauses 4 to 10 by status and maturity level", from: ["F2.2"] },
  "policies|Review & Redline": { id: "policies", name: "Policies dashboard", icon: "file", asks: "Are the rules written, and up to date?", shows: "what the security policy covers, and which topic policies are current, overdue or missing", from: ["T3.1", "T6.2"] },
  "awareness|Content Templates": { id: "people", name: "People dashboard", icon: "users", asks: "Who is responsible, and can they do it?", shows: "who owns each security process, who has proof of competence, and what staff are told", from: ["F2.1", "T3.2", "T6.1"] },
  "access|Privilege Check": { id: "access", name: "Access dashboard", icon: "key", asks: "Who can reach more than their job needs?", shows: "each role's access against what its job needs, system by system", from: ["T7.1"] },
  "vendors|Contract & DPA Check": { id: "suppliers", name: "Suppliers dashboard", icon: "handshake", asks: "Which contracts leave the office exposed?", shows: "which contract clauses each supplier covers, falls short on or is missing", from: ["T7.2"] },
  "testing|Restore Test Review": { id: "resilience", name: "Resilience dashboard", icon: "refresh", asks: "When something breaks, how fast is the office back?", shows: "the practice incident, the time limit for telling the regulator, and which services recover in time", from: ["T8.1", "T8.2"] },
  "regwatch|Obligations Register": { id: "obligations", name: "Obligations dashboard", icon: "scale", asks: "What must the office do by law or contract?", shows: "the office's legal, regulatory and contract duties, and who answers for them", from: ["T8.2"] },
  "testing|Test Plan": { id: "findings", name: "Findings dashboard", icon: "search", asks: "What did the tests find, and is it fixed?", shows: "what your tests and reviews found, and where each action stands", from: ["T9.1", "T9.2", "T10.1", "T10.2", "T11.2", "T12.1"] },
  "policies|New from Template": { id: "measures", name: "Measures dashboard", icon: "target", asks: "Are the security targets being met?", shows: "each of your five measures against its target", from: ["T5.2", "T11.1", "T12.1"] },
  "evidence|Audit Requests (PBC)": { id: "audit", name: "Audit dashboard", icon: "clipboard", asks: "Is the office ready for the auditor?", shows: "the audit year, what management must review, and what the auditor has asked for", from: ["T11.2", "T12.1", "T12.2"] },
};
export const dashById = (id: string) => Object.values(DASHES).find((d) => d.id === id);
const did = (p: Progress, task: string, n: number) => !!p.done[stepKey(task, n)] || !!p.submitted[task];
/** T4.1 step 1 asks how a risk is scored, the bands of the scores and the appetite: until it is done the heatmap only places the risks. */
export const ratedYet = (p: Progress) => did(p, "T4.1", 1);
/** The scores after treatment, once the learner's own risks have theirs. */
export const treatedYet = (p: Progress) => did(p, "T4.2", 5);

/** The learner's work with the steps `drop` names taken out: their cells, picks, decisions and ticks. */
export function without(desk: Desk, p: Progress, drop: (task: string, n: number) => boolean): Progress {
  /** "T5.1-3" and "T5.1-3#dash" → its task and step. */
  const keep = <T,>(o: Record<string, T> | undefined) => Object.fromEntries(Object.entries(o ?? {}).filter(([k]) => { const m = k.match(/^([FT]\d+\.\d+)-(\d+)/); return !m || !drop(m[1], Number(m[2])); })) as Record<string, T>;
  const gone = new Set(desk.order.flatMap((t) => desk.tasks[t].steps.filter((s) => s.did && drop(t, Number(s.n))).map((s) => s.did!)));
  const grids: Progress["grids"] = {};
  for (const [k, g] of Object.entries(p.grids ?? {})) {
    const [t, code] = k.split("|");
    const steps = Object.entries(Object.entries(REGISTERS).find(([key, r]) => key.split(" ")[0] === t && r.code === code)?.[1].steps ?? {});
    const cells = new Set(steps.filter(([m]) => drop(t, Number(m))).flatMap(([, cs]) => cs));
    // A cell an earlier step filled too stays: this step only changed it.
    const had = new Set(steps.filter(([m]) => !drop(t, Number(m))).flatMap(([, cs]) => cs));
    grids[k] = cells.size ? Object.fromEntries(Object.entries(g).filter(([c]) => { const ci = Number(c.split(",")[1]); return !cells.has(ci) || had.has(ci); })) : g;
  }
  return { ...p, grids, picks: keep(p.picks), rowChecks: keep(p.rowChecks), decisions: Object.fromEntries(Object.entries(p.decisions ?? {}).filter(([id]) => !gone.has(id))), done: keep(p.done) };
}
/** What a dashboard draws: completed steps only, so it shows the office before a step until the step is complete, then after it. */
export const counted = (desk: Desk, p: Progress) => without(desk, p, (t, n) => !did(p, t, n));

const TONE: Record<string, Tone> = {
  Implemented: "good", "Partially implemented": "warn", "Not implemented": "bad", "Not applicable": "none",
  "Fully met": "good", "Partially met": "warn", "Not met": "bad",
  Found: "good", Current: "good", Available: "good", Met: "good",
  Covered: "good", "Falls short": "warn", Missing: "bad", "Not required": "none",
  "Good practice": "good", Gap: "bad", "Within SLA": "good", Breach: "bad", Compliant: "good", Drift: "bad", Pass: "good", Deviation: "bad",
  Conforming: "good", OFI: "none", "Minor NC": "warn", "Major NC": "bad", Closed: "good", Open: "warn", Overdue: "bad",
  Low: "good", Medium: "warn", High: "high", Critical: "bad", Green: "good", Amber: "warn", Red: "bad",
  "Not reached yet": "todo", "Not filled in yet": "todo",
  "Level 1": "l1", "Level 2": "l2", "Level 3": "l3", "Level 4": "l4",
};
export const toneOf = (status: string): Tone => TONE[status] ?? "none";
/** Rows grouped by status, in the order given; a status outside it comes last, so no row is ever left out. */
export function group(rows: Row[], order: string[]): Part[] {
  const names = [...order, ...new Set(rows.map((r) => r.status).filter((s) => !order.includes(s)))];
  return names.map((name) => ({ name, tone: toneOf(name), rows: rows.filter((r) => r.status === name) })).filter((x) => x.rows.length);
}
export const total = (parts: Part[]) => parts.reduce((n, x) => n + x.rows.length, 0);
/** Statuses that are not "3 high"-shaped in a sentence: [one, several]. */
const WORDS: Record<string, [string, string]> = {
  "Falls short": ["falls short", "fall short"], Gap: ["gap", "gaps"], Breach: ["breach", "breaches"], Deviation: ["deviation", "deviations"], Drift: ["drifted", "drifted"],
  "Good practice": ["good practice", "good practices"], Pass: ["passed", "passed"], "Within SLA": ["within SLA", "within SLA"], OFI: ["OFI", "OFIs"], "Minor NC": ["Minor NC", "Minor NCs"], "Major NC": ["Major NC", "Major NCs"],
};
/** "3 high, 5 medium and 2 low": a chart's sentence. */
export function say(parts: Part[]): string {
  const xs = parts.map((x) => { const n = x.rows.length, w = WORDS[x.name]; return `${n} ${w ? w[n === 1 ? 0 : 1] : /^Level/.test(x.name) ? `at ${x.name}` : x.name.toLowerCase()}`; });
  return xs.length < 2 ? (xs[0] ?? "none") : `${xs.slice(0, -1).join(", ")} and ${xs[xs.length - 1]}`;
}

/** A register's rows. `at` reads a cell as it stands: the learner's own entry, or its corrected value once checked. */
export function table(desk: Desk, p: Progress, key: string, own = false): { row: string[]; at: (ci: number) => string; held?: string }[] {
  const task = key.split(" ")[0], reg = REGISTERS[key];
  if (!reg) return [];
  const held = p.submitted[task] ? undefined : task;
  return reg.rows.map((row, ri) => ({ row, held, at: (ci: number) => standing(reg, p, task, ri, ci).trim() })).filter((x) => !own || reg.mine(x.row, desk));
}
/** Rows with a value in the status cell; an empty one is not counted. */
const rowsOf = (xs: ReturnType<typeof table>, f: (x: ReturnType<typeof table>[number]) => Row) => xs.map((x) => ({ ...f(x), held: x.held })).filter((r) => r.status);

// ---- Risk
export const APPETITE = 11; // rule R08: the office's LOW-criticality appetite
export interface Risk { id: string; title: string; mine: boolean; before: [number, number]; after: [number, number]; plan: string; held?: string }
const score = (v: string): [number, number] => { const m = v.match(/^(\d) × (\d)/); return m ? [Number(m[1]), Number(m[2])] : [0, 0]; };
/** `when`: the only scores the caller needs, so a risk scored before treatment and not yet after is counted there too. */
export function risks(desk: Desk, p: Progress, when?: "before" | "after"): Risk[] {
  const given = (desk.tp["risk|Score Risk"]?.pl.r as string[][] | undefined) ?? [];
  const plan = new Map(table(desk, p, "T5.1", true).map((x) => [x.at(1), x.at(4)]));
  return [
    ...given.map((r) => ({ id: r[0], title: r[1], mine: false, before: [Number(r[2]), Number(r[3])] as [number, number], after: [Number(r[5]), Number(r[6])] as [number, number], plan: r[9] })),
    ...table(desk, p, "T4.2 RR").map((x) => ({ id: x.at(0), title: x.at(2) || x.at(1), mine: true, held: x.held, before: score(x.at(3)), after: score(x.at(6)), plan: plan.get(x.at(0)) ?? "" })),
  ].filter((r) => (when ? r[when][0] : r.before[0] && r.after[0]));
}
export const riskRow = (r: Risk, when: "before" | "after"): Row => { const s = r[when][0] * r[when][1]; const b = band(s); return { id: r.id, title: r.title, status: b, tone: toneOf(b), meta: `${r[when][0]} × ${r[when][1]} = ${s}`, mine: r.mine, held: r.held }; };
export const RATINGS = ["Low", "Medium", "High", "Critical"];

// ---- Controls
export const STATUSES = ["Implemented", "Partially implemented", "Not implemented", "Not applicable"];
export const WAITING = "Not reached yet";
const LEVELS = ["Level 1", "Level 2", "Level 3", "Level 4"];
export const THEMES: [string, string][] = [["A.5", "Organisational"], ["A.6", "People"], ["A.7", "Physical"], ["A.8", "Technological"]];
export interface Control { id: string; title: string; status: string; level: string; evidence: string; sprint: string; task: string; held?: string }
export function controls(desk: Desk, p: Progress): Control[] {
  return [...SPRINTS].sort((a, b) => a.n - b.n).flatMap((s) => {
    const reg = REGISTERS[`${s.task} CIT`];
    if (!reg) return [];
    const sprint = `Sprint ${s.label ?? s.n}`;
    return table(desk, p, `${s.task} CIT`, true).map((x) => ({ held: x.held, id: x.at(1), title: x.at(2), status: x.at(6).replace(/^Not applicable.*/, "Not applicable") || WAITING, level: x.at(7).match(/^Level \d/)?.[0] ?? (x.at(7) ? "Not applicable" : WAITING), evidence: x.at(8), sprint, task: s.task }));
  });
}
export const controlRow = (c: Control): Row => ({ id: c.id, title: c.title, status: c.status, tone: toneOf(c.status), meta: `${c.sprint} · ${c.task}`, held: c.held });
export const controlBars = (cs: Control[]): Bar[] => THEMES.map(([k, name]) => { const xs = cs.filter((c) => c.id.startsWith(`${k}.`)); return { label: name, sub: `${k}, ${xs.length} controls`, parts: group(xs.map(controlRow), STATUSES) }; });
export const maturityBars = (cs: Control[]): Bar[] =>
  [...new Set(cs.map((c) => c.sprint))].map((s) => {
    const xs = cs.filter((c) => c.sprint === s);
    return { label: s, sub: xs[0].task, waits: p0(xs), parts: group(xs.filter((c) => c.level !== WAITING).map((c) => ({ ...controlRow(c), status: c.level, tone: toneOf(c.level) })), LEVELS) };
  });
const p0 = (xs: Control[]) => (xs.every((c) => c.level === WAITING) ? xs[0].task : undefined);
/** Reached controls with a file named as evidence, and without one ("None: …"). */
export const evidenceSplit = (cs: Control[]) => { const xs = cs.filter((c) => c.status !== WAITING && c.evidence); return { with: xs.filter((c) => !/^None\b/.test(c.evidence)).map(controlRow), without: xs.filter((c) => /^None\b/.test(c.evidence)).map(controlRow) }; };

// ---- Clauses (F2.2)
export function clauseBars(desk: Desk, p: Progress): { status: Bar[]; level: Part[] } {
  const xs = table(desk, p, "F2.2");
  const row = (ci: number) => (x: (typeof xs)[number]): Row => { const v = ci === 4 ? x.at(4).slice(0, 7) : x.at(3); const [id, ...t] = x.at(0).split(" "); return { id, title: t.join(" "), status: v, tone: toneOf(v) }; };
  const all = xs.map((x) => { const r = row(3)(x); return { ...r, status: r.status || "Not filled in yet", tone: r.status ? r.tone : ("todo" as Tone), held: x.held }; });
  const names: Record<string, string> = { 4: "Context", 5: "Leadership", 6: "Planning", 7: "Support", 8: "Operation", 9: "Performance evaluation", 10: "Improvement" };
  return {
    status: Object.entries(names).map(([n, name]) => { const rs = all.filter((r) => r.id.split(".")[0] === n); return { label: name, sub: `Clause ${n}`, parts: group(rs, ["Fully met", "Partially met", "Not met"]) }; }).filter((b) => b.parts.length),
    level: group(rowsOf(xs, row(4)), LEVELS),
  };
}

// ---- Suppliers (T7.2)
export function supplierBars(desk: Desk, p: Progress): Bar[] {
  const xs = rowsOf(table(desk, p, "T7.2 CL"), (x) => { const [s, ...c] = x.at(0).split(":"); const v = x.at(6).replace(" for this supplier", ""); return { id: s.trim(), title: c.join(":").trim(), status: v, tone: toneOf(v) }; });
  const tier = new Map(table(desk, p, "T7.2 CL").map((x) => [x.at(0).split(":")[0].trim(), `${x.at(1)}, hosted in ${x.at(2)}`]));
  return [...new Set(xs.map((r) => r.id))].map((s) => ({ label: s, sub: tier.get(s), parts: group(xs.filter((r) => r.id === s), ["Covered", "Falls short", "Missing", "Not required"]) }));
}

// ---- Findings and actions (T9.1 … T12.1)
const FINDINGS: { key: string; label: string; order: string[]; row: (at: (ci: number) => string) => Row }[] = [
  { key: "T9.1 PHY", label: "Physical walkthrough", order: ["Good practice", "Gap"], row: (at) => ({ id: at(0), title: at(2), status: at(4), tone: toneOf(at(4)), meta: at(3).split(" ")[0] }) },
  { key: "T9.2", label: "Vulnerability fixes", order: ["Within SLA", "Breach"], row: (at) => { const v = at(13).split(" — ")[0]; return { id: at(0), title: `${at(3)} (${at(1)})`, status: v, tone: toneOf(v), meta: at(13).split(" — ")[1] }; } },
  { key: "T10.1", label: "Configuration settings", order: ["Compliant", "Drift"], row: (at) => ({ id: at(0), title: `${at(3)}: ${at(1)}`, status: at(6), tone: toneOf(at(6)) }) },
  { key: "T10.2", label: "Change sample", order: ["Pass", "Deviation"], row: (at) => ({ id: at(0), title: at(1), status: at(6), tone: toneOf(at(6)), meta: at(6) === "Deviation" ? at(7) : undefined }) },
  { key: "T11.2 RV", label: "Maturity review cards", order: ["Conforming", "OFI", "Minor NC", "Major NC"], row: (at) => ({ id: at(1), title: at(2), status: at(6), tone: toneOf(at(6)), meta: at(4) }) },
];
export const findingBars = (desk: Desk, p: Progress): Bar[] => FINDINGS.map(({ key, label, order, row }) => {
  const task = key.split(" ")[0];
  // T10.2's last row is the conclusion on the whole sample, not a change; T11.2's worked card is the other organisation's.
  const xs = rowsOf(table(desk, p, key, key === "T11.2 RV"), (x) => row(x.at)).filter((r) => !/^(Effective|Not effective)/.test(r.status));
  // A worked example alone is not a result: the bar waits for the learner's own first row.
  const begun = table(desk, p, key, true).some((x) => row(x.at).status);
  return { label, sub: task, waits: begun ? undefined : task, parts: begun ? group(xs, order) : [] };
});
/** The action tracker, with each action's owner in `meta`. */
export const actions = (desk: Desk, p: Progress): Part[] => group(rowsOf(table(desk, p, "T12.1"), (x) => { const v = x.at(7).split(" — ")[0]; return { id: x.at(0), title: x.at(2), status: v, tone: toneOf(v), meta: x.at(3) }; }), ["Closed", "Open", "Overdue"]);

// ---- Measures (T11.1)
export interface Measure { control: string; name: string; value: number; target: number; floor: number; status: string; todo: string }
export const measures = (desk: Desk, p: Progress): Measure[] =>
  table(desk, p, "T11.1 DASH", true).flatMap((x) => { const b = kpiBounds(x.at(6)), v = parseFloat(x.at(5)); return b && !Number.isNaN(v) ? [{ control: x.at(2), name: x.at(3), value: v, target: b[0], floor: b[1], status: x.at(7), todo: x.at(9) }] : []; });

// ---- Read in a step
/**
 * What a step reads on a dashboard before its own work (owner, 29 Dec 2026: a dashboard is used in the task, not offered
 * beside it). Each question is answered by selecting the mark that holds the answer, and `why` says what it means for the
 * work that follows. `right` reads the learner's own rows, so it is never an answer key.
 * Not scored. T11.1 step 4 and T12.1 steps 1, 3 and 4 get none: a dashboard would answer those steps.
 */
export interface DashAsk { id: string; dash: DashDef["id"]; ask: string; hint: string; why: string; /** The mark `why` speaks of. Where this learner's rows give another, the question is not asked: its words would be untrue. */ at: string; right: (desk: Desk, p: Progress) => string[] }
export interface DashRead {
  /** Why the step starts here. */
  lead: string;
  asks: DashAsk[];
  /** What the learner writes from it, where the step's document needs a line of it. `needs`: what it is checked for, each with where the learner found it and what counts as naming it (every group, by any of its spellings); `why`: what the rest of the words are for; `model`: one good line, shown once theirs is in. */
  line?: { ask: string; example: string; needs: { say: string; from: string; any: string[][] }[]; why: { say: string; from: string }; model: string };
}
/** A mark: "<bar>|<part>", or "<before|after>|<likelihood>,<impact>" on the heatmap, or "measure|<control>". */
export const markOf = (a: string, b: string) => `${a}|${b}`;
const most = <T,>(xs: T[], f: (x: T) => number): T[] => { const m = Math.max(0, ...xs.map(f)); return m ? xs.filter((x) => f(x) === m) : []; };
const only = <T,>(xs: T[]): T[] => (xs.length === 1 ? xs : []);
const mineAt = (when: "before" | "after", pick: (rs: Risk[]) => Risk[]) => (desk: Desk, p: Progress) => only(pick(risks(desk, p).filter((r) => r.mine))).map((r) => markOf(when, r[when].join()));
const topRisk = (rs: Risk[]) => most(rs, (r) => r.before[0] * r.before[1]);
const sized = (bars: Bar[], names: string[]) => most(bars, (b) => total(b.parts.filter((x) => names.includes(x.name)))).flatMap((b) => b.parts.filter((x) => names.includes(x.name)).map((x) => markOf(b.label, x.name)));
const notMet = (desk: Desk, p: Progress) => sized(clauseBars(desk, p).status, ["Not met"]);

export const DASH_READS: Record<string, DashRead> = {
  "T5.1-1": {
    lead: "A treatment plan starts with the risk that matters most. Find it before you open a row.",
    asks: [
      { id: "top", dash: "risk", at: "before|5,4", ask: "Before treatment, which of your three risks scores highest? Select its square.", hint: "Your risks are in the squares marked yours. The score is likelihood times impact.", why: "R-16-HQ-16, the VPN gateway, scores 5 × 4 = 20 Critical: the highest in the whole register, not only of yours. It goes first in your plan.", right: mineAt("before", topRisk) },
      { id: "still", dash: "risk", at: "after|5,4", ask: "Switch to After treatment. Where is that same risk now? Select its square.", hint: "Select a square marked yours and read the risk IDs in the list.", why: "It has not moved: 20 before, 20 after. Every other risk in the register drops. The control already in place does not bring it down. Step 2 asks what you do about that.", right: mineAt("after", topRisk) },
    ],
    line: { ask: "Write the line your plan opens with: which risk you treat first, its score, and why.", example: "For example: We treat R-36-AMS-07 first. It scores 16 after its existing control, above the appetite, because administrators still sign in with a password alone.", needs: [{ say: "The risk, by its ID", from: "answer 1", any: [["R-16-HQ-16"]] }, { say: "Its score", from: "answers 1 and 2", any: [["20"]] }], why: { say: "Why it comes first", from: "answer 2" }, model: "We treat R-16-HQ-16, the VPN gateway, first. It scores 20, Critical, before and after treatment, above the appetite of 11: the control in place is not working, so nothing brings it down." },
  },
  "T5.1-2": {
    lead: "Rule L12 asks first whether the risk is within the appetite. The heatmap answers that for all three at once.",
    asks: [{ id: "within", dash: "risk", at: "after|3,3", ask: "Show After treatment. Which one of your risks is within the appetite? Select its square.", hint: "The heavy line marks the appetite. Squares above it score more than 11.", why: "R-16-HQ-18 scores 9, within the appetite of 11: question 1 of rule L12 is Yes, and you stop there. Your other two are above the line, so go on to questions 2 to 4 for them.", right: mineAt("after", (rs) => rs.filter((r) => r.after[0] * r.after[1] <= APPETITE)) }],
  },
  "T5.2-11": {
    lead: "An objective needs a starting point: how the office is doing today.",
    asks: [
      { id: "base", dash: "clauses", at: "All clauses|Level 1", ask: "Your third and fourth rows answer Clauses 5.3 and 8.1. In Maturity, which level are both at? Select it.", hint: "Select a level and look for 5.3 and 8.1 in its list.", why: "Both are at Level 1, the lowest. That is the starting point of these two objectives: say it when you write how results are evaluated, so the next review can see what changed.", right: (desk, p) => clauseBars(desk, p).level.filter((x) => ["5.3", "8.1"].every((c) => x.rows.some((r) => r.id === c))).map((x) => markOf("All clauses", x.name)) },
      { id: "worst", dash: "clauses", at: "Performance evaluation|Not met", ask: "Which clause has the most requirements Not met? Select that part of its bar.", hint: "Look at the Not met part of each bar in Requirements by clause.", why: "Clause 9: 9.2 internal audit and 9.3 management review. None of your four rows covers them, because their work comes later: you plan the audits in week 11 and prepare the review in week 12. Give your objectives results that both can check.", right: notMet },
    ],
  },
  "T11.2-1": {
    lead: "Clause 9.2.2 plans audits by importance and by earlier results. Both are on your dashboards.",
    asks: [
      { id: "low", dash: "controls", at: "Sprint 11|Level 2", ask: "In Maturity, sprint by sprint, which sprint has the most controls below Level 3? Select its Level 1 or Level 2.", hint: "Add Level 1 and Level 2 together for each sprint.", why: "Sprint 11, endpoints and operations: 9 of its 13 controls are below Level 3, more than in any other sprint. Give audit IA-21 an early month, so there is time to fix what it finds.", right: (desk, p) => sized(maturityBars(controls(desk, p)), ["Level 1", "Level 2"]) },
      { id: "found", dash: "findings", at: "Physical walkthrough|Gap", ask: "Now the Findings dashboard. Which test found the most problems? Select them.", hint: "Compare the parts that need work, not the length of the whole bar.", why: "The physical walkthrough: 9 gaps at the head office. Those are the controls of audit IA-20, and papers alone will not show them. Choose a method that puts the auditor on site.", right: (desk, p) => most(findingBars(desk, p).filter((b) => !b.waits).flatMap((b) => b.parts.filter((x) => x.tone === "bad").map((x) => ({ b, x }))), ({ x }) => x.rows.length).map(({ b, x }) => markOf(b.label, x.name)) },
    ],
  },
  "T12.1-5": {
    lead: "The roadmap is about your five measures. See where each stands before you date it.",
    asks: [
      { id: "far", dash: "measures", at: "measure|A.5.2", ask: "Which measure is furthest below its target? Select it.", hint: "Compare each value with its own target: the solid line.", why: "A.5.2, ISMS roles held and accepted: 40% against 100%, 60 points short. It is the first one management will ask about.", right: (desk, p) => most(measures(desk, p), (m) => m.target - m.value).map((m) => markOf("measure", m.control)) },
      { id: "met", dash: "measures", at: "measure|A.5.3", ask: "Which one already meets its target? Select it.", hint: "Its bar reaches the solid line, its own target.", why: "A.5.3 reads 100%, but green does not mean ready to go live. Read What has to be ready first on its row: that decides the quarter, not the colour.", right: (desk, p) => only(measures(desk, p).filter((m) => m.value >= m.target)).map((m) => markOf("measure", m.control)) },
    ],
  },
  "T12.2-2": {
    lead: "Management will ask what is still missing. Your summary has it on one page.",
    asks: [
      { id: "worst", dash: "summary", at: "Performance evaluation|Not met", ask: "Under Clauses 4 to 10, which clause has the most requirements Not met? Select that part of its bar.", hint: "Look at the Not met part of each clause's bar.", why: "Clause 9: 9.2 internal audit and 9.3 management review. The certification body looks for both, so they come first in what the office must have ready.", right: notMet },
      { id: "late", dash: "summary", at: "All actions|Overdue", ask: "Under Actions, select the ones that are overdue.", hint: "Actions is under the charts. Leave Owner at Everyone.", why: "ACT-03, a holder for every ISMS role, and ACT-07, new dates for eight treatment actions. Both need a decision from management before the auditors come.", right: (desk, p) => actions(desk, p).filter((x) => x.name === "Overdue").map((x) => markOf("All actions", x.name)) },
    ],
    line: { ask: "Write the line your briefing opens with: what the office must have ready first, and which actions are overdue.", example: "For example: Before the auditors come, Amsterdam must test its restore procedure and train its reception team. Action ACT-21 is late and needs a new date from the Office Manager.", needs: [{ say: "The two parts of Clause 9 that are missing", from: "answer 1", any: [["internal audit", "9.2"], ["management review", "9.3"]] }, { say: "The two overdue actions, by their IDs", from: "answer 2", any: [["ACT-03"], ["ACT-07"]] }], why: { say: "What each action needs", from: "answer 2" }, model: "Before the certification body comes, the office must complete its internal audit (9.2) and its management review (9.3). Two actions are overdue and need your decision: ACT-03, a holder for every ISMS role, and ACT-07, new dates for eight treatment actions." },
  },
};
localizable(DASH_READS);

/** Where a step's reading is kept: `acks` for what is found, `answers` for the mark (and the last miss) and the line. */
export const readKey = (task: string, n: number) => `${stepKey(task, n)}#dash`;
export const lineKey = (task: string, n: number) => `${stepKey(task, n)}#dashline`;
/** The questions this learner is asked at a step: those their dashboard, as drawn, holds the answer to. */
export const asksOf = (desk: Desk, p: Progress, task: string, n: number): DashAsk[] => {
  const asks = DASH_READS[stepKey(task, n)]?.asks;
  if (!asks) return [];
  const drawn = counted(desk, p);
  return asks.filter((a) => a.right(desk, drawn).includes(a.at));
};
export const foundAsk = (p: Progress, task: string, n: number, a: DashAsk) => (p.acks?.[readKey(task, n)] ?? []).includes(a.id);
export const nextAsk = (desk: Desk, p: Progress, task: string, n: number) => asksOf(desk, p, task, n).find((a) => !foundAsk(p, task, n, a));
/** The dashboard question in hand at the learner's step: none once the step is done, or while a decision it follows is still to take. */
export function activeAsk(desk: Desk, p: Progress, here: { task: string; n: number } | null): DashAsk | undefined {
  if (!here || p.submitted[here.task] || p.done[stepKey(here.task, here.n)]) return undefined;
  if (desk.tasks[here.task].steps[here.n - 1]?.kind === "pick" && !(p.acks?.[stepKey(here.task, here.n)] ?? []).includes("checked")) return undefined;
  return nextAsk(desk, p, here.task, here.n);
}
export const LINE_WORDS = 12;
/** What a written line is checked for, each point met or not. The reason itself is not judged, only that there are words for one. */
export function lineChecks(text: string, line: NonNullable<DashRead["line"]>): { say: string; from: string; ok: boolean }[] {
  const t = text.toLowerCase();
  // A number stands by itself: "2026" does not name the score 20, nor "ACT-031" the action ACT-03.
  const names = (x: string) => new RegExp(`(?<!\\d)${x.toLowerCase().replace(/[.*+?^${}()|[\]\\]/g, "\\$&")}(?!\\d)`).test(t);
  const met = line.needs.map((n) => ({ say: n.say, from: n.from, ok: n.any.every((xs) => xs.some(names)) }));
  const words = (text.match(/[\p{L}\p{N}.-]+/gu) ?? []).length;
  return [...met, { say: `${line.why.say}, in your own words (${LINE_WORDS} words or more in all)`, from: line.why.from, ok: words >= LINE_WORDS }];
}
export const lineOk = (text: string, line: NonNullable<DashRead["line"]>) => lineChecks(text, line).every((c) => c.ok);
/** Null once the step's reading is done, or it has none; else what is left, for the disabled button. */
export function readLeft(desk: Desk, p: Progress, task: string, n: number): string | null {
  const next = nextAsk(desk, p, task, n);
  if (next) return `Answer the question on the ${dashById(next.dash)!.name} first.`;
  const line = asksOf(desk, p, task, n).length ? DASH_READS[stepKey(task, n)]?.line : undefined;
  return line && !lineOk(p.answers?.[lineKey(task, n)] ?? "", line) ? "Write the opening line from the dashboard first." : null;
}
