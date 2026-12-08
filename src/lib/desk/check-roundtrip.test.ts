// Every check the desk sends to the server, built as the desk builds it from a step filled with the key's answers, for
// the canonical learner and for renamed ones (longest and shortest organisation names, other mentee IDs, other start
// dates). "Check my answers" said "Could not check. Try again." on four steps whose answers were longer than the request
// allowed (1 Dec 2026); this proves the whole class on the client's side:
// - every per-row step (POST /me/desk/rows): the button opens once the key's answers are in (each passes the column's
//   format check and is one of the options shown), every key row is sent under the key's label, nothing the key lacks is
//   sent, and each pick, after toCanon and the case conversion, is the key's answer;
// - every decision (/me/desk/decision), Inbox message (/me/desk/message) and Tech Lab part (/me/desk/lab) has its key and
//   builds a request with the key's answer;
// - a renamed learner sends exactly what the canonical one sends.
// The requests are kept in backend/tests/desk_check_requests.json, which backend/tests/test_desk_check_roundtrip.py posts
// to the real FastAPI handlers: each must validate (no 422) and come back right. This test fails when that file is stale.
// Run: npx tsx src/lib/desk/check-roundtrip.test.ts   (WRITE=1 rewrites the backend file)
import assert from "node:assert/strict";
import { existsSync, readFileSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { camelToSnake } from "../case";
import { cellValue, derivedAt, liveRow, regKey, regOf, regRows, regStatus, withCols, type Register } from "./registers";
import { rowPicks } from "./row-picks";
import { deepMap, setDeskIdentity, toCanon, toLearner, type DeskIdentity } from "./names";
import { EMPTY } from "./progress-sync";
import { plain } from "./plain";
import { captureFilters, filterLabel, partRows, type Lab, type LabCapture, type LabState } from "./labs";
import { DOC_TEXT, loadDoc } from "./docs";
import type { Desk } from "./model";
import type { Progress } from "./progress";

const web = join(import.meta.dirname, "../../..");
const seedDir = join(web, "../backend/_seed");
const OUT = join(web, "../backend/tests/desk_check_requests.json");
const seed = (f: string) => JSON.parse(readFileSync(join(seedDir, f), "utf8"));
type RowKey = { rows: Record<string, { best: string }>; options?: string[]; any_order?: boolean };
const KEYS: Record<string, RowKey> = seed("grc101_row_keys.json");
const DECISIONS: Record<string, { best: string | null; opt: string[] }> = seed("grc101_decisions.json");
const INBOX: Record<string, { best: string }> = seed("grc101_inbox_keys.json");
const LAB_KEYS: Record<string, { parts: Record<string, { ids?: string[]; view?: string; recipe?: string; rows?: Record<string, { best: string }> }> }> = seed("grc101_lab_keys.json");
const RAW = JSON.parse(readFileSync(join(web, "public/desk/sample.json"), "utf8"));

// The desk's documents (copies are checked against them), read from public/ as the browser fetches them.
(globalThis as { fetch: unknown }).fetch = async (u: string) => {
  const f = join(web, "public", String(u).split("?")[0]);
  const t = existsSync(f) ? readFileSync(f, "utf8") : null;
  return { ok: t !== null, text: async () => t ?? "", json: async () => JSON.parse(t ?? "null") };
};

const org = (key: "A" | "B", name: string, short: string) => ({ key, name, short, domain: `${short.toLowerCase()}.example` });
const IDENTITIES: (DeskIdentity | null)[] = [
  null,
  // The longest names of each pool (backend services/desk_identity.py), another month's mentee ID, a later Monday start.
  { menteeId: "M2611-00042", orgs: [org("A", "Pellacor Contact Services", "Pellacor"), org("B", "Tavora Education Technologies", "Tavora")], start: "2026-11-02" },
  // The shortest, and a start that is not a Monday.
  { menteeId: "M2606-00001", orgs: [org("A", "Kestrava Contact Group", "Kestrava"), org("B", "Thessary Education", "Thessary")], start: "2026-11-04" },
  { menteeId: "M2612-99999", orgs: [org("A", "Larumo Customer Solutions", "Larumo"), org("B", "Pavora Learning Technologies", "Pavora")] },
];
// A key holds more rows than one learner sends where the learner chooses which rows (T11.2 step 5: one Level 1 card and
// one Level 2 card of the nine for NC-1 and NC-2): the rows sent must still be key rows.
const CHOOSES_ROWS = new Set(["T11.2-5"]);
// The step's other columns, which no key holds (a gap sentence, an owner, a date): the first value its format check takes.
const TYPED = ["Of 12 monthly restore tests at the Manila office, one has no record kept.", "None", "Yes", "2026-11-30", "2027-01-15", "Restore procedure approved, 31 January 2027; first quarterly result reported, 30 April 2027."];

const at = (id: string) => [id.slice(0, id.lastIndexOf("-")), Number(id.slice(id.lastIndexOf("-") + 1))] as const;
const parts = (cols: number[], best: string) => (cols.length > 1 ? best.split(" · ") : [best]);

function optionsOf(reg: Register, desk: Desk, p: Progress, t: string, n: number, ri: number, ci: number): string[] | undefined {
  const c = reg.cols[ci];
  return c.opts === "step" ? (desk.tasks[t].steps[n - 1]?.opt ?? undefined) : typeof c.opts === "function" ? c.opts(desk, liveRow(reg, p, t, ri), 0, p) : c.opts;
}

/** A learner's whole programme filled with the keys' answers, in their names; the requests the desk sends; what is wrong. */
async function run(identity: DeskIdentity | null) {
  setDeskIdentity(identity);
  await Promise.all([...DOC_TEXT].map((d) => loadDoc(d)));
  const r0 = deepMap(RAW, toLearner);
  const desk = { ...r0, tasks: Object.fromEntries(r0.order.map((id: string) => [id, { ...r0.tasks[id], id }])) } as Desk;
  const p = { ...structuredClone(EMPTY), grids: {} } as Progress;
  const grid = (t: string, reg: Register) => ((p.grids as Record<string, Record<string, string>>)[regKey(t, reg.code)] ??= {});
  const bad: string[] = [];
  const ids = Object.keys(KEYS);
  const lookup = (id: string, reg: Register, t: string, ri: number) => {
    const chk = reg.checkRows![at(id)[1]];
    return KEYS[id].rows[toCanon(cellValue(reg, p, t, ri, chk.ask ?? chk.label))];
  };
  const put = (id: string, reg: Register, t: string, ri: number, best: string) => {
    const chk = reg.checkRows![at(id)[1]];
    const cols = [chk.col, ...withCols(chk)];
    parts(cols, best).forEach((v, i) => { if (!reg.rows[ri]?.[cols[i]] && derivedAt(reg, p, t, ri, cols[i]) === null) grid(t, reg)[`${ri},${cols[i]}`] = toLearner(v); });
  };
  // 1. Every keyed cell. Twice: a later step's rows (`only`) can follow from an earlier one's answers.
  for (let pass = 0; pass < 2; pass++)
    for (const id of ids) {
      const [t, n] = at(id);
      const reg = regOf(t, n);
      if (!reg?.checkRows?.[n]) continue;
      regRows(reg, p, t).forEach((_, ri) => { const k = lookup(id, reg, t, ri); if (k) put(id, reg, t, ri, String(k.best)); });
    }
  // 2. A row label the learner chooses (T11.2 step 5's card, F1.3 step 5's party): the key's labels, the first each row's
  //    format check allows.
  for (const id of ids) {
    const [t, n] = at(id);
    const reg = regOf(t, n);
    const chk = reg?.checkRows?.[n];
    if (!reg || !chk) continue;
    const lc = chk.ask ?? chk.label;
    if (!Object.values(reg.steps).flat().includes(lc)) continue;
    const used = new Set<string>();
    regRows(reg, p, t).forEach((r, ri) => {
      if (!reg.mine(r, desk) || reg.rows[ri]?.[lc] || (reg.only?.[n] && !reg.only[n](r, p)) || lookup(id, reg, t, ri)) return;
      for (const l of Object.keys(KEYS[id].rows).filter((x) => !used.has(x))) {
        const was = grid(t, reg)[`${ri},${lc}`];
        grid(t, reg)[`${ri},${lc}`] = toLearner(l);
        if (reg.cells?.[lc]?.fix(toLearner(l), liveRow(reg, p, t, ri), desk, ri, 0) === null) { grid(t, reg)[`${ri},${lc}`] = was; continue; }
        used.add(l);
        put(id, reg, t, ri, String(KEYS[id].rows[l].best));
        break;
      }
    });
  }
  // 3. The other columns of every step of these registers.
  for (const id of ids) {
    const [t] = at(id);
    const reg = regOf(t, at(id)[1]);
    if (!reg) continue;
    for (const [sn, cols] of Object.entries(reg.steps))
      for (const ci of cols)
        regRows(reg, p, t).forEach((r, ri) => {
          const g = grid(t, reg);
          if (!reg.mine(r, desk) || reg.rows[ri]?.[ci] || derivedAt(reg, p, t, ri, ci) !== null || g[`${ri},${ci}`]?.trim() || reg.awaiting?.[ci]?.(liveRow(reg, p, t, ri), ri, 0)) return;
          const c = reg.cols[ci];
          const dated = typeof c.date === "function" ? c.date(liveRow(reg, p, t, ri)) : c.date;
          const tries = optionsOf(reg, desk, p, t, Number(sn), ri, ci) ?? (dated === "time" ? ["2026-11-30 09:00 UTC"] : TYPED);
          for (const v of tries) {
            g[`${ri},${ci}`] = v;
            if (reg.cells?.[ci]?.fix(v, liveRow(reg, p, t, ri), desk, ri, 0) !== null) return;
          }
          g[`${ri},${ci}`] = "";
        });
  }

  // The per-row checks.
  const rows: Record<string, unknown> = {};
  for (const id of ids) {
    const [t, n] = at(id);
    const reg = regOf(t, n);
    const chk = reg?.checkRows?.[n];
    if (!reg || !chk) { bad.push(`${id}: the key has no step on the desk that checks it`); continue; }
    if (chk.rule) { bad.push(`${id}: checked by a rule on the desk, so the key is never asked`); continue; }
    const st = regStatus(desk, p, desk.tasks[t], n);
    if (!st.ok) bad.push(`${id}: Check my answers stays disabled with the key's answers in (${st.filled} of ${st.cells} cells accepted)`);
    const body = camelToSnake(deepMap({ id, picks: rowPicks(reg, chk, desk, p, t, n).picks }, toCanon)) as { id: string; picks: { label: string; pick: string }[] };
    rows[id] = body;
    const k = KEYS[id];
    const sent = body.picks.map((x) => x.label);
    const unsent = Object.keys(k.rows).filter((l) => !sent.includes(l));
    if (unsent.length && !CHOOSES_ROWS.has(id)) bad.push(`${id}: key rows never sent, so "n of m" is short: ${unsent.join(" | ")}`);
    const stray = sent.filter((l) => !(l in k.rows));
    if (stray.length) bad.push(`${id}: labels sent that the key does not hold (dropped by the server): ${stray.join(" | ")}`);
    if (new Set(sent).size !== sent.length) bad.push(`${id}: one label sent twice`);
    for (const x of body.picks) {
      const kr = k.rows[x.label];
      if (kr && !k.any_order && plain(x.pick) !== plain(String(kr.best))) bad.push(`${id} ${x.label}: sends "${x.pick}", the key holds "${kr.best}"`);
    }
    // What the learner chose from: the key's answer is among the options drawn, and the format check keeps it as it is.
    const cols = [chk.col, ...withCols(chk)];
    regRows(reg, p, t).forEach((_, ri) => {
      const kr = lookup(id, reg, t, ri);
      if (!kr) return;
      cols.forEach((ci, i) => {
        if (reg.rows[ri]?.[ci]) return;
        const want = parts(cols, String(kr.best))[i] ?? "";
        const d = derivedAt(reg, p, t, ri, ci);
        if (d !== null) {
          if (plain(toCanon(d)) !== plain(want)) bad.push(`${id} r${ri} ${reg.cols[ci].h}: the platform writes "${d}", the key holds "${want}"`);
          return;
        }
        const v = cellValue(reg, p, t, ri, ci);
        const opts = optionsOf(reg, desk, p, t, n, ri, ci);
        if (opts && !opts.includes(v)) bad.push(`${id} r${ri} ${reg.cols[ci].h}: the key's answer "${v}" is not among the ${opts.length} options drawn`);
        const f = reg.cells?.[ci]?.fix(v, liveRow(reg, p, t, ri), desk, ri, 0);
        if (f === null) bad.push(`${id} r${ri} ${reg.cols[ci].h}: the format check refuses the key's answer "${v}"`);
        else if (f !== undefined && plain(f) !== plain(v)) bad.push(`${id} r${ri} ${reg.cols[ci].h}: leaving the cell rewrites "${v}" as "${f}"`);
      });
    });
  }

  // Decisions: every pick step with a key, its options three (the request allows A to C), the key's letter sent.
  const decisions: { id: string; pick: string }[] = [];
  for (const t of desk.order)
    for (const s of desk.tasks[t].steps.filter((x) => x.kind === "pick")) {
      const did = s.did ?? `${t}-${s.n}`;
      const k = DECISIONS[did];
      if (!k) { bad.push(`${did}: a decision step with no key, so the explanation never loads`); continue; }
      if ((s.opt?.length ?? 0) > 3) bad.push(`${did}: ${s.opt!.length} options, and the request allows A to C`);
      if (k.best) decisions.push(camelToSnake(deepMap({ id: did, pick: k.best }, toCanon)) as { id: string; pick: string });
    }
  for (const did of Object.keys(DECISIONS)) if (!decisions.some((d) => d.id === did) && DECISIONS[did].best) bad.push(`${did}: keyed, but no step on the desk sends it`);

  // Inbox messages with a reply: every one keyed, the key's reply sent.
  const messages: { id: string; pick: string }[] = [];
  for (const m of Object.values((desk as unknown as { inj: Record<string, { id: string; options?: string[] }> }).inj)) {
    if (!m.options?.length) continue;
    const k = INBOX[m.id];
    if (!k) { bad.push(`${m.id}: an Inbox message with replies and no key`); continue; }
    if (m.options.length > 4) bad.push(`${m.id}: ${m.options.length} replies, and the request allows A to D`);
    messages.push(camelToSnake(deepMap({ id: m.id, pick: k.best }, toCanon)) as { id: string; pick: string });
  }
  for (const id of Object.keys(INBOX)) if (!messages.some((m) => m.id === id)) bad.push(`${id}: keyed, but no Inbox message sends it`);

  // Tech Labs: each capture part with the key's rows and the filter its recipe sets; each rows part with the rows the desk
  // lists from the earlier parts, answered from the key, among the options drawn.
  const labs: unknown[] = [];
  for (const [lid, lk] of Object.entries(LAB_KEYS)) {
    const lab = deepMap(JSON.parse(readFileSync(join(web, `public/desk/labs/${lid}.json`), "utf8")), toLearner) as Lab;
    const state: LabState = { parts: {} };
    const caps: LabCapture[] = [];
    for (const part of lab.parts) {
      const k = lk.parts[part.id];
      if (!k) { bad.push(`${lid}/${part.id}: no key`); continue; }
      if (part.kind === "capture") {
        const view = lab.views.find((v) => v.key === k.view);
        const m = (k.recipe ?? "").match(/^On "[^"]+", (.+), then capture\.$/);
        let body = m?.[1] ?? "", q = "";
        const sq = body.match(/(?:^| and )type "([^"]+)" in Search$/);
        if (sq) { q = sq[1]; body = body.slice(0, sq.index); }
        const set = Object.fromEntries((body.replace(/^set /, "") ? body.replace(/^set /, "").split(/ and (?=[^=]+ = )/) : []).map((x) => x.split(" = ") as [string, string]));
        if (!view) { bad.push(`${lid}/${part.id}: its view ${k.view} is not in the console`); continue; }
        const c: LabCapture = { ref: `E${caps.length + 1}`, lab: lid, view: view.key, viewTitle: view.title, filter: filterLabel(view, deepMap(set, toLearner), toLearner(q)), ids: k.ids ?? [], utc: "", sha: "" };
        caps.push(c);
        state.parts[part.id] = { ref: c.ref, correct: true };
        const f = captureFilters(c.filter, view.filters);
        labs.push(camelToSnake(deepMap({ id: lid, part: part.id, view: c.view, ids: c.ids, filters: f.set, search: f.q }, toCanon)));
      } else {
        const listed = partRows(part, state, caps);
        const want = Object.keys(k.rows ?? {});
        if ([...listed].sort().join() !== [...want].sort().join()) bad.push(`${lid}/${part.id}: the desk lists ${listed.join(", ")}, the key ${want.join(", ")}`);
        for (const l of want) if (!part.options.includes(toLearner(String(k.rows![l].best)))) bad.push(`${lid}/${part.id} ${l}: the key's answer is not among the options`);
        state.parts[part.id] = { rows: Object.fromEntries(want.map((l) => [l, { pick: k.rows![l].best, best: k.rows![l].best, correct: true, why: "" }])) } as LabState["parts"][string];
        labs.push(camelToSnake(deepMap({ id: lid, part: part.id, picks: listed.map((label) => ({ label, pick: toLearner(String(k.rows?.[label]?.best ?? "")) })) }, toCanon)));
      }
    }
  }
  return { requests: { rows, decisions, messages, labs }, bad };
}

