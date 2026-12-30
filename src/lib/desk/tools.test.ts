// The menu each step points to (tools.ts stepMenu; nothing opens it by itself since 27 Nov 2026): the first toolbar menu its guide sends the learner to,
// else the section of the step's own tool. Read from the guides by stubbing the DOM: each card's getEl/waitFor
// names the menus it looks for (the guides only touch the DOM when a card runs, so the stub can follow the import).
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { join } from "node:path";
import { STEP_GUIDES } from "../../components/desk/step-guides";
import { reached, stepMenu, stepUses, toolOpen, unlockHint } from "./tools";

let seen: string[] = [];
(globalThis as unknown as { document: unknown }).document = {
  querySelector: (s: string) => (seen.push(s), null),
  querySelectorAll: (s: string) => (seen.push(s), []),
};

const menusOf = (key: string): string[] =>
  (STEP_GUIDES[key] ?? []).flatMap((c) => {
    seen = [];
    try { c.getEl(); c.waitFor?.(); } catch { /* a card reading a missing element */ }
    return seen.flatMap((s) => s.match(/data-guide-(?:section|menu)="(\w+)"/)?.[1] ?? []);
  });

const desk = JSON.parse(readFileSync(join(import.meta.dirname, "../../../public/desk/sample.json"), "utf8"));
let steps = 0, overrides = 0;
for (const id of desk.order) {
  const task = { ...desk.tasks[id], id };
  for (const s of task.steps) {
    steps++;
    const own = s.key?.split("|")[0] ?? null;
    // The Inbox opens straight into its screen and the dashboards are in the header: neither has a menu to open.
    const first = [...menusOf(`${id}-${s.n}q`), ...menusOf(`${id}-${s.n}`)].find((m) => m !== "inbox" && m !== "dash");
    const want = first ?? own;
    if (want !== own) overrides++;
    assert.equal(stepMenu(task, s.n), want, `${id} step ${s.n}`);
    if (want) assert.ok(desk.sections[want], `${id} step ${s.n}: ${want} is a toolbar menu`);
  }
}
assert.ok(steps >= 216, "every step read");

// toolOpen reads the tasks that use a tool from an index built once per desk. It must answer as the rule itself does,
// walked step by step: a tool opens once the learner has reached a task with a step that uses it.
{
  const order: string[] = desk.order;
  const keys: string[] = desk.secs.flatMap((s: { k: string } | null) => (s ? desk.sections[s.k].tools.map((t: { n: string }) => `${s.k}|${t.n}`) : []));
  const used = new Set(order.flatMap((id) => desk.tasks[id].steps.flatMap((s: { n: number }) => stepUses(desk.tasks[id], s.n))));
  const gated = keys.filter((k) => used.has(k) && !/^(home|learn)\|/.test(k));
  // Few until the rebuilt tasks get their screens back (GRC 101 to the Lead Implementer workbook, docs/li101 Phase 2).
  assert.ok(gated.length > 0, "tools that wait for a task");
  let checks = 0, open = 0;
  for (const k of [0, 1, 5, 12, 20, order.length]) {
    const p = { done: {} as Record<string, boolean>, submitted: {} as Record<string, string> };
    for (const id of order.slice(0, k)) p.submitted[id] = "x";
    if (k < order.length) p.done[`${order[k]}-1`] = true; // the next task, begun
    for (const here of [null, { task: order[Math.min(k + 2, order.length - 1)], n: 1 }]) {
      for (const key of gated) {
        const want = order.some((id) => reached(desk, p as never, here, id) && desk.tasks[id].steps.some((s: { n: number }) => stepUses(desk.tasks[id], s.n).includes(key)));
        assert.equal(toolOpen(desk, () => true, key, p as never, here), want, `${key} with ${k} tasks submitted`);
        checks++;
        open += +want;
      }
    }
  }
  assert.ok(open > 0 && open <= checks, "some tools open"); // "and some not" again once Phase 2 gives the rebuilt steps screens
}

// FIRST_MENU's lists are edited by many hands: an edit that drops the separating space glues two ids ("T7.2-1T7.2-2"),
// and both steps silently lose their menu. Every id stands alone, once, and names a real step.
{
  const src = readFileSync(join(import.meta.dirname, "tools.ts"), "utf8");
  const block = src.slice(src.indexOf("const FIRST_MENU"), src.indexOf("const firstMenu"));
  const ids = [...block.matchAll(/^\s+\w+: "([^"]*)"/gm)].flatMap((m) => m[1].split(" "));
  assert.ok(ids.length > 0, "FIRST_MENU read");
  for (const id of ids) {
    assert.ok(!/[0-9][FT][0-9]/.test(id), `FIRST_MENU: ids run together in "${id}"`);
    assert.match(id, /^[FT]\d+\.\d+-\d+$/, `FIRST_MENU: "${id}" is one step id`);
    const [t, n] = [id.slice(0, id.lastIndexOf("-")), Number(id.slice(id.lastIndexOf("-") + 1))];
    assert.ok(desk.tasks[t]?.steps.some((s: { n: number }) => s.n === n), `FIRST_MENU: ${id} is a step`);
  }
  assert.equal(new Set(ids).size, ids.length, "FIRST_MENU: no id twice");
}
// A lab whose week is open says which step it waits for; one whose week is shut says the week.
assert.equal(unlockHint(desk, () => true, "systems|LedgerSim"), "Opens at T3.2 step 5");
assert.equal(unlockHint(desk, () => false, "systems|LedgerSim"), "Opens in week 3");
console.log(`tools ok: ${steps} steps, ${overrides} open another section than their own`);
