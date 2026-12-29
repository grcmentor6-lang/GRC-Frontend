import type { Desk } from "./model";
import type { Progress } from "./progress";
import { REGISTERS, SPRINTS, band, kpiBounds, standing } from "./registers";

/**
 * The desk's dashboards: a learner's own register rows, counted (docs/CHARTS_AND_TABLES_PLAN.md).
 *
 * One rule keeps answers safe: **a table is counted only once its task is handed in**. A chart drawn earlier could
 * answer a step (T4.1 step 1 asks which scores are Low to Critical; T12.1 step 1 asks each action's status), so a
 * dashboard opens at `after`, and every other table inside it waits for its own task. Values are read through
 * `standing`, as every later task reads them: where a check corrected a row, the corrected value counts. That value
 * is already on the learner's screen; no key is read here.
 */
export type Tone = "good" | "warn" | "bad" | "crit" | "none" | "l1" | "l2" | "l3" | "l4";
export interface Row { id: string; title: string; status: string; tone: Tone; meta?: string; mine?: boolean }
export interface Part { name: string; tone: Tone; rows: Row[] }
/** One stacked bar. `waits`: the task that fills it, while that task is not handed in. */
export interface Bar { label: string; sub?: string; parts: Part[]; waits?: string }

export interface DashDef { id: "risk" | "controls" | "clauses" | "suppliers" | "findings" | "measures" | "summary"; name: string; /** The task handed in, or the step ("T12.1-3") checked, that opens it. */ after: string; shows: string; /** The tasks whose tables it counts. */ from: string[] }
/** Tool key → its dashboard, in the order the Dashboards tool lists them: the page for management first (owner, 29 Dec 2026). */
export const DASHES: Record<string, DashDef> = {
  "risk|Mitigation Tracker": { id: "summary", name: "Management summary", after: "T12.1-3", shows: "your whole programme on one page, ready to print", from: ["T12.1"] },
  "risk|Score Risk": { id: "risk", name: "Risk dashboard", after: "T4.1", shows: "a heatmap of the office's risks before and after treatment, with your own three once you add them", from: ["T4.2", "T5.1"] },
  "frameworks|Map Control": { id: "controls", name: "Controls dashboard", after: "T3.2", shows: "all 93 controls by status, their maturity sprint by sprint, and which have evidence", from: [...SPRINTS].sort((a, b) => a.n - b.n).map((s) => s.task) },
  "frameworks|Gap Finder": { id: "clauses", name: "Clauses dashboard", after: "F2.2", shows: "clauses 4 to 10 by status and maturity level", from: ["F2.2"] },
  "vendors|Contract & DPA Check": { id: "suppliers", name: "Suppliers dashboard", after: "T7.2", shows: "which contract clauses each supplier covers, falls short on or is missing", from: ["T7.2"] },
  "testing|Test Plan": { id: "findings", name: "Findings dashboard", after: "T9.1", shows: "what your tests and reviews found, and where each action stands", from: ["T9.1", "T9.2", "T10.1", "T10.2", "T11.2", "T12.1"] },
  "policies|New from Template": { id: "measures", name: "Measures dashboard", after: "T11.1", shows: "each of your five measures against its target", from: ["T11.1"] },
};
/**
 * Step → the dashboard worth a look while doing it: offered in the step's window, never required, never scored. Only
 * steps whose answer the dashboard does not state (T11.1 step 4 asks for the lowest controls, so it gets none).
 */
export const DASH_FOR: Record<string, DashDef["id"]> = {
  "T5.1-1": "risk", // which risks sit above the appetite, before the plan is written
  "T5.2-11": "clauses", // the gaps the objectives answer
  "T11.2-1": "controls", // audits are planned by how each area is doing (Clause 9.2.2)
  "T12.1-4": "summary", // ready for Stage 1, and why
  "T12.1-5": "measures", // the roadmap's measures against their targets
  "T12.2-2": "summary", // the briefing for management
};
export const dashById = (id: string) => Object.values(DASHES).find((d) => d.id === id);
export const dashOpen = (p: Progress, d: DashDef) => (d.after.includes("-") ? !!p.done[d.after] || !!p.submitted[d.after.split("-")[0]] : !!p.submitted[d.after]);
/** "after you submit T4.1", in words. */
export const dashWhen = (d: DashDef) => { const [t, n] = d.after.split("-"); return n ? `after you complete ${t} step ${n}` : `after you submit ${t}`; };

