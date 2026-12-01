/**
 * The AI mentor's hooks into the desk (components/app/study-assistant.tsx): the per-question miss count behind
 * "Ask the mentor why", the question it fills in, and where each source the mentor names opens on the desk.
 * Pure, so it is tested without a browser (mentor-help.test.ts).
 */
import { DOC_TEXT } from "./docs";
import type { Desk } from "./model";
import type { Progress } from "./progress";

/** Wrong tries on one question after which "Ask the mentor why" is offered (owner, 1 Dec 2026). */
export const ASK_AFTER = 2;

/** A finding question's wrong clicks, kept in `answers` as "<step>#misses.<question id>" (the server reads the same
 *  key: backend services/tutor.py MISSES). Per question: finding one never resets another's. */
export const missKey = (sk: string, qid: string) => `${sk}#misses.${qid}`;
export const missesOf = (p: Progress, sk: string, qid: string) => Math.max(0, parseInt(p.answers[missKey(sk, qid)] ?? "", 10) || 0);
/** The progress after a wrong click on `qid`: the cell is the step's last miss (shown with the hint) and the count goes up. */
export const withMiss = (p: Progress, sk: string, qid: string, cell: string): Progress => ({
  ...p,
  answers: { ...p.answers, [`${sk}#miss`]: cell, [missKey(sk, qid)]: String(missesOf(p, sk, qid) + 1) },
});
export const offerWhy = (misses: number | undefined) => (misses ?? 0) >= ASK_AFTER;

const MAX_Q = 600; // the ask box's limit (backend AskIn.question)
const clip = (s: string, n: number) => (s.length > n ? `${s.slice(0, n - 1)}…` : s);

/** The question "Ask the mentor why" fills in for a finding question. The learner sends it themselves. */
export function studyWhy(ask: string, cell: string, hint: string): string {
  const tail = `I clicked "${clip(cell, 120)}", and the check says: "Not that cell. ${clip(hint, 200)}" Why is that wrong?`;
  return clip(`Question: ${clip(ask, MAX_Q - tail.length - 12)}\n${tail}`, MAX_Q);
}

/** The same for a row marked wrong by "Check my answers": the row and what the learner picked. The check already shows that
 *  row's answer, so the mentor may explain it (backend tutor.revealed_rows). */
export function rowWhy(label: string, pick: string): string {
  return clip(`On row ${clip(label, 200)} I chose "${clip(pick || "nothing", 300)}" and it was marked wrong. Why?`, MAX_Q);
}

/** The same for a Tech Lab capture question: "question N" and the simulator's name let the server find the part. */
export function labWhy(sim: string, n: number, title: string, ref: string, hint: string): string {
  return clip(`${sim} question ${n} (${clip(title, 120)}): I checked my capture ${ref}, and the console says: "${clip(hint, 300)}" Why is that wrong?`, MAX_Q);
}

/** Where a source opens on the desk: a document at its section, a reference page, a rule, a dataset, a tool, a step of
 *  the learner's own work, or a page of the site. */
export type SourceTarget =
  | { kind: "view"; item: { kind: "doc" | "rule" | "ds"; id: string } }
  | { kind: "tool"; key: string }
  | { kind: "task"; task: string; step: number }
  | { kind: "href"; href: string };

type DeskIndex = Pick<Desk, "docs" | "pages" | "rules" | "ds" | "tp" | "sections" | "tasks">;
const SEP = /\s*›\s*/;

/**
 * The target of a source the mentor names, as it names them (services/tutor.py PLACES, the packs' labels):
 * "Policies › Policy Library › SITL-POL-006 (…), Section 9 Framework mapping", "SITL-POL-006 Section 7.1",
 * "Learn › Reference pages › LI-A.5.3", "Learn › Rule tables › L19 (Cloud model)", "Dataset SPR-01",
 * "Your own work › T3.1 step 7 (POL-SET), in 02_Working", "Standards Library › …", "Systems › LedgerSim › Question 1 (…)",
 * "Learn › Glossary › Attempt". Null for general knowledge and for anything the desk does not hold.
 */
