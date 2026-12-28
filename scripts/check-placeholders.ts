/**
 * The example text in the answer boxes, checked (owner, 28 Dec 2026). Fails on: a typed box with no placeholder; a
 * length or long-dash rule broken; an organisation named; an answer from the backend keys, or a run of the programme's
 * own documents, inside a placeholder.   npx tsx scripts/check-placeholders.ts
 *
 * Reads the key files from ../backend on disk only. Nothing from them is written anywhere.
 */
import { existsSync, readdirSync, readFileSync, statSync } from "node:fs";
import { join } from "node:path";
import type { Progress } from "../src/lib/desk/progress";
import { REGISTERS } from "../src/lib/desk/registers";

const WEB = join(import.meta.dirname, "..");
const BACKEND = join(WEB, "..", "backend");
const read = (p: string) => readFileSync(p, "utf8");
const files = (dir: string, re: RegExp): string[] =>
  readdirSync(dir).flatMap((f) => (statSync(join(dir, f)).isDirectory() ? files(join(dir, f), re) : re.test(f) ? [join(dir, f)] : []));
const desk = JSON.parse(read(join(WEB, "public/desk/sample.json")));
const fails: string[] = [];
const found: { at: string; text: string }[] = [];

// 1. Every typed register cell has its example, from the content.
const PH: Record<string, string> = desk.placeholders ?? {};
/** Columns with no options that the platform always writes: never an input. */
const WRITTEN = new Set(["T8.2 OBL|4", "T8.2 OBL|5", "T10.2 SAMPLE|1", "T6.1|7"]);
const noRows = { grids: {}, answers: {}, picks: {}, acks: {}, logs: {}, done: {} } as unknown as Progress;
const typed = new Set<string>();
for (const [k, reg] of Object.entries(REGISTERS)) {
  for (const [n, cols] of Object.entries(reg.steps)) {
    const step = desk.tasks[k.split(" ")[0]]?.steps.find((s: { n: number }) => s.n === Number(n));
    const rows = reg.grow ? [reg.cols.map(() => "")] : reg.rows.filter((r) => reg.mine(r, desk));
    for (const ci of cols) {
      const c = reg.cols[ci];
      if (!c || c.auto || c.date === true || c.date === "none" || c.date === "time" || WRITTEN.has(`${k}|${ci}`)) continue;
      const open = rows.some((r) => {
        if (r[ci] || (reg.only?.[Number(n)] && !reg.only[Number(n)](r, noRows))) return false;
        const opts = c.opts === "step" ? step?.opt : typeof c.opts === "function" ? c.opts(desk, r, Number(n), noRows) : c.opts;
        return !opts && !(typeof c.date === "function" && c.date(r));
      });
      if (open) typed.add(`${k}|${ci}`);
    }
  }
}
for (const key of typed) if (!PH[key]) fails.push(`no placeholder for the typed column ${key}`);
for (const [key, text] of Object.entries(PH)) {
  if (!typed.has(key.split("|").slice(0, 2).join("|"))) fails.push(`${key}: no typed column takes this placeholder`);
  found.push({ at: key, text });
}

// 2. The boxes written in the components: each has a placeholder; each literal one is checked too.
const components = [...files(join(WEB, "src/components/desk"), /\.tsx$/), ...files(join(WEB, "src/components/app/workspaces"), /\.tsx$/)];
let boxes = 0;
for (const f of components) {
  const src = read(f);
  const name = f.slice(WEB.length + 1).replace(/\\/g, "/");
  for (const m of src.matchAll(/<(input|textarea|ExInput|ExTextarea)\b(?:[^<>]|=>|<(?=\s)|(?<==)>| > |>=|(?<= )> )*?\/>/g)) {
    const tag = m[0];
    if (/type="(checkbox|radio|range|search|number|datetime-local|date|file)"|type=\{c\.type === "number"[^}]*\}(?!.*placeholder)/.test(tag)) continue;
    boxes++;
    if (!/\bplaceholder=/.test(tag)) fails.push(`${name}:${src.slice(0, m.index).split("\n").length}: a typed box has no placeholder`);
  }
  for (const m of src.matchAll(/placeholder(?:="|=\{"|: ")((?:[^"\\\n]|\\.)*)"|placeholder=\{`([^`]*)`\}/g)) {
    const text = (m[1] ?? m[2]).replace(/\\n/g, "\n").replace(/\\'/g, "'").replace(/\$\{[^}]*\}/g, "x");
    if (!/aria-label="Search|^Search /.test(text)) found.push({ at: `${name}:${src.slice(0, m.index).split("\n").length}`, text });
  }
  // the two attribute-less forms: a map of options, and an example handed to a component as its hint
  for (const m of src.matchAll(/"(For example: [^"\n]*)"/g)) if (!found.some((x) => x.text === m[1])) found.push({ at: name, text: m[1] });
}
for (const m of read(join(WEB, "src/lib/desk/copied.ts")).matchAll(/"(For example: [^"]*)";/g)) found.push({ at: "src/lib/desk/copied.ts", text: m[1] });