const TONE: Record<string, Tone> = {
  Implemented: "good", "Partially implemented": "warn", "Not implemented": "bad", "Not applicable": "none",
  "Fully met": "good", "Partially met": "warn", "Not met": "bad",
  Covered: "good", "Falls short": "warn", Missing: "bad", "Not required": "none",
  "Good practice": "good", Gap: "bad", "Within SLA": "good", Breach: "bad", Compliant: "good", Drift: "bad", Pass: "good", Deviation: "bad",
  Conforming: "good", OFI: "none", "Minor NC": "warn", "Major NC": "bad", Closed: "good", Open: "warn", Overdue: "bad",
  Low: "good", Medium: "warn", High: "bad", Critical: "crit", Green: "good", Amber: "warn", Red: "bad",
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

/** A register's rows once its task is handed in; [] before. `at` reads a cell as it stands. */
function table(desk: Desk, p: Progress, key: string, own = false): { row: string[]; at: (ci: number) => string }[] {
  const task = key.split(" ")[0], reg = REGISTERS[key];
  if (!reg || !p.submitted[task]) return [];
  return reg.rows.map((row, ri) => ({ row, at: (ci: number) => standing(reg, p, task, ri, ci).trim() })).filter((x) => !own || reg.mine(x.row, desk));
}
/** Rows with a value in the status cell; an empty one (work saved before the column existed) is not counted. */
const rowsOf = (xs: ReturnType<typeof table>, f: (x: ReturnType<typeof table>[number]) => Row) => xs.map(f).filter((r) => r.status);

// ---- Risk
export const APPETITE = 11; // rule R08: the office's LOW-criticality appetite
export interface Risk { id: string; title: string; mine: boolean; before: [number, number]; after: [number, number]; plan: string }
const score = (v: string): [number, number] => { const m = v.match(/^(\d) × (\d)/); return m ? [Number(m[1]), Number(m[2])] : [0, 0]; };
export function risks(desk: Desk, p: Progress): Risk[] {
  const given = (desk.tp["risk|Score Risk"]?.pl.r as string[][] | undefined) ?? [];
  const plan = new Map(table(desk, p, "T5.1", true).map((x) => [x.at(1), x.at(4)]));
  return [
    ...given.map((r) => ({ id: r[0], title: r[1], mine: false, before: [Number(r[2]), Number(r[3])] as [number, number], after: [Number(r[5]), Number(r[6])] as [number, number], plan: r[9] })),
    ...table(desk, p, "T4.2 RR").map((x) => ({ id: x.at(0), title: x.at(2) || x.at(1), mine: true, before: score(x.at(3)), after: score(x.at(6)), plan: plan.get(x.at(0)) ?? "" })),
  ].filter((r) => r.before[0] && r.after[0]);
}
export const riskRow = (r: Risk, when: "before" | "after"): Row => { const s = r[when][0] * r[when][1]; const b = band(s); return { id: r.id, title: r.title, status: b, tone: toneOf(b), meta: `${r[when][0]} × ${r[when][1]} = ${s}`, mine: r.mine }; };
export const RATINGS = ["Low", "Medium", "High", "Critical"];

// ---- Controls
export const STATUSES = ["Implemented", "Partially implemented", "Not implemented", "Not applicable"];
export const WAITING = "Not reached yet";
const LEVELS = ["Level 1", "Level 2", "Level 3", "Level 4"];
export const THEMES: [string, string][] = [["A.5", "Organisational"], ["A.6", "People"], ["A.7", "Physical"], ["A.8", "Technological"]];
export interface Control { id: string; title: string; status: string; level: string; evidence: string; sprint: string; task: string }
export function controls(desk: Desk, p: Progress): Control[] {
  return [...SPRINTS].sort((a, b) => a.n - b.n).flatMap((s) => {
    const reg = REGISTERS[`${s.task} CIT`];
    if (!reg) return [];
    const sprint = `Sprint ${s.label ?? s.n}`;
    if (!p.submitted[s.task]) return reg.rows.filter((r) => reg.mine(r, desk)).map((r) => ({ id: r[1], title: r[2], status: WAITING, level: WAITING, evidence: "", sprint, task: s.task }));
    return table(desk, p, `${s.task} CIT`, true).map((x) => ({ id: x.at(1), title: x.at(2), status: x.at(6).replace(/^Not applicable.*/, "Not applicable") || WAITING, level: x.at(7).match(/^Level \d/)?.[0] ?? (x.at(7) ? "Not applicable" : WAITING), evidence: x.at(8), sprint, task: s.task }));
  });
}
const controlRow = (c: Control): Row => ({ id: c.id, title: c.title, status: c.status, tone: toneOf(c.status), meta: `${c.sprint} · ${c.task}` });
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
  const all = rowsOf(xs, row(3));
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
  return { label, sub: task, waits: p.submitted[task] ? undefined : task, parts: group(xs, order) };
});
/** The action tracker, with each action's owner in `meta`. */
export const actions = (desk: Desk, p: Progress): Part[] => group(rowsOf(table(desk, p, "T12.1"), (x) => { const v = x.at(7).split(" — ")[0]; return { id: x.at(0), title: x.at(2), status: v, tone: toneOf(v), meta: x.at(3) }; }), ["Closed", "Open", "Overdue"]);

// ---- Measures (T11.1)
export interface Measure { control: string; name: string; value: number; target: number; floor: number; status: string; todo: string }
export const measures = (desk: Desk, p: Progress): Measure[] =>
  table(desk, p, "T11.1 DASH", true).flatMap((x) => { const b = kpiBounds(x.at(6)), v = parseFloat(x.at(5)); return b && !Number.isNaN(v) ? [{ control: x.at(2), name: x.at(3), value: v, target: b[0], floor: b[1], status: x.at(7), todo: x.at(9) }] : []; });
