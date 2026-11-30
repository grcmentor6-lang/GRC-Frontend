// Every Tech Lab question can be answered by following only what its screen says (lab hunt, 30 Nov 2026: a learner read
// "Supplier master" as a role and captured from the wrong tab). Per lab and question:
// - "Where to look" names each tab it means as "<tab title> tab" (the console turns that into a button that opens it), and
//   never names a tab bare, which reads like a column value or a role;
// - a capture question says which tab it is (`view`), and that tab is the key's;
// - the server's recipe (shown after three misses) names its tab, filter columns and values the drop-downs really offer, and
//   applying it leaves exactly the key's rows; "Where to look" names those columns, or Search where the recipe searches;
// - a rows question's rows are exactly the rows its earlier question leads to, and every answer is one of its options;
// - the lab's guided tour practises on a filter that exists and answers no question.
// Run: npx tsx src/lib/desk/lab-content.test.ts
import assert from "node:assert/strict";
import { existsSync, readFileSync, readdirSync } from "node:fs";
import { join } from "node:path";
import { captureFilters, filterLabel, filterValues, labRows, sourceView, whereParts, type Lab, type LabView } from "./labs";

const dir = join(import.meta.dirname, "../../../public/desk/labs");
const seed = join(import.meta.dirname, "../../../../backend/_seed/grc101_lab_keys.json"); // absent in the web repo's own CI
type Key = { parts: Record<string, { view?: string; ids?: string[]; recipe?: string; rows?: Record<string, { best: string }> }> };
const keys: Record<string, Key> | null = existsSync(seed) ? JSON.parse(readFileSync(seed, "utf8")) : null;

/** `On "<tab>", set A = x and B = y, then capture.` or `On "<tab>", type "s" in Search, then capture.` */
function applyRecipe(recipe: string, views: LabView[], where: string): { view: LabView; ids: string[] } {
  const m = recipe.match(/^On "([^"]+)", (.+), then capture\.$/);
  assert.ok(m, `recipe shape: ${recipe}`);
  const view = views.find((v) => v.title === m[1]);
  assert.ok(view, `recipe names a tab that exists: ${recipe}`);
  const filters: Record<string, string> = {};
  let q = "";
  // Each numbered step of "Where to look"; a value is named outright, or its step says which question it comes from.
  const steps = where.split(/\s(?=\d\) )/);
  const named = (col: string, value: string) => {
    const s = steps.find((x) => x.includes(`**${col}**`));
    assert.ok(s, `where to look has a step for **${col}**: ${where}`);
    assert.ok(s.includes(`**${value}**`) || /question \d/.test(s), `the step for ${col} names "${value}" or the question it comes from: ${s}`);
  };
  const search = m[2].match(/(?:^| and )type "([^"]+)" in Search$/);
  if (search) {
    q = search[1];
    named("Search", q);
  }
  const rest = m[2].slice(0, search ? search.index : undefined);
  if (rest) {
    const set = rest.replace(/^set /, "");
    // Split on " and " only before a filter's own name, so a value holding "and" stays whole.
    const at = new RegExp(` and (?=(?:${view.filters.map((c) => c.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")).join("|")}) = )`);
    for (const pair of set.split(at)) {
      const [col, value] = pair.split(" = ");
      assert.ok(view.filters.includes(col), `${recipe}: ${col} is a filter of ${view.title}`);
      assert.ok(filterValues(view, col).includes(value), `${recipe}: ${col} offers "${value}" (it offers ${filterValues(view, col).join(" | ")})`);
      named(col, value);
      filters[col] = value;
    }
  }
  return { view, ids: labRows(view, filters, q).map((r) => r[0]) };
}

