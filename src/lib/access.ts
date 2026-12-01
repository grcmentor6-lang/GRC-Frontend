// Hook-free so server components (the /terms page) can read them; lib/programme.ts re-exports both and
// programme.test.ts pins them to backend services/schedule.py.

/** Platform access from the start date (backend services/schedule.py ACCESS_DAYS = 14 * 7). W1's access end date reads this. */
export const ACCESS_WEEKS = 14;
/** The one-time extension for sharing on LinkedIn (backend SHARE_BONUS_DAYS = 28). */
export const SHARE_BONUS_WEEKS = 4;
/** The programme's length in weeks (COUNTS.weeks in lib/programme.ts). */
export const PROGRAMME_WEEKS = 12;
