/**
 * The GRC Department internship that GRC 101 leads to (manager's handoff, 2 Dec 2026). Every public claim about it is
 * built from this file: the landing page, the announcement bar and the footer.
 *
 * TODO(owner): the values set to `null` are not confirmed. A line that depends on one is left off the page until it is
 * filled; nothing prints a placeholder. `PLACEMENT` is the promise itself: change "Guaranteed" to "Priority" here if GRC
 * Department cannot take every mentee who completes.
 */
export const PARTNER = { name: "GRC Department", site: "grcdepartment.com", url: "https://grcdepartment.com" } as const;

export const PLACEMENT: "Guaranteed" | "Priority" = "Guaranteed";

export const INTERNSHIP_TERMS = {
  /** Minimum overall score to qualify, e.g. 70. */
  minScorePercent: null as number | null,
  /** Weeks from the start date within which GRC 101 must be finished, e.g. 14. */
  finishWithinWeeks: null as number | null,
  /** e.g. "3 months" */
  duration: null as string | null,
  /** e.g. "Remote" */
  format: null as string | null,
  /** e.g. "Paid" or "Unpaid" */
  stipend: null as string | null,
};

/** "Duration: 3 months. Format: remote. Stipend: paid." from whatever is confirmed; null when none of it is. */
export function termsLine(t = INTERNSHIP_TERMS): string | null {
  const parts = [t.duration && `Duration: ${t.duration}`, t.format && `Format: ${t.format}`, t.stipend && `Stipend: ${t.stipend}`].filter(Boolean);
  return parts.length ? `${parts.join(". ")}.` : null;
}

/** Who gets the placement. Conditions without a confirmed value fall back to the wording that needs none. */
export function eligibility(t = INTERNSHIP_TERMS): string[] {
  const terms = termsLine(t);
  return [
    "Completes every task in the GRC 101 track",
    t.minScorePercent != null ? `Meets the completion standard: an overall score of at least ${t.minScorePercent}%` : "Meets the completion standard of the programme",
    ...(t.finishWithinWeeks != null ? [`Finishes within ${t.finishWithinWeeks} weeks of their start date`] : []),
    terms ? `Accepts the internship terms. ${terms}` : "Accepts the internship terms, which come with the offer",
  ];
}

export const INTERN_DUTIES: { title: string; items: string[] }[] = [
  { title: "Compliance and audit support", items: ["Gather audit evidence", "Map controls to SOC 2, ISO 27001, NIST CSF and GDPR", "Run internal audits and access reviews"] },
  { title: "Risk management", items: ["Keep the risk register up to date", "Support third-party and vendor risk reviews", "Test whether controls work as described"] },
  { title: "Policy and awareness", items: ["Review and edit policies", "Help run security awareness programmes", "Research regulations and brief the team"] },
];
