import { cellOrder, cellTone, toneColumn } from "@/lib/desk/cell-tone";

/**
 * A table as an Excel file: a dark heading row that stays in view, column widths that fit, filter buttons, and the same
 * colours for a status as the page draws (lib/desk/cell-tone). Text is written as text, so an entry that begins with
 * "=" is never run as a formula. The zip library is fetched only when a download is asked for.
 * ponytail: one plain grid per sheet; no merged cells, no charts.
 */
export type Cell = string | number | null | undefined;
export interface Sheet { name: string; head: string[]; rows: Cell[][]; /** A bold last row. */ total?: Cell[] }

// Control characters are not allowed in XML at all: Excel refuses the whole file over one.
const esc = (s: string) => s.replace(/[\u0000-\u0008\u000B\u000C\u000E-\u001F\uFFFE\uFFFF]/g, "").replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");
const col = (n: number): string => (n < 26 ? "" : col(Math.floor(n / 26) - 1)) + String.fromCharCode(65 + (n % 26));
const HEADER = `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>\n`;
const MAIN = "http://schemas.openxmlformats.org/spreadsheetml/2006/main";
const REL = "http://schemas.openxmlformats.org/officeDocument/2006/relationships";
/** Excel's rules for a sheet name: 31 letters, none of \ / ? * [ ] :, and each one different. */
function sheetNames(sheets: Sheet[]): string[] {
  const out: string[] = [];
  for (const s of sheets) {
    const base = s.name.replace(/[\\/?*[\]:]/g, " ").replace(/^'+|'+$/g, "").trim().slice(0, 28) || "Sheet";
    let n = base;
    for (let i = 2; out.some((x) => x.toLowerCase() === n.toLowerCase()); i++) n = `${base} ${i}`;
    out.push(n);
  }
  return out;
}