const files = readdirSync(dir).filter((f) => f.endsWith(".json"));
assert.equal(files.length, 5);
let checked = 0;
for (const f of files) {
  const lab = JSON.parse(readFileSync(join(dir, f), "utf8")) as Lab;
  const key = keys?.[lab.id];
  const titles = lab.views.map((v) => v.title);
  assert.equal(new Set(titles).size, titles.length, `${lab.id}: tab titles are distinct`);
  // A tab title must not be a value any filter offers, or a learner hunts for it in the drop-down.
  for (const v of lab.views) for (const c of v.filters) for (const x of filterValues(v, c)) assert.ok(!titles.some((t) => x.toLowerCase().startsWith(t.toLowerCase())), `${lab.id}: ${v.title} › ${c} offers "${x}", which reads like a tab's name`);

  for (const [i, part] of lab.parts.entries()) {
    const at = `${lab.id} question ${i + 1} (${part.id})`;
    // Every tab named in "Where to look" is named as a tab; no bare title is left.
    const tabs = whereParts(part.where, lab.views).filter((x): x is LabView => typeof x !== "string");
    const bare = whereParts(part.where, lab.views).filter((x): x is string => typeof x === "string").join("¶");
    for (const t of titles) assert.ok(!new RegExp(`\\b${t.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")}\\b`).test(bare), `${at}: "${t}" is named without "tab": ${part.where}`);
    assert.ok(tabs.length || part.kind === "rows", `${at}: where to look names a tab`);
    if (part.kind === "capture") {
      assert.ok(lab.views.some((v) => v.key === part.view), `${at}: view ${part.view} exists`);
      assert.equal(tabs[0].key, part.view, `${at}: the first tab where to look names is the capture's`);
      assert.match(part.where, /^1\) Open the .+ tab/, `${at}: where to look starts by opening its tab`);
      assert.match(part.where, /Press \*\*Capture evidence\*\*/, `${at}: where to look ends with the capture`);
      if (!key) continue;
      const k = key.parts[part.id];
      assert.equal(k.view, part.view, `${at}: the console's view is the key's`);
      assert.ok(k.recipe, `${at}: has a recipe`);
      const got = applyRecipe(k.recipe!, lab.views, part.where);
      assert.equal(got.view.key, k.view, `${at}: the recipe's tab is the key's`);
      assert.deepEqual([...got.ids].sort(), [...k.ids!].sort(), `${at}: the recipe leaves exactly the key's rows`);
    } else {
      assert.ok(part.options.length >= 2, `${at}: has options`);
      // Each row shows the cells "Where to look" says to look it up by, read from the tab its rows come from.
      const src = sourceView(lab, part);
      assert.ok(src, `${at}: its rows come from a capture's tab`);
      for (const c of part.cols) assert.ok(src.cols.includes(c) && part.where.includes(`**${c}**`), `${at}: shows ${c}, a column of ${src.title} that where to look names`);
      for (const m of part.where.matchAll(/row's \*\*([^*]+)\*\*/g)) assert.ok(part.cols.includes(m[1]), `${at}: where to look reads the row's ${m[1]}, so the row shows it`);
      assert.match(part.where, /^For each row: 1\) /, `${at}: where to look is steps`);
      if (!key) continue;
      // The rows it lists are the rows its earlier questions lead to, read from the key as partRows reads the learner's answers.
      const want = new Set<string>();
      for (const s of part.from) {
        const src = key.parts[s.part];
        if (src.rows) Object.entries(src.rows).filter(([, v]) => !s.keep || v.best === s.keep).forEach(([l]) => want.add(l));
        else src.ids!.forEach((x) => want.add(x));
      }
      assert.deepEqual([...want].sort(), Object.keys(key.parts[part.id].rows!).sort(), `${at}: lists exactly the rows its key answers`);
      for (const r of Object.values(key.parts[part.id].rows!)) assert.ok(part.options.includes(r.best), `${at}: answer "${r.best}" is an option`);
    }
    checked++;
  }

  // The tour's practice filter exists, and the rows it leaves answer no question.
  const gv = lab.views.find((v) => v.key === lab.guide.view);
  assert.ok(gv && gv.key === lab.views[0].key, `${lab.id}: the tour practises on the first tab, the one open`);
  assert.ok(gv.filters.includes(lab.guide.col) && filterValues(gv, lab.guide.col).includes(lab.guide.value), `${lab.id}: the tour's filter ${lab.guide.col} = ${lab.guide.value} exists`);
  if (key) {
    const practice = labRows(gv, { [lab.guide.col]: lab.guide.value }, "").map((r) => r[0]).sort().join();
    for (const [id, k] of Object.entries(key.parts)) assert.ok(!k.ids || k.view !== gv.key || [...k.ids].sort().join() !== practice, `${lab.id}: the tour's practice capture answers ${id}`);
  }
}
assert.ok(checked >= 20);

// whereParts: a title followed by " tab" becomes the tab; the same word in other text stays text.
{
  const v = (key: string, title: string) => ({ key, title, sub: "", cols: [], filters: [], rows: [] });
  const views = [v("users", "Users & roles"), v("roles", "Roles"), v("rules", "Rules")];
  const out = whereParts("Open the Users & roles tab. The Roles tab says what each does; the rules you apply.", views);
  assert.deepEqual(out.map((x) => (typeof x === "string" ? x : `[${x.key}]`)), ["Open the ", "[users]", " tab. The ", "[roles]", " tab says what each does; the rules you apply."]);
}
// captureFilters reads back what filterLabel wrote, a value holding "; " included.
{
  const view = { key: "u", title: "U", sub: "", cols: ["Role(s)", "Status"], filters: ["Role(s)", "Status"], rows: [] };
  for (const [f, q] of [[{ "Role(s)": "Supplier maintainer; Payment approver", Status: "Active" }, ""], [{ Status: "Active" }, "jomar"], [{}, "x; y"], [{}, ""]] as [Record<string, string>, string][]) {
    const back = captureFilters(filterLabel(view, f, q), view.filters);
    assert.deepEqual([Object.fromEntries(back.set), back.q], [f, q.trim()]);
  }
}
console.log(`lab content ok${keys ? "" : " (no backend checkout: keys not checked)"}`);
