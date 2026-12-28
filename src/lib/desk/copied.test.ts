// npx tsx src/lib/desk/copied.test.ts
import assert from "node:assert";
import { copiedExample } from "./copied";

const ex = "For example: The landlord plans to rewire the building next spring, so the ISMS must keep client work available while the power is off.";
const body = ex.slice("For example: ".length);
assert(copiedExample(ex, ex), "pasted whole");
assert(copiedExample(body.toUpperCase().replace(/[,.]/g, ""), ex), "case and punctuation changed");
assert(copiedExample(body.slice(0, 60), ex), "half of it");
assert(copiedExample(body.replace("landlord", "owner").replace("spring", "year"), ex), "two words swapped");
assert(!copiedExample("Student data must be processed lawfully, so the ISMS must protect it", ex), "own answer");
assert(!copiedExample("e.g. 0 h 00 min", "e.g. 0 h 00 min"), "a format hint is not judged");
assert(!copiedExample("anything", undefined));
console.log("copied: ok");