/** The file's parts, by path. Pure, so it is tested without a browser (xlsx.test.ts). */
export function xlsxParts(sheets: Sheet[]): Record<string, string> {
  // Styles 0-2 are fixed (text, heading, total); a status colour is added the first time it is used.
  const tints: string[] = [];
  const style = (v: Cell, h?: string) => {
    const t = typeof v === "string" ? cellTone(v, h) : null;
    const m = t?.kind === "chip" ? [...t.cls.matchAll(/(bg|text)-\[#([0-9A-F]{6})\]/gi)] : [];
    if (m.length < 2) return 0;
    const k = `${m.find((x) => x[1] === "bg")![2]}|${m.find((x) => x[1] === "text")![2]}`.toUpperCase();
    if (!tints.includes(k)) tints.push(k);
    return 3 + tints.indexOf(k);
  };
  const cell = (v: Cell, r: number, c: number, s: number) =>
    v === null || v === undefined || v === "" ? "" : typeof v === "number" ? `<c r="${col(c)}${r}" s="${s}"><v>${v}</v></c>` : `<c r="${col(c)}${r}" s="${s}" t="inlineStr"><is><t xml:space="preserve">${esc(v.slice(0, 32767))}</t></is></c>`;
  const row = (cs: string[], r: number) => `<row r="${r}">${cs.join("")}</row>`;
  const names = sheetNames(sheets);
  const parts: Record<string, string> = {};
  sheets.forEach((s, i) => {
    const w = s.head.map((h, c) => Math.min(60, Math.max(10, h.length + 4, ...s.rows.map((r) => String(r[c] ?? "").length + 2))));
    const last = `${col(Math.max(0, s.head.length - 1))}${s.rows.length + 1}`;
    parts[`xl/worksheets/sheet${i + 1}.xml`] =
      `${HEADER}<worksheet xmlns="${MAIN}"><sheetViews><sheetView workbookViewId="0"><pane ySplit="1" topLeftCell="A2" activePane="bottomLeft" state="frozen"/></sheetView></sheetViews>` +
      `<cols>${w.map((x, c) => `<col min="${c + 1}" max="${c + 1}" width="${x}" customWidth="1"/>`).join("")}</cols><sheetData>` +
      row(s.head.map((h, c) => cell(h, 1, c, 1)), 1) +
      s.rows.map((r, k) => row(s.head.map((h, c) => cell(r[c], k + 2, c, style(r[c], h))), k + 2)).join("") +
      (s.total ? row(s.head.map((_, c) => cell(s.total![c], s.rows.length + 2, c, 2)), s.rows.length + 2) : "") +
      `</sheetData><autoFilter ref="A1:${last}"/></worksheet>`;
  });
  const wrap = `<alignment vertical="top" wrapText="1"/>`;
  const fill = (rgb: string) => `<fill><patternFill patternType="solid"><fgColor rgb="FF${rgb}"/><bgColor indexed="64"/></patternFill></fill>`;
  parts["xl/styles.xml"] =
    `${HEADER}<styleSheet xmlns="${MAIN}">` +
    `<fonts count="${3 + tints.length}"><font><sz val="11"/><name val="Calibri"/></font><font><b/><sz val="11"/><color rgb="FFFFFFFF"/><name val="Calibri"/></font><font><b/><sz val="11"/><name val="Calibri"/></font>${tints.map((t) => `<font><b/><sz val="11"/><color rgb="FF${t.split("|")[1]}"/><name val="Calibri"/></font>`).join("")}</fonts>` +
    `<fills count="${3 + tints.length}"><fill><patternFill patternType="none"/></fill><fill><patternFill patternType="gray125"/></fill>${fill("191A2C")}${tints.map((t) => fill(t.split("|")[0])).join("")}</fills>` +
    `<borders count="2"><border><left/><right/><top/><bottom/><diagonal/></border><border><left/><right/><top style="thin"><color rgb="FF191A2C"/></top><bottom/><diagonal/></border></borders>` +
    `<cellStyleXfs count="1"><xf numFmtId="0" fontId="0" fillId="0" borderId="0"/></cellStyleXfs>` +
    `<cellXfs count="${3 + tints.length}"><xf numFmtId="0" fontId="0" fillId="0" borderId="0" xfId="0" applyAlignment="1">${wrap}</xf><xf numFmtId="0" fontId="1" fillId="2" borderId="0" xfId="0" applyFont="1" applyFill="1" applyAlignment="1">${wrap}</xf><xf numFmtId="0" fontId="2" fillId="0" borderId="1" xfId="0" applyFont="1" applyBorder="1" applyAlignment="1">${wrap}</xf>${tints.map((_, i) => `<xf numFmtId="0" fontId="${3 + i}" fillId="${3 + i}" borderId="0" xfId="0" applyFont="1" applyFill="1" applyAlignment="1">${wrap}</xf>`).join("")}</cellXfs><cellStyles count="1"><cellStyle name="Normal" xfId="0" builtinId="0"/></cellStyles></styleSheet>`;
  parts["xl/workbook.xml"] = `${HEADER}<workbook xmlns="${MAIN}" xmlns:r="${REL}"><sheets>${names.map((n, i) => `<sheet name="${esc(n)}" sheetId="${i + 1}" r:id="rId${i + 1}"/>`).join("")}</sheets></workbook>`;
  parts["xl/_rels/workbook.xml.rels"] = `${HEADER}<Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships">${names.map((_, i) => `<Relationship Id="rId${i + 1}" Type="${REL}/worksheet" Target="worksheets/sheet${i + 1}.xml"/>`).join("")}<Relationship Id="rId${names.length + 1}" Type="${REL}/styles" Target="styles.xml"/></Relationships>`;
  parts["_rels/.rels"] = `${HEADER}<Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships"><Relationship Id="rId1" Type="${REL}/officeDocument" Target="xl/workbook.xml"/></Relationships>`;
  parts["[Content_Types].xml"] = `${HEADER}<Types xmlns="http://schemas.openxmlformats.org/package/2006/content-types"><Default Extension="rels" ContentType="application/vnd.openxmlformats-package.relationships+xml"/><Default Extension="xml" ContentType="application/xml"/><Override PartName="/xl/workbook.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.sheet.main+xml"/><Override PartName="/xl/styles.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.styles+xml"/>${names.map((_, i) => `<Override PartName="/xl/worksheets/sheet${i + 1}.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.worksheet+xml"/>`).join("")}</Types>`;
  return parts;
}

/** A table, and a second sheet that counts its rows by status where it has a status column. */
export function withTotals(s: Sheet): Sheet[] {
  const text = s.rows.map((r) => r.map((v) => String(v ?? "")));
  const j = toneColumn(s.head, text);
  if (j < 0) return [s];
  const kinds = [...new Set(text.map((r) => r[j]))].filter(Boolean).sort(cellOrder);
  const rows: Cell[][] = kinds.map((k) => [k, text.filter((r) => r[j] === k).length]);
  const empty = text.filter((r) => !r[j]).length;
  if (empty) rows.push(["Empty", empty]);
  return [s, { name: "Totals", head: [s.head[j], "Rows"], rows, total: ["Total", s.rows.length] }];
}

export async function xlsxBytes(sheets: Sheet[]): Promise<Uint8Array<ArrayBuffer>> {
  const { zipSync, strToU8 } = await import("fflate");
  return zipSync(Object.fromEntries(Object.entries(xlsxParts(sheets)).map(([k, v]) => [k, strToU8(v)]))) as Uint8Array<ArrayBuffer>;
}

/** "GRC 101: Control tracker (S8)" → "GRC-101-Control-tracker-S8.xlsx", kept to letters every system accepts. */
export const fileName = (title: string) => `${title.normalize("NFKD").replace(/[^A-Za-z0-9]+/g, "-").replace(/^-+|-+$/g, "").slice(0, 80) || "table"}.xlsx`;

export async function downloadXlsx(title: string, sheets: Sheet[]) {
  const url = URL.createObjectURL(new Blob([await xlsxBytes(sheets)], { type: "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet" }));
  const a = document.createElement("a");
  a.href = url;
  a.download = fileName(title);
  document.body.appendChild(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}
