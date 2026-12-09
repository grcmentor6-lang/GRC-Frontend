// Run: npx tsx src/components/app/mentor-sessions.test.ts
import assert from "node:assert/strict";
import { sessionOpens } from "./mentor-sessions";

const start = new Date(2026, 9, 5); // Mon 5 Oct 2026
assert.deepEqual([1, 2, 3].map((n) => sessionOpens(start, n).toDateString()), ["Mon Nov 02 2026", "Mon Nov 30 2026", "Mon Dec 28 2026"]);
console.log("mentor-sessions: ok");
