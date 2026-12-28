/**
 * Platform theme: platform routes only, and anything odd in storage is light. Run: cd web && npx tsx src/lib/theme.test.ts
 */
import assert from "node:assert/strict";
import { THEME_SCRIPT, chooseTheme, isPlatformPath, savedTheme, toTheme } from "./theme.ts";

for (const p of ["/app", "/app/desk", "/app/library/gdpr/article-1"]) assert.ok(isPlatformPath(p), p);
for (const p of ["/", "/signin", "/checkout", "/apply", "/application", "/mentor", "/mentor/desk", "/cv/abc", "/verify/x", "/privacy"]) assert.ok(!isPlatformPath(p), p);

assert.equal(toTheme("dark"), "dark");
for (const v of [null, undefined, "", "light", "Dark", "system", "{}", 1]) assert.equal(toTheme(v), "light", String(v));

// The first-paint script agrees with the functions above.
const run = (path: string, stored: string | null | Error) => {
  let set: string | null = null;
  new Function("location", "localStorage", "document", THEME_SCRIPT)(
    { pathname: path },
    { getItem: () => { if (stored instanceof Error) throw stored; return stored; } },
    { documentElement: { setAttribute: (_: string, v: string) => (set = v) } },
  );
  return set;
};
for (const p of ["/app", "/app/desk", "/", "/apply", "/mentor", "/cv/x"]) for (const v of ["dark", "light", null, "junk"]) assert.equal(run(p, v), isPlatformPath(p) ? toTheme(v) : null, `${p} ${v}`);
assert.equal(run("/app", new Error("blocked")), "light");

// Storage that reads but will not write (private mode): the choice still holds in this tab.
const g = globalThis as Record<string, unknown>;
g.localStorage = { getItem: () => null, setItem: () => { throw new Error("full"); } };
g.document = { documentElement: { dataset: {} } };
g.location = { pathname: "/app" };
g.window = { dispatchEvent: () => true };
g.requestAnimationFrame = () => 0;
chooseTheme("dark");
assert.equal(savedTheme(), "dark");

console.log("theme: ok");
