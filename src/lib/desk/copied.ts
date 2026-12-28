/**
 * An answer that is mostly the box's example copied out does not pass. Only a worked example ("For example: …") is
 * judged; a format hint ("e.g. 00.0") is left to the box's own check.
 */
const words = (s: string) => s.toLowerCase().match(/[\p{L}\p{N}]+/gu) ?? [];
const RUN = 3; // words in a row that count as taken from the example
export function copiedExample(typed: string, example: string | undefined): boolean {
  if (!example?.startsWith("For example:")) return false;
  const t = words(typed);
  const e = ` ${words(example.slice("For example:".length)).join(" ")} `;
  const taken = new Set<number>();
  for (let i = 0; i + RUN <= t.length; i++) if (e.includes(` ${t.slice(i, i + RUN).join(" ")} `)) for (let k = i; k < i + RUN; k++) taken.add(k);
  return t.length >= RUN && taken.size / t.length >= 0.6;
}

export const COPIED_HINT = "This is mostly the example. Write it in your own words, about your own row.";

/** The examples of the boxes that serve any step (the registers' own are in the content, `desk.placeholders`). */
export const WORK_EXAMPLE = "For example: I copied the three opening dates from the visitor register, row 4, and checked them against the reception notice. They matched, so I recorded them and named the register as my source.";
export const COPY_EXAMPLE = "For example: Retention period: six years from the date the contract ends. Approved by: the Office Manager. Put each value on its own line, spelled and punctuated exactly as the source writes it.";
export const LOG_EXAMPLE = "For example: I used the second seed the platform offered, because the first page did not load. I noted the time it was given and then carried on with the same rows as before, changing nothing else.";
