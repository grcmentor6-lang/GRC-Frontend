// Owner, 2 Dec 2026: "check with every possibility of unique accounts, and check that the documents hold reference to
// every answer". A learner account gets its own desk identity (names.ts): two organisation names from the backend's pools
// of nine (services/desk_identity.py POOL_A / POOL_B), a mentee ID, and a start date that moves the programme calendar.
// The content and the server's keys are canonical (GlobalConnect, LearnTech, M2610-00001, Mon 05 Oct 2026). Past bug class:
// a canonical-only test passed while a renamed learner was asked for a value their documents no longer showed.
//
// 1. EVERY identity, at the level of the strings that carry names (the answer keys: row labels and picks, decisions, Inbox
//    replies, lab keys, knowledge-check bank): a string's swap depends only on the terms inside it, so each string is run
//    over every combination of the dimensions it names (A slot 9, B slot 9, mentee ID, start date), which is the full
//    cross-product for it. Each must map to the learner and back unchanged, and leave no canonical name, ID or calendar
//    phrase behind.
// 2. A SAMPLE of whole identities (every pool member in both slots, every mentee ID, every start date, pairwise): the real
//    loadDesk and loadDoc, then for each step with a key, its expected answers as that learner gives them are looked for in
//    what the step shows and cites (its own text, its register, the cited sections of its documents, the rules, pages,
//    datasets and screens it names, then, one level weaker, the rest of those documents). An answer found for the canonical
//    learner and not for this one is a failure. Pick answers are also checked to be among the options drawn.
//    Decisions, Inbox replies, lab recipes, the Onboarding record's expected values and typed file names get the same.
// 3. Dates: every start of two years, and the weekday / month-end / leap-day / year-boundary cases, against the calendar
//    screens, and the plan's dates (local time, model.ts) against the calendar's (UTC, names.ts) under several time zones.
// 4. Canonical calendar dates left in the content of a learner whose calendar is not the canonical one (advisory list).
//
// Run: npx tsx src/lib/desk/every-identity-answers.test.ts      (EVERY_ID_FULL=1 runs a larger sample of part 2)
// Writes the full failure list as JSON to the path in EVERY_ID_OUT, if set. Reads backend files only.
import assert from "node:assert/strict";
import { existsSync, readFileSync, readdirSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { CANONICAL, CANONICAL_START, calDay, calIso, calMonths, calWeekday, calWeekdayDmy, calendarTerms, deepMap, setDeskIdentity, swapper, toCanon, toLearner, week12, type DeskIdentity } from "./names";
import { dmy, dueDate, loadDesk, onCalendar, screenOf, startOf, testDue, type Desk, type Task } from "./model";
import { DOC_TEXT, loadDoc, pick as pickSections, type DocSection } from "./docs";
import { REGISTERS, STUDY, BRIEFS, regOf, withCols, type Register } from "./registers";
import { stepSourceList } from "./step-sources";
import { canonAt, optionOrder, reorderStep } from "./option-order";
import { rmfExpected, fileNameOk, fileExts } from "./forms";
import { captureFilters, filterLabel, filterValues, labRows, type Lab } from "./labs";
import { plain } from "./plain";
import type { Progress } from "./progress";

const web = join(import.meta.dirname, "../../..");
const backend = join(web, "../backend");
const seedDir = join(backend, "_seed");
if (!existsSync(seedDir) || !existsSync(join(backend, "app/services/desk_identity.py"))) {
  console.log("every identity answers skipped: no backend checkout beside web");
  process.exit(0);
}
const seed = (f: string) => JSON.parse(readFileSync(join(seedDir, f), "utf8"));
const FULL = !!process.env.EVERY_ID_FULL;

// Course content is fetched by the desk; here it is read from public/, as the browser would be served it.
(globalThis as { fetch: unknown }).fetch = async (u: string) => {
  const f = join(web, "public", String(u).split("?")[0]);
  const t = existsSync(f) ? readFileSync(f, "utf8") : null;
  return { ok: t !== null, text: async () => t ?? "", json: async () => JSON.parse(t ?? "null") };
};

// ───────────────────────────────────────────────────────────────────────────────────────── the identity space
// backend/app/services/desk_identity.py: the pools, the ID format, the domain rule. Read from the source, not copied.
const py = readFileSync(join(backend, "app/services/desk_identity.py"), "utf8");
const poolOf = (name: string): [string, string][] => {
  const body = py.match(new RegExp(`^${name} = \\[([\\s\\S]*?)^\\]`, "m"))?.[1] ?? "";
  return [...body.matchAll(/\("([^"]+)", "([^"]+)"\)/g)].map((m) => [m[1], m[2]]);
};
const POOL_A = poolOf("POOL_A"), POOL_B = poolOf("POOL_B");
assert.equal(POOL_A.length, 9, "pool A is no longer nine names: the identity space moved");
assert.equal(POOL_B.length, 9, "pool B is no longer nine names: the identity space moved");
assert.equal(POOL_A[0][0], CANONICAL.orgs[0].name);
assert.equal(POOL_B[0][0], CANONICAL.orgs[1].name);
assert.ok(py.includes('"domain": f"{short.lower()}.example"'), "the domain rule changed: update orgOf below");
assert.ok(py.includes('f"M{created_at:%y%m}-{ordinal:05d}"'), "the mentee ID format changed: update IDS below");
assert.ok(/h\[0\] % len\(POOL_A\)/.test(py) && /h\[1\] % len\(POOL_B\)/.test(py), "the pair is no longer picked as one name from each pool");
const orgOf = (key: "A" | "B", [name, short]: [string, string]) => ({ key, name, short, domain: `${short.toLowerCase()}.example` });
// M<YY><MM>-<ordinal, at least 5 digits>: the signup month and the signup order. A year after 2026, other months, and the
// ordinal's sixth digit (:05d pads, never cuts) are all reachable.
const IDS = ["M2610-00001", "M2601-00002", "M2606-00042", "M2611-00007", "M2612-99999", "M2701-10000", "M3003-00300", "M2610-100000"];
for (const id of IDS) assert.match(id, /^M\d{4}-\d{5,}$/);

// Start dates (users.start_date, any day): every weekday, month ends, a year boundary inside the 12 weeks, a leap day in the
// 12 weeks, week 12 in another year, week 12 on a month's last days (T7.2's "+1 / +6 months" clamp), and the canonical start.
const iso = (d: Date) => calIso(d);
const addDays = (s: string, n: number) => iso(calDay(s, n));
const STARTS: string[] = [
  CANONICAL_START,
  ...Array.from({ length: 7 }, (_, i) => addDays("2026-11-02", i)), // Mon 2 Nov .. Sun 8 Nov: every weekday
  "2026-10-31", "2026-11-30", "2026-12-31", "2027-01-31", "2027-02-28", "2027-03-31", "2027-04-30", "2027-05-31", "2027-06-30", "2027-07-31", "2027-08-31", "2027-09-30", "2027-10-31", "2027-11-30", // month ends
  "2026-12-28", "2026-12-29", "2027-01-01", // week 1 ends in the next year
  "2026-11-30", "2026-10-19", // week 12 opens 2027-02-15 / 2027-01-04
  "2028-01-31", "2028-02-01", "2028-02-28", "2028-02-29", "2028-03-01", // a leap day inside the 12 weeks, and as the start
  "2027-12-20", "2027-12-31", // week 12 in 2028
  addDays("2026-11-15", 0), // week 12 opens 2027-01-31
  addDays("2027-06-15", 0), // week 12 opens 2027-08-31: +6 months is 2028-02-29
  addDays("2027-06-14", 0), // week 12 opens 2027-08-30: +6 months clamps to 2028-02-29
  addDays("2028-06-15", 0), // week 12 opens 2028-08-31: +6 months clamps to 2029-02-28
  addDays("2027-01-13", 0), // week 12 opens 2027-03-31: +1 month clamps to 2027-04-30
  "2026-06-01", "2026-08-31", "2027-03-01", "2029-02-28", "2032-02-29", "2030-02-04",
];
const STARTS_U = [...new Set(STARTS)];
{
  const w12 = (s: string) => iso(week12(s));
  const has = (f: (s: string) => boolean, why: string) => assert.ok(STARTS_U.some(f), `the start dates do not cover: ${why}`);
  has((s) => calDay(s, 0).getUTCDay() === 1, "a Monday");
  for (let d = 0; d < 7; d++) has((s) => calDay(s, 0).getUTCDay() === d, `weekday ${d}`);
  has((s) => calDay(s, 0).getUTCFullYear() !== calDay(s, 83).getUTCFullYear(), "a year boundary inside the 12 weeks");
  has((s) => w12(s).slice(0, 4) !== s.slice(0, 4), "week 12 in another year than the start");
  has((s) => Array.from({ length: 84 }, (_, i) => addDays(s, i)).includes("2028-02-29"), "a leap day inside the 12 weeks");
  has((s) => s === "2028-02-29", "a leap day as the start");
  has((s) => iso(calMonths(week12(s), 1)).slice(8) !== w12(s).slice(8), "a month clamp (T7.2 +1 month)");
  has((s) => iso(calMonths(week12(s), 6)).slice(8) !== w12(s).slice(8), "a month clamp (T7.2 +6 months)");
  for (const m of ["01", "02", "03", "04", "05", "06", "07", "08", "09", "10", "11", "12"]) has((s) => s.slice(5, 7) === m && ["28", "29", "30", "31"].includes(s.slice(8)), `a month end in ${m}`);
}
const identity = (a: number, b: number, id = CANONICAL.menteeId, start = CANONICAL_START): DeskIdentity =>
  ({ menteeId: id, orgs: [orgOf("A", POOL_A[a]), orgOf("B", POOL_B[b])], ...(start !== CANONICAL_START ? { start } : {}) });
const tag = (a: number, b: number, id: string, start: string) => `${POOL_A[a][1]}/${POOL_B[b][1]} ${id} from ${start}`;

// ───────────────────────────────────────────────────────────────────────────────────────── every expected answer
const KEYS: Record<string, { rows: Record<string, { best: string }>; options?: string[]; any_order?: boolean }> = seed("grc101_row_keys.json");
const DECISIONS: Record<string, { best: string | null; opt: string[] }> = seed("grc101_decisions.json");
const INBOX: Record<string, { best: string }> = seed("grc101_inbox_keys.json");
const LAB_KEYS: Record<string, { parts: Record<string, { ids?: string[]; view?: string; recipe?: string; rows?: Record<string, { best: string }> }> }> = seed("grc101_lab_keys.json");
const KC = seed("grc101_kc_keys.json");
const at = (id: string) => [id.slice(0, id.lastIndexOf("-")), Number(id.slice(id.lastIndexOf("-") + 1))] as const;

// Every string of every key file: the answers a learner gives, the options they choose from, the texts that quote them.
const keyStrings = new Set<string>();
(function grab(v: unknown): void {
  if (typeof v === "string") keyStrings.add(v);
  else if (Array.isArray(v)) v.forEach(grab);
  else if (v && typeof v === "object") Object.entries(v).forEach(([k, x]) => (keyStrings.add(k), grab(x)));
})([KEYS, DECISIONS, INBOX, LAB_KEYS, KC]);

// The strings the swap can change, and which of the four dimensions each names.
const word = (t: string) => new RegExp(`(?<![A-Za-z0-9])${t.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")}(?![A-Za-z0-9])`);
const anyOf = (ts: string[]) => new RegExp(`(?<![A-Za-z0-9])(?:${ts.map((t) => t.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")).join("|")})(?![A-Za-z0-9])`);
const [cA, cB] = CANONICAL.orgs;
const DIM = {
  A: anyOf([cA.name, cA.name.replace(/ /g, "_"), cA.short, cA.domain]),
  B: anyOf([cB.name, cB.name.replace(/ /g, "_"), cB.short, cB.domain]),
  I: anyOf([CANONICAL.menteeId]),
  S: anyOf(calendarTerms(CANONICAL_START)),
};
const dimsOf = (s: string) => (Object.keys(DIM) as (keyof typeof DIM)[]).filter((k) => DIM[k].test(s)).join("");

// ───────────────────────────────────────────────────────────────────────────────────────── failures
type Fail = { cat: string; where: string; expected: string; find: string; ids: string[]; n: number };
const FAILS = new Map<string, Fail>();
function fail(cat: string, where: string, expected: string, find: string, who: string) {
  const k = `${cat}|${where}|${expected}`;
  const f = FAILS.get(k) ?? { cat, where, expected, find, ids: [], n: 0 };
  f.n++;
  if (f.ids.length < 4) f.ids.push(who);
  FAILS.set(k, f);
}
const STAT: Record<string, number> = {};
const stat = (k: string, n = 1) => (STAT[k] = (STAT[k] ?? 0) + n);

// ───────────────────────────────────────────────────────────────────────────────────────── part 1: every identity, every key string
{
  const groups = new Map<string, string[]>();
  for (const s of keyStrings) {
    const d = dimsOf(s);
    if (d) groups.set(d, [...(groups.get(d) ?? []), s]);
  }
  let strings = 0, runs = 0, identities = 0;
  for (const [dims, list] of groups) {
    const rng = (k: string, all: number[]) => (dims.includes(k) ? all : [0]);
    const nine = Array.from({ length: 9 }, (_, i) => i);
    for (const a of rng("A", nine))
      for (const b of rng("B", nine))
        for (const id of dims.includes("I") ? IDS : [CANONICAL.menteeId])
          for (const st of dims.includes("S") ? STARTS_U : [CANONICAL_START]) {
            const who = identity(a, b, id, st);
            const f = swapper(CANONICAL, who), g = swapper(who, CANONICAL);
            const mine = new Set(who.orgs.flatMap((o) => [o.name, o.name.replace(/ /g, "_"), o.short, o.domain]).concat(who.menteeId, ...calendarTerms(st)));
            const gone = [
              ...(a ? [cA.name, cA.name.replace(/ /g, "_"), cA.short, cA.domain] : []), ...(b ? [cB.name, cB.name.replace(/ /g, "_"), cB.short, cB.domain] : []),
              ...(id !== CANONICAL.menteeId ? [CANONICAL.menteeId] : []), ...(st !== CANONICAL_START ? calendarTerms(CANONICAL_START) : []),
            ].filter((t) => !mine.has(t));
            const left = gone.length ? anyOf(gone) : null;
            identities++;
            for (const s of list) {
              runs++;
              const L = f(s);
              if (g(L) !== s) fail("key string does not map to the learner and back", "answer keys", s.slice(0, 160), L.slice(0, 160), tag(a, b, id, st));
              if (left?.test(L)) fail("canonical name, ID or calendar phrase left in a key string", "answer keys", s.slice(0, 160), L.slice(0, 160), tag(a, b, id, st));
            }
          }
    strings += list.length;
  }
  stat("part1 key strings naming an identity term", strings);
  stat("part1 identity combinations run (summed over signatures)", identities);
  stat("part1 string x identity checks", runs);
  stat("part1 distinct key strings in all", keyStrings.size);
}

// ───────────────────────────────────────────────────────────────────────────────────────── part 2: the learner's own copy
const norm = (s: string) =>
  plain(s.replace(/\\([~.<>&#_*|-])/g, "$1").replace(/<\/?[a-z][^>]*>/gi, " ").replace(/\*\*/g, "").replace(/[|•]/g, " "));

type Item = { id: string; t: string; n: number; kind: "label" | "pick"; canon: string; part?: number };
// Every row of every row-checked step: the label the learner copies or types, and the pick(s) they choose.
const ITEMS: Item[] = [];
for (const [id, k] of Object.entries(KEYS)) {
  const [t, n] = at(id);
  for (const [label, r] of Object.entries(k.rows)) {
    ITEMS.push({ id, t, n, kind: "label", canon: label });
    ITEMS.push({ id, t, n, kind: "pick", canon: String(r.best) });
  }
}

const Pcan = { done: {}, picks: {}, answers: {}, acks: {}, submitted: {}, msgs: {}, grids: {}, logs: {}, decisions: {}, rowChecks: {} } as unknown as Progress;
const tryIt = <T,>(f: () => T): T | undefined => { try { return f(); } catch { return undefined; } };

/** What a step's screen draws to choose from: its own options, the register column's list, or a function of the row. */
function optionsDrawn(reg: Register | undefined, desk: Desk, t: string, n: number, ci: number): string[] {
  if (!reg) return [];
  const c = reg.cols[ci];
  if (!c) return [];
  if (c.opts === "step") return desk.tasks[t].steps[n - 1]?.opt ?? [];
  if (Array.isArray(c.opts)) return c.opts;
  if (typeof c.opts === "function") {
    const f = c.opts;
    return [...new Set(reg.rows.flatMap((r) => tryIt(() => f(desk, r.map(String), 0, Pcan)) ?? []))];
  }
  return [];
}

type Level = 0 | 1 | 2; // 0 not found, 1 found in a cited document outside the cited sections, 2 found where the step points
type Corpus = { strict: string[]; lenient: string[] };

async function learnerSide(id: DeskIdentity | null) {
  setDeskIdentity(null);
  setDeskIdentity(id);
  const desk = await loadDesk();
  const docs = new Map<string, DocSection[]>();
  await Promise.all([...DOC_TEXT].map(async (d) => docs.set(d, await loadDoc(d))));
  const cache = new Map<string, string>();
  const memo = (k: string, f: () => string) => cache.get(k) ?? (cache.set(k, f()), cache.get(k)!);
  const js = (v: unknown) => norm(JSON.stringify(v ?? ""));

  const corpus = (t: string, n: number): Corpus => {
    const task = { ...desk.tasks[t], id: t } as Task;
    const step = task.steps[n - 1];
    const strict: string[] = [memo(`step ${t}-${n}`, () => js({ ...task, steps: [step] }))];
    const lenient: string[] = [];
    const reg = regOf(t, n);
    if (reg) strict.push(memo(`reg ${t}-${n}`, () => js([reg.cols.map((c) => c.h), reg.rows, reg.cols.map((c) => c.what)])));
    for (const x of stepSourceList(task, n)) {
      if (x.k === "doc") {
        const secs = docs.get(x.id);
        if (secs) {
          strict.push(...(x.secs.length ? x.secs.flatMap((c) => pickSections(secs, c)) : secs).map((s) => memo(`sec ${x.id}#${s.num}`, () => norm(`${s.title}\n${s.body}`))));
          lenient.push(memo(`doc ${x.id}`, () => norm(secs.map((s) => `${s.title}\n${s.body}`).join("\n"))));
        } else stat("sources: a cited document with no text on the desk (headings only)");
      } else if (x.k === "rule") strict.push(memo(`rule ${x.id}`, () => js(desk.rules[x.id])));
      else if (x.k === "page") strict.push(memo(`page ${x.id}`, () => js(desk.pages[x.id])));
      else if (x.k === "ds") strict.push(memo(`ds ${x.id}`, () => js(desk.ds[x.id])));
      else if (x.k === "tool") {
        strict.push(memo(`tp ${x.id}#${t}`, () => js(screenOf(desk, x.id, t))));
        // A screen built live from the task list or the Inbox (ToolMock.dyn): its source is the content it is built from.
        const dyn = screenOf(desk, x.id, t)?.dyn;
        if (dyn === "tasks") strict.push(memo("dyn tasks", () => js({ w: desk.weeks, t: Object.fromEntries(desk.order.map((k) => [k, { ...desk.tasks[k], steps: undefined }])) })));
        if (dyn === "inbox") strict.push(memo("dyn inbox", () => js(desk.inj)));
      } else if (x.k === "own") {
        const r = regOf(x.task, x.step);
        if (r) strict.push(memo(`own ${x.task}-${x.step}`, () => js(r.rows)));
      }
    }
    return { strict, lenient };
  };
  const level = (c: Corpus, e: string): Level => {
    const q = norm(e);
    if (!q) return 2;
    if (c.strict.some((s) => s.includes(q))) return 2;
    return c.lenient.some((s) => s.includes(q)) ? 1 : 0;
  };
  return { desk, docs, corpus, level, js };
}

type Side = Awaited<ReturnType<typeof learnerSide>>;

/** Everything part 2 learns about one identity, as plain values so it can be compared with the canonical learner's. */
async function inspect(who: DeskIdentity | null, label: string) {
  const side = await learnerSide(who);
  const { desk } = side;
  const out = { levels: new Map<string, Level>(), notOptions: new Set<string>(), info: new Map<string, { drawn: boolean; inOptions: boolean }>(), sup: new Map<string, boolean>() };
  const per = new Map<string, Corpus>();
  const cor = (t: string, n: number) => per.get(`${t}-${n}`) ?? (per.set(`${t}-${n}`, side.corpus(t, n)), per.get(`${t}-${n}`)!);

  // 2a. every row key
  for (const it of ITEMS) {
    const reg = regOf(it.t, it.n);
    const chk = reg?.checkRows?.[it.n];
    if (!desk.tasks[it.t]?.steps[it.n - 1]) { fail("a keyed step is not on the desk", it.id, it.canon, "", label); continue; }
    const e = toLearner(it.canon);
    const cols = chk ? [chk.col, ...withCols(chk)] : [];
    const parts = it.kind === "pick" && cols.length > 1 ? e.split(" · ") : [e];
    parts.forEach((x, pi) => {
      const key = `${it.id}|${it.kind}${pi ? pi : ""}|${it.canon}`;
      const lv = side.level(cor(it.t, it.n), x);
      out.levels.set(key, lv);
      out.sup.set(key, lv > 0);
      if (it.kind === "pick" && reg && chk) {
        const drawn = optionsDrawn(reg, desk, it.t, it.n, cols[pi]);
        if (drawn.length && !drawn.includes(x)) out.notOptions.add(`${it.id}|${x}`);
        out.info.set(key, { drawn: drawn.length > 0, inOptions: drawn.includes(x) });
        if (drawn.includes(x)) out.sup.set(key, true);
      }
    });
  }
  return { ...out, side };
}

async function main() {
  const canon = await inspect(null, "canonical");
  // What the canonical learner cannot find in their documents is not an identity failure: it is listed for reviewers.
  const canonMiss = [...canon.levels].filter(([, l]) => l === 0).map(([k]) => k);
  // For the reviewers: per step, what the canonical learner cannot find by text. A pick that is one of the options drawn is a
  // choice (reasoning); a pick with no options drawn that is not in the sources is a typed value to read; a label not found is a row to read.
  const missBy: Record<string, { labels: string[]; picksChoice: number; picksTyped: string[] }> = {};
  for (const k of canonMiss) {
    const [sid, kind, ...rest] = k.split("|");
    const m = (missBy[sid] ??= { labels: [], picksChoice: 0, picksTyped: [] });
    if (kind === "label") m.labels.push(rest.join("|"));
    else if (canon.info.get(k)?.inOptions) m.picksChoice++;
    else m.picksTyped.push(rest.join("|"));
  }
  stat("part2 canonical misses: labels not found in the step's sources", canonMiss.filter((k) => k.split("|")[1] === "label").length);
  stat("part2 canonical misses: picks that are one of the options drawn (a choice)", canonMiss.filter((k) => k.split("|")[1] !== "label" && canon.info.get(k)?.inOptions).length);
  stat("part2 canonical misses: picks not among drawn options and not in the sources", canonMiss.filter((k) => k.split("|")[1] !== "label" && !canon.info.get(k)?.inOptions).length);
  stat("part2 expected answers (labels and picks, canonical)", canon.levels.size);
  stat("part2 found where the step points (canonical)", [...canon.levels.values()].filter((l) => l === 2).length);
  stat("part2 found only elsewhere in a cited document (canonical)", [...canon.levels.values()].filter((l) => l === 1).length);
  stat("part2 not found in text (canonical): chosen from options, or need reasoning", canonMiss.length);
  stat("part2 pick answers not among the options drawn (canonical)", canon.notOptions.size);
  // Not a failure for a learner: with no progress to draw from, a few option lists (a derived or earlier-answer list) are empty or
  // short here, as for the canonical learner. check-roundtrip.test.ts proves those with the key's answers entered.

  // The sample of whole identities: every pool member in both slots, every ID, every start, pairwise.
  const sample: [number, number, string, string][] = [];
  const N = FULL ? 6 : 3;
  for (let r = 0; r < N; r++)
    for (let a = 0; a < 9; a++) for (let b = 0; b < 9; b++) sample.push([a, b, IDS[(a * 9 + b + r) % IDS.length], STARTS_U[(a * 9 + b * 5 + r * 7) % STARTS_U.length]]);
  STARTS_U.forEach((s, i) => sample.push([(i * 4 + 1) % 9, (i * 7 + 2) % 9, IDS[i % IDS.length], s]));
  IDS.forEach((id, i) => sample.push([(i + 3) % 9, (i * 2 + 5) % 9, id, STARTS_U[(i * 11) % STARTS_U.length]]));
  // The extremes: longest names of each pool with the longest ID, shortest with the shortest.
  const longest = (p: [string, string][]) => p.reduce((m, x, i) => (x[0].length > p[m][0].length ? i : m), 0);
  const shortest = (p: [string, string][]) => p.reduce((m, x, i) => (x[0].length < p[m][0].length ? i : m), 0);
  sample.push([longest(POOL_A), longest(POOL_B), "M2610-100000", "2028-02-29"], [shortest(POOL_A), shortest(POOL_B), "M2601-00002", "2026-12-31"]);
  const done = new Set<string>();
  const run = sample.filter((s) => (done.has(s.join("|")) ? false : (done.add(s.join("|")), true)));
  stat("part2 identities run in full", run.length);
  const used = { A: new Set<number>(), B: new Set<number>(), I: new Set<string>(), S: new Set<string>() };

  const leakTerms = (a: number, b: number, id: string, st: string, who: DeskIdentity) => {
    const mine = new Set(who.orgs.flatMap((o) => [o.name, o.name.replace(/ /g, "_"), o.short, o.domain]).concat(who.menteeId, ...calendarTerms(st)));
    return [
      ...(a ? [cA.name, cA.name.replace(/ /g, "_"), cA.short, cA.domain] : []), ...(b ? [cB.name, cB.name.replace(/ /g, "_"), cB.short, cB.domain] : []),
      ...(id !== CANONICAL.menteeId ? [CANONICAL.menteeId] : []), ...(st !== CANONICAL_START ? calendarTerms(CANONICAL_START) : []),
    ].filter((t) => !mine.has(t));
  };

  // The canonical calendar as strings a learner reads (part 4).
  const monShort = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];
  const calForms = (s: string) => {
    const out: { form: string; strong: boolean }[] = [];
    for (let k = 0; k < 91; k++) {
      const d = calDay(s, k);
      out.push({ form: calWeekday(d), strong: true }, { form: calWeekday(d, false), strong: true }, { form: calWeekdayDmy(d).slice(4), strong: true }, { form: iso(d), strong: false });
    }
    return out;
  };
  const canonForms = calForms(CANONICAL_START);
  const strongRe = anyOf(canonForms.filter((f) => f.strong).map((f) => f.form));
  const isoRe = anyOf(canonForms.filter((f) => !f.strong).map((f) => f.form));
  void monShort;
  let walked = false;
  const dateLeaks = new Map<string, { strong: boolean; n: number; examples: string[] }>();

  const t0 = Date.now();
  for (const [a, b, id, st] of run) {
    used.A.add(a); used.B.add(b); used.I.add(id); used.S.add(st);
    const who = identity(a, b, id, st);
    const label = tag(a, b, id, st);
    const isCanon = a === 0 && b === 0 && id === CANONICAL.menteeId && st === CANONICAL_START; // loadDesk serves the file as it is
    const cur = await inspect(who, label);
    const { desk } = cur.side;
    assert.equal(desk.mentee, id, `${label}: the desk header does not carry the learner's mentee ID`);

    // 2a. against the canonical learner
    for (const [k, lv] of cur.levels) {
      const base = canon.levels.get(k)!;
      if (lv < base) {
        const [sid, kind, ...rest] = k.split("|");
        fail(`answer the canonical learner finds in the step's sources is ${lv ? "only outside the cited sections" : "missing"} for this learner`, sid, toLearner(rest.join("|")).slice(0, 200), base === 2 ? "its cited sources" : "a cited document", label);
        void kind;
      }
    }
    for (const [k, sp] of canon.sup) if (sp && !cur.sup.get(k)) { const [sid, , ...rest] = k.split("|"); fail("answer the canonical learner can confirm (in the step's sources or among its options) cannot be confirmed for this learner", sid, toLearner(rest.join("|")).slice(0, 200), "its sources or options", label); }
    for (const k of cur.notOptions) if (!canon.notOptions.has(k)) fail("pick answer is not among the options the screen draws, for this learner", k.split("|")[0], k.split("|")[1], "the options of the step", label);

    // 2b. decisions: the key's option is among the options the step shows, and the learner's letter lands on it
    for (const t of desk.order)
      for (const s of desk.tasks[t].steps.filter((x) => x.kind === "pick")) {
        const did = s.did ?? `${t}-${s.n}`;
        const k = DECISIONS[did];
        if (!k?.best) continue;
        const idx = "ABCDEF".indexOf(k.best);
        stat("part2 decision checks", 1);
        if (!s.opt || s.opt[idx] === undefined) { fail("decision key letter has no option on the step", did, k.best, "", label); continue; }
        if (toLearner(k.opt[idx]) !== s.opt[idx]) fail("decision: the key's option text is not the step's option text, in the learner's names", did, toLearner(k.opt[idx]).slice(0, 160), s.opt[idx].slice(0, 160), label);
      }
    // 2c. Inbox replies
    for (const m of Object.values((desk as unknown as { inj: Record<string, { id: string; options?: string[]; notice?: string }> }).inj)) {
      if (!m.options?.length) continue;
      const k = INBOX[m.id];
      if (!k) { fail("an Inbox message with replies has no key", m.id, "", "", label); continue; }
      stat("part2 inbox reply checks", 1);
      if (m.options["ABCDEF".indexOf(k.best)] === undefined && /^[A-F]$/.test(k.best)) fail("Inbox key letter has no reply on the message", m.id, k.best, "", label);
    }
    // 2d. the Onboarding record: what each row says on the screen it is copied from
    {
      const s0 = startOf(st);
      const e0 = rmfExpected(desk, s0, 0);
      const org = JSON.stringify(desk.tp["home|My Organisation"] ?? "") + JSON.stringify(desk.orgs);
      const [A, B] = [desk.orgs.A, desk.orgs.B];
      stat("part2 onboarding-record values", 6);
      if (!org.includes(A.name) || !org.includes(B.name)) fail("Onboarding record: an organisation name is not on My Organisation", "F1.1 Onboarding record", `${A.name} / ${B.name}`, "home|My Organisation", label);
      if (e0[0] !== A.name || e0[2] !== B.name) fail("Onboarding record: the expected organisation name is not the learner's", "F1.1 Onboarding record", `${e0[0]} / ${e0[2]}`, `${A.name} / ${B.name}`, label);
      if (!org.includes(e0[1]) || !org.includes(e0[3])) fail("Onboarding record: an expected office is not on My Organisation", "F1.1 Onboarding record", `${e0[1]} / ${e0[3]}`, "home|My Organisation", label);
      const cal = JSON.stringify(desk.tp["home|Calendar"]?.pl ?? "");
      if (!cal.includes(e0[5]) && !cal.includes(calWeekday(calDay(st, 0)))) fail("Onboarding record: the start date it expects is not on Home > Calendar", "F1.1 Onboarding record", e0[5], "home|Calendar", label);
      const folders = rmfExpected(desk, s0, 1);
      if (!folders.every((f) => f.startsWith(`/${id}/`))) fail("Onboarding record: a folder path does not start with the learner's mentee ID", "F1.1 Onboarding record", folders.join(" ; "), id, label);
    }
    // 2e. typed file names: <mentee ID>_<task>_<code>_v1.<ext> is accepted, and the canonical one is not (it is not theirs)
    for (const t of desk.order) {
      const task = { ...desk.tasks[t], id: t } as Task;
      for (const sub of task.subs) {
        const ext = fileExts(task, sub.code)[0];
        if (!ext) continue;
        stat("part2 typed file names", 1);
        if (!fileNameOk(desk, task, sub.code, `${id}_${t}_${sub.code}_v1.${ext}`)) fail("a file name with the learner's mentee ID is refused", `${t} ${sub.code}`, `${id}_${t}_${sub.code}_v1.${ext}`, "", label);
        if (id !== CANONICAL.menteeId && fileNameOk(desk, task, sub.code, `${CANONICAL.menteeId}_${t}_${sub.code}_v1.${ext}`)) fail("a file name with the canonical mentee ID is accepted", `${t} ${sub.code}`, "", "", label);
      }
    }
    // 2f. Tech Labs: the recipe's filters are offered, leave exactly the key's rows, and the rows-part answers are among the options
    for (const [lid, lk] of Object.entries(LAB_KEYS)) {
      const lab = deepMap(JSON.parse(readFileSync(join(web, `public/desk/labs/${lid}.json`), "utf8")), toLearner) as Lab;
      for (const part of lab.parts) {
        const k = lk.parts[part.id];
        if (!k) continue;
        stat("part2 lab parts", 1);
        if (part.kind === "capture") {
          const view = lab.views.find((v) => v.key === k.view);
          const m = (k.recipe ?? "").match(/^On "[^"]+", (.+), then capture\.$/);
          if (!view || !m) { fail("lab: the recipe's tab or shape is not on the console", `${lid}/${part.id}`, k.recipe ?? "", "", label); continue; }
          let body = m[1], q = "";
          const sq = body.match(/(?:^| and )type "([^"]+)" in Search$/);
          if (sq) { q = sq[1]; body = body.slice(0, sq.index); }
          const set = Object.fromEntries((body.replace(/^set /, "") ? body.replace(/^set /, "").split(/ and (?=[^=]+ = )/) : []).map((x) => x.split(" = ") as [string, string]));
          const want = deepMap(set, toLearner), qq = toLearner(q);
          for (const [c, v] of Object.entries(want)) if (!filterValues(view, c).includes(v)) fail("lab: the recipe's filter value is not offered by the drop-down", `${lid}/${part.id}`, `${c} = ${v}`, filterValues(view, c).join(" | ").slice(0, 160), label);
          const got = labRows(view, want, qq).map((r) => r[0]).sort().join(",");
          const keyIds = [...(k.ids ?? [])].sort().join(",");
          if (got !== keyIds) fail("lab: applying the recipe does not leave exactly the key's rows", `${lid}/${part.id}`, keyIds.slice(0, 200), got.slice(0, 200), label);
          const f = captureFilters(filterLabel(view, want, qq), view.filters);
          if (JSON.stringify(Object.fromEntries(f.set)) !== JSON.stringify(want) || f.q !== qq) fail("lab: the capture's filter text does not read back as the recipe", `${lid}/${part.id}`, JSON.stringify(want), JSON.stringify(f), label);
        } else for (const [row, r] of Object.entries(k.rows ?? {})) if (!part.options.includes(toLearner(String(r.best)))) fail("lab: the key's answer is not among the options", `${lid}/${part.id} ${row}`, toLearner(String(r.best)), part.options.join(" | "), label);
      }
    }
    // 2g. nothing canonical is left in the learner's copy: the desk, the documents, the labs, the answer texts
    {
      const gone = leakTerms(a, b, id, st, who);
      if (gone.length) {
        const re = new RegExp(gone.map((t) => t.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")).join("|"), "i");
        const hit = (name: string, text: string) => { const m = text.match(re); if (m) fail("a canonical name, ID or calendar phrase is left in the learner's copy", name, m[0], text.slice(Math.max(0, m.index! - 50), m.index! + 60).replace(/\s+/g, " "), label); };
        hit("sample.json (desk content)", JSON.stringify(desk));
        for (const [d, secs] of cur.side.docs) hit(`docs/${d}.md`, secs.map((s) => `${s.title}\n${s.body}`).join("\n"));
        for (const f of readdirSync(join(web, "public/desk/labs"))) hit(`labs/${f}`, JSON.stringify(deepMap(JSON.parse(readFileSync(join(web, "public/desk/labs", f), "utf8")), toLearner)));
        hit("registers, briefs, study prompts", JSON.stringify([REGISTERS, BRIEFS, STUDY]));
        hit("answer keys in the learner's names", JSON.stringify(deepMap(KEYS, toLearner)));
        hit("knowledge-check bank in the learner's names", JSON.stringify(deepMap(KC, toLearner)));
      }
    }
    // 2h. option order: a learner's shuffled letters still land on the key's option
    for (const t of desk.order)
      for (const s of desk.tasks[t].steps.filter((x) => x.kind === "pick" && x.opt)) {
        const did = s.did ?? `${t}-${s.n}`, k = DECISIONS[did];
        if (!k?.best) continue;
        const o = optionOrder(id, did, s.opt!.length);
        if ([...o].sort().join() !== s.opt!.map((_, i) => i).join()) { fail("option order is not a permutation", did, id, o.join(), label); continue; }
        const d = o.findIndex((_, i) => canonAt(o, i) === k.best);
        const w = reorderStep(s.w, s.opt!, o);
        if (s.w.includes("Options:") && w.includes("Options:") && !w.includes(`${"ABCDEF"[d]}) ${s.opt![o[d]]}`)) fail("option order: the shown letter does not lead to the key's option in the step text", did, `${k.best} -> ${"ABCDEF"[d]}`, "", label);
        stat("part2 option-order checks", 1);
      }
    // 4. canonical-calendar dates left in a learner whose calendar is not the canonical one
    if (st !== CANONICAL_START) {
      const walked0 = walked;
      walked = true;
      const walk = (v: unknown, path: string): void => {
        if (typeof v === "string") {
          for (const [re, strong] of [[strongRe, true], [isoRe, false]] as const)
            for (const m of v.matchAll(new RegExp(re.source, "g"))) {
              const top = path.split(".").slice(0, 3).join(".");
              const kk = `${strong ? "S" : "I"}|${path.split(".").slice(0, 2).join(".")}`;
              const e = dateLeaks.get(kk) ?? { strong, n: 0, examples: [] };
              e.n++;
              if (e.examples.length < 3) e.examples.push(`${top}: ${m[0]} ... ${v.slice(Math.max(0, m.index! - 30), m.index! + 40).replace(/\s+/g, " ")}`);
              dateLeaks.set(kk, e);
            }
        } else if (Array.isArray(v)) v.forEach((x, i) => walk(x, `${path}.${i}`));
        else if (v && typeof v === "object") for (const [k, x] of Object.entries(v)) walk(x, path ? `${path}.${k}` : k);
      };
      // One non-canonical start is enough: the canonical strings the swap does not move are the same for every such learner.
      if (!walked0) walk({ weeks: desk.weeks, inj: desk.inj, tasks: Object.fromEntries(desk.order.map((t) => [t, { ...desk.tasks[t], steps: desk.tasks[t].steps.map((s) => ({ t: s.t, w: s.w, o: s.o, opt: s.opt })) }])), tp: Object.fromEntries(Object.entries(desk.tp).filter(([k]) => k !== "home|Calendar" && k !== "learn|Knowledge Checks")), cards: desk.cards, help: desk.help }, "");
    }
    // The calendar screens carry this learner's dates
    for (let w = 1; w <= 12; w++) {
      const r = (desk.tp["home|Calendar"].pl as { r: string[][] }).r.find((x) => x[0] === `W${w}`);
      const want = isCanon ? calWeekday(calDay(st, 7 * (w - 1))) : calWeekdayDmy(calDay(st, 7 * (w - 1)));
      if (r?.[1] !== want) fail("Home > Calendar does not carry this learner's week start", `W${w}`, want, String(r?.[1]), label);
      const k = (desk.tp["learn|Knowledge Checks"].pl as { r: string[][] }).r.find((x) => Number(x[0]) === w);
      const due = isCanon ? calWeekday(calDay(st, 7 * w - 1), false) : calWeekdayDmy(calDay(st, 7 * w - 1));
      if (k && k[2] !== due) fail("Knowledge Checks does not carry this learner's due date", `W${w}`, due, String(k[2]), label);
    }
  }
  // Control: the same check must fail on a copy that was NOT swapped (canonical documents, a renamed learner's answers).
  {
    const who = identity(1, 6, "M2611-00007", "2027-03-01");
    setDeskIdentity(null);
    setDeskIdentity(who);
    const bearing = ITEMS.filter((i) => dimsOf(i.canon) && canon.sup.get(`${i.id}|${i.kind}|${i.canon}`)).map((i) => ({ i, e: toLearner(i.canon) }));
    const all = ITEMS.filter((i) => dimsOf(i.canon));
    const unswapped = await learnerSide(null);
    const lost = bearing.filter(({ i, e }) => {
      const reg = regOf(i.t, i.n), chk = reg?.checkRows?.[i.n];
      const inOpt = i.kind === "pick" && !!reg && !!chk && optionsDrawn(reg, unswapped.desk, i.t, i.n, chk.col).includes(e);
      return !inOpt && unswapped.level(unswapped.corpus(i.t, i.n), e) === 0;
    }).length;
    const byText = bearing.filter((x) => canon.levels.get(`${x.i.id}|${x.i.kind}|${x.i.canon}`)! > 0).length;
    stat("identity-bearing expected answers (labels and picks naming a mentee ID, organisation, or date)", all.length);
    stat("  of those confirmable for the canonical learner (text or options)", bearing.length);
    stat("  of those confirmed by text in the sources", byText);
    stat("control: of the confirmable, missed by an unswapped copy (the check can see a missing swap)", lost);
    assert.ok(bearing.length >= 50 && lost >= bearing.length * 0.8, `the control sees too little: ${lost} of ${bearing.length}`);
  }
  setDeskIdentity(null);
  stat("part2 seconds", Math.round((Date.now() - t0) / 1000));
  stat("part2 distinct pool A members used", used.A.size);
  stat("part2 distinct pool B members used", used.B.size);
  stat("part2 distinct mentee IDs used", used.I.size);
  stat("part2 distinct start dates used", used.S.size);
  for (const [k, v] of dateLeaks) if (v.strong) fail("canonical weekday-date left in a learner copy whose calendar is not the canonical one", k.slice(2), v.examples[0].slice(0, 160), "the learner's own calendar date", `${v.n} places`);
  const isoOnly = [...dateLeaks].filter(([, v]) => !v.strong);
  stat("part4 advisory: bare ISO dates inside the canonical 12 weeks, in places (scenario or calendar?)", isoOnly.reduce((s, [, v]) => s + v.n, 0));

  // ─────────────────────────────────────────────────────────────────────────────── part 3: dates
  // Every start of two years, then the special ones: the calendar's own invariants and the T7.2 phrases.
  const all = [...new Set([...Array.from({ length: 731 }, (_, i) => addDays("2026-10-05", i)), ...STARTS_U])];
  const sample0 = JSON.parse(readFileSync(join(web, "public/desk/sample.json"), "utf8")) as Desk;
  for (const s of all) {
    const terms = calendarTerms(s);
    if (new Set(terms.slice(0, 12)).size !== 12) fail("calendar: two week phrases are the same", s, "", "", s);
    const w12 = week12(s);
    if (iso2(calDay(s, 77)) !== iso2(w12)) fail("calendar: week 12 is not 77 days after the start", s, "", "", s);
    const m6 = calMonths(w12, 6), m1 = calMonths(w12, 1);
    if (!(m1 > w12 && m6 > m1)) fail("calendar: week 12 + 1 month / + 6 months out of order", s, "", "", s);
    for (let w = 1; w <= 12; w++) if (calDay(s, 7 * (w - 1)).getUTCDay() !== calDay(s, 0).getUTCDay()) fail("calendar: a week does not open on the weekday of the start", s, "", "", s);
    // the screens, the way loadDesk dates them
    const d = onCalendar(structuredClone(sample0), s);
    for (let w = 1; w <= 12; w++) {
      const r = (d.tp["home|Calendar"].pl as { r: string[][] }).r.find((x) => x[0] === `W${w}`)!;
      if (r[1] !== calWeekdayDmy(calDay(s, 7 * (w - 1)))) fail("calendar screen: week start", s, `W${w}`, r[1], s);
    }
    stat("part3 start dates", 1);
  }
  // The plan's dates (model.ts, local time) and the calendar's (names.ts, UTC) are one calendar, in every time zone a learner may be in.
  const zones = ["UTC", "Asia/Manila", "Asia/Kolkata", "Asia/Dubai", "Africa/Lagos", "Europe/London", "Europe/Berlin", "America/New_York", "America/Los_Angeles", "America/Sao_Paulo", "Australia/Sydney", "Pacific/Auckland"];
  const keep = process.env.TZ;
  const days = [...new Set(Object.values(sample0.tasks).map((t) => t.dueDay))];
  const tzBad = new Map<string, number>();
  for (const z of zones) {
    process.env.TZ = z;
    for (const s of STARTS_U) {
      const st = startOf(s);
      for (const dd of days) {
        const local = dmy(dueDate(st, dd));
        const utc = calWeekdayDmy(calDay(s, dd)).slice(4);
        stat("part3 plan-date checks", 1);
        if (local !== utc) { tzBad.set(z, (tzBad.get(z) ?? 0) + 1); if (tzBad.get(z) === 1) fail("plan date (local time, model.ts dueDate) differs from the calendar's (UTC)", `time zone ${z}`, `${utc} (calendar, due day ${dd})`, `${local} (plan)`, `start ${s}`); }
      }
      for (let w = 1; w <= 12; w++) {
        const local = dmy(testDue(st, w)), utc = calWeekdayDmy(calDay(s, 7 * w - 1)).slice(4);
        stat("part3 plan-date checks", 1);
        if (local !== utc) { tzBad.set(z, (tzBad.get(z) ?? 0) + 1); if (tzBad.get(z) === 1) fail("test due date (local time, model.ts testDue) differs from the calendar's (UTC)", `time zone ${z}`, `${utc} (Knowledge Checks, week ${w})`, `${local} (testDue)`, `start ${s}`); }
      }
    }
  }
  if (keep === undefined) delete process.env.TZ; else process.env.TZ = keep;
  for (const [z, n] of tzBad) stat(`part3 time zone ${z}: plan dates that differ from the calendar`, n);

  // ─────────────────────────────────────────────────────────────────────────────── part 5: the pool does not collide with the content
  {
    const raw = [readFileSync(join(web, "public/desk/sample.json"), "utf8"), JSON.stringify([...keyStrings]), ...readdirSync(join(web, "public/desk/docs")).map((f) => readFileSync(join(web, "public/desk/docs", f), "utf8"))].join("\n");
    const own = new Set([...POOL_A.slice(1), ...POOL_B.slice(1)].flatMap(([n, s]) => [n, s, `${s.toLowerCase()}.example`]));
    for (const t of own) if (word(t).test(raw)) fail("a pool name already appears in the canonical content (a swap back would rewrite it)", "content", t, "", "pool");
    const ids = new Set([...raw.matchAll(/(?<![A-Za-z0-9])M\d{4}-\d{5,}(?![A-Za-z0-9])/g)].map((m) => m[0]));
    ids.delete(CANONICAL.menteeId);
    for (const x of ids) fail("a mentee-ID-shaped string other than the canonical one is in the content", "content", x, "", "content");
    stat("part5 pool names checked against the content", own.size);
  }

  // ─────────────────────────────────────────────────────────────────────────────── the report
  const fails = [...FAILS.values()].sort((x, y) => x.cat.localeCompare(y.cat) || x.where.localeCompare(y.where));
  if (process.env.EVERY_ID_OUT) writeFileSync(process.env.EVERY_ID_OUT, JSON.stringify({ stat: STAT, fails, missBy }, null, 1));
  for (const [k, v] of Object.entries(STAT)) console.log(`${k}: ${v}`);
  const cats = new Map<string, Fail[]>();
  for (const f of fails) cats.set(f.cat, [...(cats.get(f.cat) ?? []), f]);
  for (const [c, l] of cats) {
    console.log(`\nFAIL ${c}: ${l.length} distinct (${l.reduce((s, x) => s + x.n, 0)} occurrences)`);
    for (const f of l.slice(0, 12)) console.log(`   [${f.where}] expected ${JSON.stringify(f.expected)} ; ${f.find ? `look in ${JSON.stringify(f.find)}` : ""} ; e.g. ${f.ids.join(" | ")}`);
  }
  assert.equal(fails.length, 0, `${fails.length} distinct failures (${cats.size} kinds)`);
  console.log("every identity answers ok");
}
const iso2 = (d: Date) => d.toISOString();
main().catch((e) => {
  console.error(e);
  process.exit(1);
});