// 3. What may never appear: organisation names, the keys' answers, the documents' own words.
const norm = (s: string) => ` ${(s.toLowerCase().match(/[\p{L}\p{N}]+/gu) ?? []).join(" ")} `;
const orgs = [...Object.values(desk.orgs as Record<string, { name?: string; office?: string }>).flatMap((o) => [o.name, o.office]), "GlobalConnect", "LearnTech", "SecureIT", "SITL", "Manila", "Amsterdam", "Warsaw"]
  .filter((x): x is string => !!x && x.length > 3);

const answers = new Set<string>();
const ANSWER = new Set(["best", "answer", "accept", "accepted", "also", "correct", "ids", "rows_ok", "ok"]);
const walk = (x: unknown, key: string) => {
  if (typeof x === "string") { if (ANSWER.has(key)) answers.add(x); }
  else if (Array.isArray(x)) x.forEach((v) => walk(v, key));
  else if (x && typeof x === "object") for (const [k, v] of Object.entries(x)) walk(v, ANSWER.has(k) ? k : key);
};
const keyFiles = [...files(join(BACKEND, "_seed"), /^grc101_.*\.json$/), ...files(join(BACKEND, "scripts"), /^li101_written.*\.json$/)];
if (!keyFiles.length || !existsSync(join(BACKEND, "_seed/grc101_row_keys.json"))) fails.push("the backend key files are not beside web/: the leak check cannot run");
for (const f of keyFiles) walk(JSON.parse(read(f)), "");

const content = { ...desk, placeholders: undefined };
const corpus = norm(
  [JSON.stringify(content), ...[...files(join(WEB, "public/desk"), /\.json$/)].filter((f) => !f.endsWith("sample.json")).map(read), ...files(join(WEB, "src/lib/desk"), /^li-.*\.json$/).map(read), read(join(WEB, "src/lib/desk/registers.ts"))].join(" "),
);
const RUN = 6;

for (const { at, text } of found) {
  const bad = (why: string) => fails.push(`${at}: ${why}: ${JSON.stringify(text.slice(0, 80))}`);
  const long = text.startsWith("For example: ");
  const body = text.replace(/^(For example: |e\.g\. )/, "");
  if (/[‒-―]/.test(text)) bad("a long dash");
  if (long && (text.length < 150 || text.length > 350)) bad(`a long example is ${text.length} characters, not 150 to 350`);
  else if (!long && text.startsWith("e.g. ") && text.length > 60) bad("a format hint over 60 characters");
  else if (!long && !text.startsWith("e.g. ") && !text.startsWith("As x shows it")) bad('neither "For example:" nor "e.g."');
  for (const o of orgs) if (norm(text).includes(norm(o))) bad("names an organisation or office");
  for (const a of answers) {
    const n = norm(a);
    const words = n.trim().split(" ");
    const telling = (words.length >= 2 && n.length >= 10) || (/\d/.test(n) && /[1-9]/.test(n) && n.trim().length >= 3);
    if (norm(body) === n || (telling && norm(text).includes(n))) { bad("holds an answer from the keys"); break; }
  }
  const w = norm(body).trim().split(" ");
  for (let i = 0; long && i + RUN <= w.length; i++) if (corpus.includes(` ${w.slice(i, i + RUN).join(" ")} `)) { bad(`repeats the programme's own words ("${w.slice(i, i + RUN).join(" ")}")`); break; }
  if (!long && /[1-9]/.test(body) && corpus.includes(norm(body))) bad("a value from the programme's documents");
}

console.log(`${boxes} typed boxes in components, ${typed.size} typed register columns, ${found.length} placeholders, ${answers.size} key answers, ${keyFiles.length} key files`);
if (fails.length) { console.log([...new Set(fails)].join("\n")); process.exit(1); }
console.log("placeholders: ok");
