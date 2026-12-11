// Run: npx tsx src/lib/mentor-sessions.test.ts
import assert from "node:assert/strict";
import { comingSession, sessionWhen, type MentorSessionsData } from "./mentor-sessions";

const now = new Date(2026, 11, 14, 10, 0).getTime();
const at = (d: number, h: number, m = 0) => new Date(2026, 11, d, h, m).toISOString();
const data = (...starts: (string | null)[]): MentorSessionsData => ({ minutes: 30, bookable: null, sessions: starts.map((startsAt, i) => ({ n: i + 1, opensOn: "2026-01-01", startsAt, joinUrl: null })) });

assert.equal(comingSession(undefined, now, 7), null);
assert.equal(comingSession(data(null, null, null), now, 7), null);
assert.equal(comingSession(data(at(14, 9, 0)), now, 7), null, "ended at 9:30");
assert.equal(comingSession(data(at(14, 9, 45)), now, 7)?.n, 1, "still running at 10:00");
assert.equal(comingSession(data(at(1, 9), at(15, 9)), now, 7)?.n, 2, "the held one is skipped");
assert.equal(comingSession(data(at(15, 12)), now, 1), null, "26 hours away is not within a day");
assert.equal(comingSession(data(at(15, 9)), now, 1)?.n, 1);
assert.equal(comingSession(data(at(25, 9)), now, 7), null, "past the horizon");

assert.match(sessionWhen(at(14, 15), now), /^Today, /);
assert.match(sessionWhen(at(15, 9), now), /^Tomorrow, /);
assert.match(sessionWhen(at(17, 9), now), /17/);
console.log("mentor-sessions: ok");
