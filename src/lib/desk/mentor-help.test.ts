// The AI mentor's hooks into the desk (mentor-help.ts): the per-question miss count, "Ask the mentor why" after two misses,
// the question it fills in, and where each source the mentor names opens.
// Run: npx tsx src/lib/desk/mentor-help.test.ts
import assert from "node:assert/strict";
import { existsSync, readFileSync } from "node:fs";
import { join } from "node:path";
import { ASK_AFTER, labWhy, missKey, missesOf, offerWhy, rowWhy, sourceTarget, studyWhy, withMiss } from "./mentor-help";
import { EMPTY } from "./progress-sync";
import { DOC_TEXT } from "./docs";
import type { Desk } from "./model";
import type { Progress } from "./progress";

const desk = JSON.parse(readFileSync(join(import.meta.dirname, "../../../public/desk/sample.json"), "utf8")) as Desk;
const P = (over: Partial<Progress> = {}): Progress => ({ ...EMPTY, ...over });

// ---- the miss counter: per question, in `answers`, under the key the server reads (backend tutor.MISSES)
const sk = "T3.2-3";
assert.equal(missKey(sk, "SoD"), "T3.2-3#misses.SoD");
let p = P();
assert.equal(missesOf(p, sk, "SoD"), 0);
p = withMiss(p, sk, "SoD", "2,3");
assert.equal(missesOf(p, sk, "SoD"), 1);
assert.equal(p.answers[`${sk}#miss`], "2,3", "the last miss is still the cell the hint is shown for");
p = withMiss(p, sk, "SoD", "4,3");
assert.equal(missesOf(p, sk, "SoD"), 2);
assert.equal(missesOf(p, sk, "F"), 0, "another question's count is its own");
assert.equal(missesOf(withMiss(p, sk, "F", "0,1"), sk, "SoD"), 2, "a miss on another question leaves this one's alone");
assert.equal(missesOf(P({ answers: { [missKey(sk, "SoD")]: "junk" } }), sk, "SoD"), 0, "an unreadable count is 0");
assert.equal(missesOf(P({ answers: { [missKey(sk, "SoD")]: "-3" } }), sk, "SoD"), 0);

// ---- the threshold: two misses on the same question
assert.equal(ASK_AFTER, 2);
assert.equal(offerWhy(undefined), false);
assert.equal(offerWhy(0), false);
assert.equal(offerWhy(1), false);
assert.equal(offerWhy(2), true);
assert.equal(offerWhy(5), true);
assert.equal(offerWhy(missesOf(withMiss(P(), sk, "SoD", "1,1"), sk, "SoD")), false, "one miss is not enough");
assert.equal(offerWhy(missesOf(p, sk, "SoD")), true, "two misses on the same question are");

// ---- the question it fills in: the question, the cell clicked and what the check said; never over the 600-character box
const q = studyWhy("Click the owner role of the control whose page asks for a compensating control.", "CISO", "Read the third requirement on each LI task page, then look in column C.");
assert.equal(q, 'Question: Click the owner role of the control whose page asks for a compensating control.\nI clicked "CISO", and the check says: "Not that cell. Read the third requirement on each LI task page, then look in column C." Why is that wrong?');
const long = studyWhy("x".repeat(900), "y".repeat(400), "z".repeat(400));
assert.ok(long.length <= 600 && long.includes("Why is that wrong?"), "a long question is cut, and the ask survives");
assert.equal(rowWhy("A.5.3", "Implemented"), 'On row A.5.3 I chose "Implemented" and it was marked wrong. Why?');
assert.equal(rowWhy("A.5.3", ""), 'On row A.5.3 I chose "nothing" and it was marked wrong. Why?');
assert.ok(rowWhy("x".repeat(900), "y".repeat(900)).length <= 600);
const lq = labWhy("LedgerSim", 4, "Bank-detail changes by that account", "E3", "Reviewed by is set, and this question does not filter on it: set it back to All.");
assert.equal(lq, 'LedgerSim question 4 (Bank-detail changes by that account): I checked my capture E3, and the console says: "Reviewed by is set, and this question does not filter on it: set it back to All." Why is that wrong?');
assert.match(lq, /\bquestion 4\b/, "the server reads the part from \"question N\" (tutor._LAB_Q)");

