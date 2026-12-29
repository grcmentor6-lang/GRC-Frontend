/**
 * The group was called BKB until 24 Nov 2026 and is SITL now, in its name and in every document code
 * (BKB-POL-006 is SITL-POL-006). Work saved before then still says BKB: typed cells, picked options, the row
 * labels a check was stored under. The database is not rewritten. A saved document is read through
 * `readOldNames` once, where it is loaded (progress-sync.ts), so finished work matches today's keys, and each
 * part goes back up in the new spelling the next time it changes. The server reads the same way
 * (backend app/services/desk_identity.py `read_old_names`).
 *
 * Three learner organisations were renamed the same way on 8 Dec 2026, slot for slot in the pool, so a learner's own
 * organisation is one of them under its old name. A sentence saved before then named a company they no longer have.
 *
 * This file and its test are the only places under src/ that may spell the old name (no-old-name.test.ts).
 * ponytail: keys are renamed with their values, and no old key is deleted on the server. Only the keys of the
 * document's sections are saved one by one, and those are step, task and screen ids, which never held the name.
 */
const NEW: Record<string, string> = { bkb: "SITL", scholaro: "Ilmera", brightquill: "Lumavik", mindrift: "Thessary" };
// Whole words, but an underscore ends one: the names are parts of file names too ("TSA-16_Mindrift_Education.xlsx").
const OLD = /(?<![a-z0-9])(?:bkb|scholaro|brightquill|mindrift)(?![a-z0-9])/gi;
const cased = (m: string) => {
  const name = NEW[m.toLowerCase()];
  return m === m.toLowerCase() ? name.toLowerCase() : m === m.toUpperCase() ? name.toUpperCase() : name;
};

const text = (s: string) =>
  // A picture (the signed undertaking, a screenshot) is a data URL: letters there are not words.
  s.startsWith("data:") ? s : s.replace(OLD, cased);

export function readOldNames<T>(v: T): T {
  if (typeof v === "string") return text(v) as T;
  if (Array.isArray(v)) return v.map(readOldNames) as T;
  if (v && typeof v === "object") return Object.fromEntries(Object.entries(v).map(([k, x]) => [text(k), readOldNames(x)])) as T;
  return v;
}
