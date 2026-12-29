/**
 * How a register cell's value is drawn (redesign, register.html): a register's controlled vocabulary —
 * criticality, tiers, ratings, statuses — reads as a coloured chip, as in a real register; Yes/No in bold;
 * "See description" quiet. Only an exact vocabulary value is toned: free text, however it reads, stays plain.
 * One scale everywhere: grey = routine, blue = noted, green = settled, amber = watch, red = act.
 */
export type CellTone = { kind: "chip"; cls: string } | { kind: "strong" } | { kind: "muted" } | null;

const GREY = "bg-[#F1F2F5] text-[#4B5563]";
const BLUE = "bg-[#E8EAFD] text-[#3730A3]";
const GREEN = "bg-[#DCF5E5] text-[#166534]";
const AMBER = "bg-[#FDECC0] text-[#92400E]";
const RED = "bg-[#FDE4E4] text-[#991B1B]";
const DEEP = "bg-[#FBD0D0] text-[#7F1D1D]";

const WORDS: Record<string, string> = {
  // criticality
  "mission critical": DEEP, "business critical": AMBER, "standard / operational": GREY, standard: GREY, operational: GREY,
  // status
  open: BLUE, "in progress": AMBER, overdue: RED, closed: GREEN, done: GREEN, pending: GREY,
  accept: GREEN, accepted: GREEN, approved: GREEN, reject: RED, rejected: RED,
  pass: GREEN, passed: GREEN, fail: RED, failed: RED,
  met: GREEN, "not met": RED, "partially met": AMBER, partial: AMBER,
  mandatory: BLUE, optional: GREY, covered: GREEN, gap: RED,
  "not applicable": GREY, "n/a": GREY,
  // what a control, a clause, a contract, a setting or a finding was judged to be
  implemented: GREEN, "partially implemented": AMBER, "not implemented": RED,
  "fully met": GREEN, "falls short": AMBER, missing: RED, "not required": GREY, "not required for this supplier": GREY,
  compliant: GREEN, drift: RED, "good practice": GREEN, deviation: RED, breach: RED, "within sla": GREEN,
  conforming: GREEN, ofi: BLUE, "minor nc": AMBER, "major nc": RED,
  green: GREEN, amber: AMBER, red: RED,
};
/** Values that rank, lowest first: a column of them sorts by rank, not by letter. */
const RANK = ["low", "medium", "moderate", "high", "very high", "critical", "standard / operational", "business critical", "mission critical", "implemented", "partially implemented", "not implemented", "fully met", "partially met", "not met"];
/** Orders two cells of one column: ratings by rank, numbers and codes by number ("A.5.2" before "A.5.18"). */
export const cellOrder = (a: string, b: string) => {
  const [x, y] = [a, b].map((v) => RANK.indexOf(v.trim().replace(/\s*\/\s*/g, " / ").toLowerCase()));
  return x >= 0 && y >= 0 ? x - y : a.localeCompare(b, undefined, { numeric: true, sensitivity: "base" });
};
/** The column that says how each row stands, for counting and filtering: the last one nearly all chips, 2 to 6 of them. */
export function toneColumn(h: string[], rows: string[][]): number {
  for (let j = h.length - 1; j >= 0; j--) {
    const vs = rows.map((r) => String(r[j] ?? "")).filter(Boolean);
    const n = new Set(vs).size;
    if (vs.length > rows.length / 2 && n >= 2 && n <= 6 && vs.filter((v) => cellTone(v, h[j])?.kind === "chip").length >= vs.length * 0.9) return j;
  }
  return -1;
}
// Ratings only where the column is a rating: "High" in a notes column is a word, not a level.
const LEVELS: Record<string, string> = { low: GREEN, medium: AMBER, moderate: AMBER, high: RED, "very high": DEEP, critical: DEEP };
const RATING = /sever|likel|impact|rating|priority|level|risk|score|rank|exposure|critical|class/i;
/** A Group tier's chip, the same in a table and in the decision tree's outcome (Tier 1 public … Tier 4 restricted); anything else gets the plain chip. */
const TIER_TONE: Record<string, string> = {
  "1": "border-[#C8ECD5] bg-[#EFFBF3] text-[#166534]",
  "2": "border-[#D0DCF7] bg-[#EFF4FF] text-[#1E40AF]",
  "3": "border-[#F5E3B0] bg-[#FFFAEB] text-[#92400E]",
  "4": "border-[#F7CFCF] bg-[#FEF2F2] text-[#991B1B]",
};
export const tierTone = (v: string) => TIER_TONE[v.match(/Tier (\d)/)?.[1] ?? ""] ?? "border-[#E3E5EA] bg-[#F3F4F6] text-[#374151]";

export function cellTone(value: string, header?: string): CellTone {
  const v = value.trim().replace(/\s*\/\s*/g, " / ").replace(/\.$/, "").toLowerCase();
  if (!v) return null;
  if (v === "yes" || v === "no") return { kind: "strong" };
  if (v === "see description") return { kind: "muted" };
  if (/^tier [1-4]\b/.test(v)) return { kind: "chip", cls: tierTone(value.trim().replace(/^tier/i, "Tier")) };
  if (WORDS[v]) return { kind: "chip", cls: WORDS[v] };
  if (LEVELS[v] && (!header || RATING.test(header))) return { kind: "chip", cls: LEVELS[v] };
  return null;
}