async function main() {
  const canon = await run(null);
  assert.deepEqual(canon.bad, [], canon.bad.join("\n"));
  for (const id of IDENTITIES.slice(1)) {
    const r = await run(id);
    assert.deepEqual(r.bad, [], `${id!.orgs[0].name}:\n${r.bad.join("\n")}`);
    assert.deepEqual(r.requests, canon.requests, `${id!.orgs[0].name}: a renamed learner sends something the canonical one does not`);
  }
  setDeskIdentity(null);
  const text = `${JSON.stringify(canon.requests, null, 1)}\n`;
  if (process.env.WRITE) writeFileSync(OUT, text);
  assert.equal(existsSync(OUT) ? readFileSync(OUT, "utf8") : "", text, "backend/tests/desk_check_requests.json is stale: run WRITE=1 npx tsx src/lib/desk/check-roundtrip.test.ts, then the backend's tests/test_desk_check_roundtrip.py");
  const n = canon.requests;
  console.log(`check round trip ok: ${Object.keys(n.rows).length} row steps, ${n.decisions.length} decisions, ${n.messages.length} messages, ${n.labs.length} lab parts, ${IDENTITIES.length} identities`);
}
// No top-level await: tsx runs this file as CommonJS.
main().catch((e) => {
  console.error(e);
  process.exit(1);
});
