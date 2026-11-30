// The desk (names.ts) and the server (backend/app/services/desk_identity.py) must map a learner's names identically:
// the desk saves picks in the learner's names and the server reads them back to score them, build the CV and run the
// knowledge checks. They differed until 30 Nov 2026 (the server had no file-name forms and replaced inside words).
// Both repos check the same vectors, backend/tests/fixtures/identity_vectors.json, written from this side:
//   npx tsx src/lib/desk/identity-parity.test.ts --write
// Run: npx tsx src/lib/desk/identity-parity.test.ts   (skipped where the backend checkout is absent)
import assert from "node:assert/strict";
import { existsSync, readFileSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { CANONICAL, calendarTerms, swapper, type DeskIdentity } from "./names";

const FILE = join(import.meta.dirname, "../../../../backend/tests/fixtures/identity_vectors.json");
const A = [["GlobalConnect Customer Solutions", "GlobalConnect"], ["Corvane Customer Solutions", "Corvane"], ["Talvo Contact Services", "Talvo"], ["Ostrell CX Partners", "Ostrell"], ["Quilmere Customer Care", "Quilmere"], ["Brenvik Support Services", "Brenvik"], ["Kestrava Contact Group", "Kestrava"], ["Larumo Customer Solutions", "Larumo"], ["Pellacor Contact Services", "Pellacor"]];
const B = [["LearnTech Educational Solutions", "LearnTech"], ["Scholaro Educational Solutions", "Scholaro"], ["Brightquill Learning", "Brightquill"], ["Tavora Education Technologies", "Tavora"], ["Edunexa Learning Solutions", "Edunexa"], ["Corlio Learning Systems", "Corlio"], ["Mindrift Education", "Mindrift"], ["Pavora Learning Technologies", "Pavora"], ["Velora Educational Solutions", "Velora"]];
const org = (key: "A" | "B", [name, short]: string[]) => ({ key, name, short, domain: `${short.toLowerCase()}.example` });

// Every kind of term, in the places content puts them, and the near misses that must not move.
const CANON_TEXT = [
  "GlobalConnect Customer Solutions (GlobalConnect) and LearnTech Educational Solutions (LearnTech).",
  "GlobalConnect's Manila office; LearnTech's Amsterdam office; it@globalconnect.example, dpo@learntech.example.",
  "Extract of TSA-16_GlobalConnect_Customer_Solutions.xlsx and LearnTech_Educational_Solutions.xlsx.",
  "/M2610-00001/W01/F1.1/01_Inputs and M2610-00001_T3.1_OBL-REG_v1.xlsx; mentee M2610-00001.",
  "Near misses: GlobalConnected, LearnTechs, M2610-000012, xGlobalConnect, LearnTech2.",
  ...calendarTerms("2026-10-05"),
].join("\n");

type Vec = { ident: { mentee_id: string; orgs: ReturnType<typeof org>[]; start?: string }; canon: string; learner: string; typed: string; typed_canon: string };
const vectors: Vec[] = [];
for (let a = 0; a < A.length; a++)
  for (let b = 0; b < B.length; b++)
    for (const start of a === b ? [undefined, "2026-11-04", "2027-03-05"] : [undefined]) {
      const id: DeskIdentity = { menteeId: a + b ? "M2606-00042" : CANONICAL.menteeId, orgs: [org("A", A[a]), org("B", B[b])], ...(start ? { start } : {}) };
      const learner = swapper(CANONICAL, id)(CANON_TEXT);
      // What a learner may type: their own names, and the canonical ones too (which must stay as typed).
      const typed = `${learner}\nTyped: ${A[a][1]} and ${B[b][1]}, GlobalConnect too.`;
      vectors.push({ ident: { mentee_id: id.menteeId, orgs: id.orgs as Vec["ident"]["orgs"], ...(start ? { start } : {}) }, canon: CANON_TEXT, learner, typed, typed_canon: swapper(id, CANONICAL)(typed) });
    }

if (process.argv.includes("--write")) {
  writeFileSync(FILE, JSON.stringify(vectors, null, 1) + "\n");
  console.log(`wrote ${vectors.length} vectors to ${FILE}`);
} else if (!existsSync(FILE)) {
  console.log("identity parity skipped: no backend checkout beside web");
} else {
  assert.deepEqual(JSON.parse(readFileSync(FILE, "utf8")), vectors, "names.ts maps differently from the vectors the server is held to: rerun with --write and run backend tests/test_desk_identity.py");
  console.log(`identity parity ok: ${vectors.length} vectors`);
}