export function sourceTarget(source: string, desk: DeskIndex): SourceTarget | null {
  const s = source.trim();
  if (!s || /^general knowledge/i.test(s)) return null;
  // A document, by its code anywhere in the source, at the sections named after it.
  // (or the name after "Policy Library ›", for a document without a code: "Charter")
  for (const m of s.matchAll(/\b[A-Z][A-Z0-9]*(?:-[A-Z0-9]+)+\b|(?<=Policy Library\s*›\s*)[A-Za-z_]+\b/g)) {
    if (!desk.docs[m[0]] && !DOC_TEXT.has(m[0])) continue;
    // "Section 9 Framework mapping", "Sections 7.1 and 10", "Sections 6.2–6.4" (a range, as docs.ts pick reads it).
    const one = String.raw`\d+(?:\.\d+)*(?:\s*[–-]\s*\d+(?:\.\d+)*)?`;
    const sec = s.slice(m.index! + m[0].length).match(new RegExp(String.raw`\bSections?\s+(${one}(?:\s*(?:,|and|&)\s*${one})*)`));
    const secs = sec ? sec[1].split(/\s*(?:,|and|&)\s*/).map((x) => x.replace(/\s+/g, "")).filter(Boolean) : [];
    // At a section, the reference sheet shows just that section (viewer.tsx DocCitation); else the document's window.
    return secs.length ? { kind: "view", item: { kind: "doc", id: `${m[0]}#${secs.join(",")}` } } : { kind: "tool", key: `doc|${m[0]}` };
  }
  // A document code the desk does not hold ("SITL-POL-999"): plain text, not the list it would have been in.
  if (/Policy Library\s*›|\b[A-Z]{2,}-[A-Z]{2,}-\d+,?\s+Sections?\b/.test(s)) return null;
  const parts = s.split(SEP);
  // A reference page: the part after "Reference pages", or a page id on its own ("LI-A.5.3", "LI-Q fixed questions").
  const pageAt = parts.findIndex((x) => /^Reference pages$/i.test(x));
  const page = pageAt >= 0 ? parts[pageAt + 1] : s;
  // Its window, as the desk's own page links open it (tool-modal.tsx "page|…").
  if (page && desk.pages[page]) return { kind: "tool", key: `page|${page}` };
  const pm = s.match(/\b(LI-A\.\d+\.\d+|LI-Q fixed questions|Ref-[\w ]+?)(?=$|[,;)(]|\s›)/);
  if (pm && desk.pages[pm[1].trim()]) return { kind: "tool", key: `page|${pm[1].trim()}` };
  if (pageAt >= 0 && page) return null; // a page the desk does not hold: not the list it would have been in
  const rm = s.match(/\b(?:Rule tables\s*›|Rules?)\s*([RL]\d{1,3})\b/);
  if (rm && desk.rules[rm[1]]) return { kind: "view", item: { kind: "rule", id: rm[1] } };
  const dm = s.match(/\bDatasets?\s+([A-Z][A-Z0-9-]*)/);
  if (dm && desk.ds[dm[1]]) return { kind: "view", item: { kind: "ds", id: dm[1] } };
  const om = s.match(/^Your own work\s*[›·]\s*([FT]\d{1,2}\.\d)\s+step\s+(\d{1,2})\b/);
  if (om && desk.tasks[om[1]]?.steps.some((x) => x.n === +om[2])) return { kind: "task", task: om[1], step: +om[2] };
  if (/^Standards Library\b/.test(s)) return { kind: "href", href: "/app/library" };
  // A screen: "Section › Tool[ › …]", by the section's title and the tool's name (or the start of it: "AppAdmin" for
  // "AppAdmin (business SaaS)").
  if (parts.length >= 2) {
    const sec = Object.entries(desk.sections).find(([, x]) => x.t === parts[0])?.[0];
    if (sec) {
      const name = parts[1];
      const keys = Object.keys(desk.tp).filter((k) => k.startsWith(`${sec}|`));
      const key = keys.find((k) => k === `${sec}|${name}`) ?? keys.find((k) => k.slice(sec.length + 1).startsWith(`${name} (`));
      if (key) return { kind: "tool", key };
    }
  }
  // A screen named in brackets: "The 12 weeks (Home › My plan)".
  const inner = s.match(/\(([^()]*›[^()]*)\)\s*$/);
  return inner ? sourceTarget(inner[1], desk) : null;
}
