/** Self-check: the Excel file opens, keeps text as text, and carries the colours. Run: npx tsx src/lib/xlsx.test.ts [out.xlsx] */
import assert from "node:assert/strict";
import { writeFileSync } from "node:fs";
import { unzipSync, strFromU8 } from "fflate";
import { fileName, withTotals, xlsxBytes, xlsxParts, type Sheet } from "./xlsx";

const sheets: Sheet[] = [
  { name: "Risks / 2026: all", head: ["Risk", "Status", "Score", "Notes"], rows: [["R-01", "Open", 12, "=1+1"], ["R-02", "Closed", 4, 'a < b & "c"\nline two\u0007'], ["R-03", null, 0, "High"]], total: ["3 risks", "", 16] },
  { name: "Risks / 2026: all", head: Array.from({ length: 28 }, (_, i) => `C${i + 1}`), rows: [] },
];

async function main() {
  const parts = xlsxParts(sheets);
  const one = parts["xl/worksheets/sheet1.xml"];
  assert.ok(one.includes(`t="inlineStr"><is><t xml:space="preserve">=1+1</t>`), "an entry that looks like a formula stays text");
  assert.ok(!one.includes("<f>"), "no formulas are written");
  assert.ok(one.includes("a &lt; b &amp; &quot;c&quot;\nline two</t>"), "escaped, and the control character is gone");
  assert.ok(one.includes(`<c r="C2" s="0"><v>12</v></c>`) && one.includes(`<c r="C4" s="0"><v>0</v></c>`), "numbers are numbers, zero included");
  assert.ok(one.includes(`<c r="B2" s="3"`) && one.includes(`<c r="B3" s="4"`), "Open and Closed have a colour each");
  assert.ok(one.includes(`<c r="D4" s="0"`), "High in a notes column is a word, not a rating");
  assert.ok(one.includes(`<c r="A5" s="2"`), "the total row is last");
  assert.ok(parts["xl/worksheets/sheet2.xml"].includes(`r="AB1"`), "the 28th column is AB");
  assert.deepEqual([...parts["xl/workbook.xml"].matchAll(/sheet name="([^"]+)"/g)].map((m) => m[1]), ["Risks   2026  all", "Risks   2026  all 2"], "sheet names Excel accepts, each different");
  assert.equal(fileName("Risk › Score Risk (Tavora)"), "Risk-Score-Risk-Tavora.xlsx");
  const reg = { name: "R", head: ["Id", "Status"], rows: [["1", "Open"], ["2", "Closed"], ["3", "Open"], ["4", ""]] };
  assert.deepEqual(withTotals(reg)[1], { name: "Totals", head: ["Status", "Rows"], rows: [["Closed", 1], ["Open", 2], ["Empty", 1]], total: ["Total", 4] });
  assert.equal(withTotals({ ...reg, head: ["Id", "Note"], rows: [["1", "text"], ["2", "other"]] }).length, 1, "no status column, no totals");
  const bytes = await xlsxBytes(sheets);
  assert.equal(strFromU8(unzipSync(bytes)["xl/worksheets/sheet1.xml"]), one);
  if (process.argv[2]) writeFileSync(process.argv[2], bytes);
  console.log("xlsx: ok");
}
main();