// ---- sources: each pattern the packs and the model use, to where the desk opens it
const T = (s: string) => sourceTarget(s, desk);
assert.deepEqual(T("Policies › Policy Library › SITL-POL-006 (Access Control and Identity Management Policy), Section 9 Framework mapping"), { kind: "view", item: { kind: "doc", id: "SITL-POL-006#9" } });
assert.deepEqual(T("SITL-POL-006 Section 7.1"), { kind: "view", item: { kind: "doc", id: "SITL-POL-006#7.1" } });
assert.deepEqual(T("Policies › Policy Library › SITL-POL-024, Section 3.1"), { kind: "view", item: { kind: "doc", id: "SITL-POL-024#3.1" } });
assert.deepEqual(T("SITL-POL-010 Sections 7.1 and 10"), { kind: "view", item: { kind: "doc", id: "SITL-POL-010#7.1,10" } });
assert.deepEqual(T("SITL-POL-010 Sections 6.2–6.4"), { kind: "view", item: { kind: "doc", id: "SITL-POL-010#6.2–6.4" } });
assert.deepEqual(T("Policies › Policy Library › SITL-POL-006"), { kind: "tool", key: "doc|SITL-POL-006" }, "no section: the document's window");
assert.deepEqual(T("Learn › Reference pages › LI-A.5.3"), { kind: "tool", key: "page|LI-A.5.3" });
assert.deepEqual(T("LI-A.5.3"), { kind: "tool", key: "page|LI-A.5.3" });
assert.deepEqual(T("Learn › Reference pages › LI-Q fixed questions"), { kind: "tool", key: "page|LI-Q fixed questions" });
const rule = Object.keys(desk.rules)[0];
assert.deepEqual(T(`Learn › Rule tables › ${rule} (${desk.rules[rule][0]})`), { kind: "view", item: { kind: "rule", id: rule } });
assert.deepEqual(T(`Rule ${rule}`), { kind: "view", item: { kind: "rule", id: rule } });
assert.deepEqual(T("Dataset SPR-01"), { kind: "view", item: { kind: "ds", id: "SPR-01" } });
assert.deepEqual(T("Your own work · T3.1 step 7 (POL-SET), in 02_Working"), { kind: "task", task: "T3.1", step: 7 });
assert.deepEqual(T("Your own work › T3.1 step 7"), { kind: "task", task: "T3.1", step: 7 });
assert.deepEqual(T("Learn › Glossary › Attempt"), { kind: "tool", key: "learn|Glossary" });
assert.deepEqual(T("Learn › Framework Quick Reference › ISO/IEC 27001 Clause 7.1"), { kind: "tool", key: "learn|Framework Quick Reference" });
assert.deepEqual(T("Frameworks › Map Control"), { kind: "tool", key: "frameworks|Map Control" });
assert.deepEqual(T("Systems › LedgerSim › Question 1 (Who can set up a supplier and pay it)"), { kind: "tool", key: "systems|LedgerSim" });
assert.deepEqual(T("Systems › AppAdmin › Question 3 (Accounts outside single sign-on)"), { kind: "tool", key: "systems|AppAdmin (business SaaS)" });
assert.deepEqual(T("The 12 weeks (Home › My plan)"), { kind: "tool", key: "home|My plan" });
assert.deepEqual(T("Standards Library › ISO/IEC 27001, clause by clause"), { kind: "href", href: "/app/library" });
// stays plain text: general knowledge, and places the desk does not hold
assert.equal(T("General knowledge (not from the programme material)"), null);
assert.equal(T("The Tech Labs"), null);
assert.equal(T("Policies › Policy Library › SITL-POL-999, Section 2"), null);
assert.equal(T("Learn › Reference pages › LI-A.99.1"), null);
assert.equal(T("Dataset NOPE-1"), null);
assert.equal(T("Your own work · T99.1 step 2"), null);
assert.equal(T(""), null);

// Every place the mentor's material names (the backend's packs, when this checkout sits beside it) opens somewhere, but
// for the few that name no screen.
const packs = join(import.meta.dirname, "../../../../backend/_seed/grc101_tutor_packs.json");
if (existsSync(packs)) {
  type Pk = { chunks: Record<string, { label: string }>; steps: Record<string, { sources: string[] }>; labs: Record<string, { place: string; parts: { place: string }[] }> };
  const pk = JSON.parse(readFileSync(packs, "utf8")) as Pk;
  const labels = new Set([...Object.values(pk.chunks).map((c) => c.label), ...Object.values(pk.steps).flatMap((s) => s.sources), ...Object.values(pk.labs).flatMap((l) => [l.place, ...l.parts.map((x) => x.place)])]);
  const plain = new Set(["The programme's facts (Help › Guide)", "The Tech Labs", "How the Working Desk works (Help)", "The table or file this step is worked in", "The situation and the options on the step"]);
  const missing = [...labels].filter((l) => !sourceTarget(l, desk) && !plain.has(l));
  assert.deepEqual(missing, [], "every source in the packs opens on the desk");
  for (const l of labels) {
    const t = sourceTarget(l, desk);
    if (t?.kind === "tool" && !t.key.startsWith("doc|") && !t.key.startsWith("page|")) assert.ok(desk.tp[t.key], `${l} → ${t.key} is a screen`);
    if (t?.kind === "tool" && t.key.startsWith("page|")) assert.ok(desk.pages[t.key.slice(5)], l);
    if (t?.kind === "view" && t.item.kind === "doc") assert.ok(desk.docs[t.item.id.split("#")[0]] || DOC_TEXT.has(t.item.id.split("#")[0]), l);
  }
  console.log(`  ${labels.size} pack sources checked`);
}

console.log("PASS mentor-help");
