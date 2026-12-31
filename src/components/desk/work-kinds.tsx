"use client";

import { whenDmy } from "@/lib/dates";
import { holdStep } from "@/lib/desk/inbox";
import { LABS, labDone, labOpen } from "@/lib/desk/labs";
import { Fragment, useEffect, useRef, useState, useSyncExternalStore } from "react";
import { Icon } from "@/components/ui/icon";
import { useDesk } from "./desk-context";
import { isDecideCell, isFillCell, type Desk, type Step, type Task } from "@/lib/desk/model";
import { stepKey, type Progress, type RowsFeedback } from "@/lib/desk/progress";
import { api } from "@/lib/api";
import { deepMap, toCanon } from "@/lib/desk/names";
import { checkFailure, reportCheckFailure } from "@/lib/desk/check-error";
import { firstTry } from "@/lib/desk/mistakes";
import { ROW_TRIES, rowPicks, triesAt } from "@/lib/desk/row-picks";
import { gridKey, gridStatus, submitWhy } from "@/lib/desk/work";
import { CountChip, ExcelButton, Toned, press } from "./ui";
import { cellOrder, tierTone, toneColumn } from "@/lib/desk/cell-tone";
import { BRIEFS, LADDER, REGISTERS, STUDY, briefOf, checkedAnswer, handedIn, regOf, pinsWorked, standing, compareOffices, joints, splitRow, splitRows, derivedAt, exposedRows, exampleFor, cellCopied, reportDone, reportKey, briefFlags, briefSrcOk, srcKind, givenLines, ladderSteps, addRow, isSeeded, seedRows, type Brief, type Register, addedBy, briefKey, briefStatus, cellOk, cellValue, liveRow, regEmpty, regKey, regRows, regStatus, removeRow, treeQuestions, withCols, type Ladder, type RowCheckSpec, type StudyPrompt, type ChecklistSpec } from "@/lib/desk/registers";
import { useDoc, useDocs } from "./doc-text";
import { WalkCard, WalkStep } from "./walk-card";
import { NoteList } from "./step-text";
import { offerWhy, missesOf, rowWhy, studyWhy, withMiss } from "@/lib/desk/mentor-help";
import { askMentor, MentorNudge, sheetFocus, studyFocus } from "@/lib/desk/where";
import { GlossText } from "./gloss-tip";
import { ConfirmBar, asksBeforeLock } from "./confirm-lock";
import { DateField } from "@/components/app/date-field";
import { RMF, dmyToIso, folders, fileExts, fileNameOk, isDateRow, isoToDmy, receiptHash, rmfAt, rmfExpected, rmfKey, rmfMiss, same, submitCodes } from "@/lib/desk/forms";
import { ExInput, ExTextarea } from "@/components/ui/example-field";
import { COPIED_HINT, COPY_EXAMPLE, LOG_EXAMPLE } from "@/lib/desk/copied";

/**
 * The row in hand: the design's indigo dot with its halo, before the row's ID. Named by aria-label, never by
 * text: the cell's textContent is the row's ID, which the desk reads back (cellValue, rows sent to /me/desk/rows).
 */
const LiveDot = () => (
  <span role="img" aria-label="Row in hand" className="mr-1.5 inline-block h-[7px] w-[7px] rounded-full bg-[#4338CA] align-middle shadow-[0_0_0_3px_#DFE2FB]" />
);

/** The register look every table on the desk shares (register.html). */
const REG_TH = "min-w-[84px] border-y border-b-[#E3E5EA] border-t-[#E8EAEF] px-3.5 py-3 text-left align-bottom font-semibold leading-[1.4]";
const REG_THEAD = "bg-[#F8F9FB] font-sans text-[10.5px] uppercase tracking-[0.08em] text-[#6B7280]";
const REG_TD = "border-b border-[#EEF0F3] align-top";
/** The row in hand: tinted, an indigo bar on its first cell, which takes the indigo ID. */
const LIVE_ROW = "[&>td]:!bg-[#F5F6FF] [&>td:first-child]:!text-[#4338CA] [&>td:first-child]:!shadow-[inset_3px_0_0_#4338CA]";

/*
 * The work a "do" step asks for, in the shape the pack gives it (see workKind in lib/desk/model):
 * a register to fill, a value copied with its source, or a tick in the work log.
 */

/**
 * A task's register as the tool shows it, with the cells the pack leaves for the mentee as inputs.
 * Given cells are read-only; "◆" cells belong to a decision step and stay locked here. Read-only
 * after the task is submitted, and in a tool window opened for reading.
 */
export function GridWork({ taskId, toolKey, readOnly }: { taskId: string; toolKey: string; readOnly: boolean }) {
  const { desk, progress, update } = useDesk();
  const pl = desk.tp[toolKey]?.pl as { h?: string[]; r?: unknown[][]; note?: string } | undefined;
  const h = pl?.h ?? [];
  const rows = pl?.r ?? [];
  const gk = gridKey(taskId, toolKey);
  const fills = progress.grids?.[gk] ?? {};
  const set = (cell: string, v: string) => update((p) => ({ ...p, grids: { ...p.grids, [gk]: { ...(p.grids?.[gk] ?? {}), [cell]: v } } }));
  // The columns the mentee fills are the register's output columns, tinted as such; the first row with an
  // empty one is the row in hand.
  const outCols = new Set(rows.flatMap((r) => r.map((c, ci) => (isFillCell(c) ? ci : -1))).filter((ci) => ci >= 0));
  const live = readOnly ? -1 : rows.findIndex((r, ri) => r.some((c, ci) => isFillCell(c) && !(fills[`${ri},${ci}`] ?? "").trim()));
  return (
    <div className="overflow-x-auto border-b border-[#DDE1E8] bg-white">
      <table className="w-full border-collapse text-[13.5px] leading-[1.5] text-[#4B5563]">
        <thead className={REG_THEAD}>
          <tr>{h.map((x, ci) => <th key={x} className={`${REG_TH} ${outCols.has(ci) ? "!bg-[#F1F2FF] text-[#4338CA]" : ""}`}><GlossText text={x} /></th>)}</tr>
        </thead>
        <tbody>
          {rows.map((r, ri) => (
            <tr key={ri} className={live === ri ? LIVE_ROW : ""}>
              {r.map((c, ci) => {
                const cell = `${ri},${ci}`;
                if (isFillCell(c)) {
                  const v = fills[cell] ?? "";
                  return (
                    <td key={ci} className={`${REG_TD} p-0`}>
                      <ExInput
                        value={v}
                        readOnly={readOnly}
                        onChange={(e) => set(cell, e.target.value)}
                        placeholder={String(c || "e.g. one value, as the source writes it")}
                        aria-label={`${h[ci] ?? "Cell"}, row ${ri + 1}`}
                        className={`block h-full min-h-[46px] w-full min-w-[110px] px-3.5 py-3 text-[13.5px] outline-none placeholder:italic placeholder:text-[#6B7280] focus:bg-white focus:shadow-[inset_0_0_0_2px_#4338CA] ${
                          v.trim() ? "bg-white text-[#111827]" : "bg-[#EEF0FF]/70"
                        } ${readOnly ? "cursor-default" : ""}`}
                      />
                    </td>
                  );
                }
                return (
                  <td key={ci} className={`${REG_TD} px-3.5 py-3 ${outCols.has(ci) ? "bg-[#FBFBFF]" : ""} ${ci === 0 ? "whitespace-nowrap text-[12.5px] font-semibold tabular-nums text-[#6B7280]" : ci === 1 ? "text-[14px] font-semibold leading-[1.4] text-[#111827]" : ""}`}>
                    {ci === 0 && live === ri && <LiveDot />}
                    {isDecideCell(c) ? <span className="whitespace-nowrap text-[12px] font-semibold text-[#92400E]" title="Filled by a decision step">◆ decided in a decision step</span> : String(c) ? <Toned v={String(c)} h={h[ci]} /> : <span className="text-[#C4C8D0]">—</span>}
                  </td>
                );
              })}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

/** To a mentor, in place of a "Check my answers" the mentee has not pressed. */
function NotChecked({ task }: { task: Task }) {
  const { progress } = useDesk();
  return <p data-unchecked className="mt-2 text-[13px] text-[#5B6474]">{progress.submitted[task.id] ? "They handed this in without checking it." : "Not checked yet."}</p>;
}

/** Beside the register: what the step asks, and how far the register is. */
export function GridProgress({ task, s }: { task: Task; s: Step }) {
  const { desk, progress, frozen } = useDesk();
  const g = gridStatus(desk, progress, task.id, s.key);
  if (frozen) return null;
  return (
    <div className="mt-3 grid gap-2">
      <p className="flex items-start gap-2 text-[13.5px] leading-relaxed text-[#111827]">
        <Icon name="edit" size={15} className="mt-0.5 shrink-0 text-[#4338CA]" />
        Fill the tinted cells on the left, in the register itself. Finish every row you start.
      </p>
      <dl className="grid grid-cols-2 border border-[#DDE1E8]">
        <div className="border-r border-[#DDE1E8] px-3 py-2">
          <dt className="text-[11px] font-semibold uppercase tracking-[0.06em] text-[#5B6474]">Cells filled</dt>
          <dd className="font-mono text-[15px] font-semibold tabular-nums text-[#111827]">{g.filled} / {g.cells}</dd>
        </div>
        <div className="px-3 py-2">
          <dt className="text-[11px] font-semibold uppercase tracking-[0.06em] text-[#5B6474]">Rows complete</dt>
          <dd className="font-mono text-[15px] font-semibold tabular-nums text-[#111827]">{g.complete}{g.started > g.complete ? ` · ${g.started - g.complete} half-done` : ""}</dd>
        </div>
      </dl>
    </div>
  );
}

const field = "w-full rounded border border-[#C9CED8] bg-white px-3 py-2 text-[14px] text-[#111827] placeholder:text-[#6B7280] focus:border-[#4338CA] focus:outline-none focus:ring-2 focus:ring-[#4338CA]/15";

/** A value copied, and where it came from — both required, as the pack's "with evidence ref" says. */
export function CopyWork({ task, s, readOnly }: { task: Task; s: Step; readOnly: boolean }) {
  const { progress, update } = useDesk();
  const key = stepKey(task.id, s.n);
  const set = (k: string, v: string) => update((p) => ({ ...p, answers: { ...p.answers, [k]: v } }));
  return (
    <div className="mt-3 grid gap-3">
      <label className="grid gap-1.5">
        <span className="text-[11px] font-semibold uppercase tracking-[0.08em] text-[#3F4757]">Value(s) copied</span>
        <ExTextarea rows={3} readOnly={readOnly} value={progress.answers[key] ?? ""} onChange={(e) => set(key, e.target.value)} placeholder={COPY_EXAMPLE} className={`${field} resize-y leading-[1.5]`} />
      </label>
      <label className="grid gap-1.5">
        <span className="text-[11px] font-semibold uppercase tracking-[0.08em] text-[#3F4757]">Evidence ref — where it came from</span>
        <ExInput readOnly={readOnly} value={progress.answers[`${key}#ref`] ?? ""} onChange={(e) => set(`${key}#ref`, e.target.value)} placeholder="e.g. ABC-DOC-000 Section 0" className={field} />
      </label>
    </div>
  );
}

/** A platform action recorded as the pack asks: a tick in the work log, stamped with the time. */
export function LogWork({ task, s, readOnly }: { task: Task; s: Step; readOnly: boolean }) {
  const { progress, update } = useDesk();
  const key = stepKey(task.id, s.n);
  const at = progress.logs?.[key];
  const toggle = () =>
    update((p) => {
      const logs = { ...(p.logs ?? {}) };
      if (logs[key]) delete logs[key];
      else logs[key] = new Date().toISOString();
      return { ...p, logs };
    });
  return (
    <div className="mt-3 grid gap-3">
      <label className={`flex items-start gap-3 rounded border px-3 py-2.5 text-[14px] ${at ? "border-[#BBF7D0] bg-[#F0FDF4]" : "cursor-pointer border-[#DDE1E8] hover:border-[#C9CED8]"}`}>
        <input type="checkbox" checked={!!at} disabled={readOnly} onChange={toggle} className="mt-0.5 h-4 w-4 accent-[#16A34A]" />
        <span className="min-w-0">
          <span className="block font-medium text-[#111827]">I did this: {s.t}</span>
          <span className="mt-0.5 block text-[12px] text-[#5B6474]">
            {at ? `Logged ${whenDmy(at)} in your work log` : "Ticking records it in your work log with the time."}
          </span>
        </span>
      </label>
      <label className="grid gap-1.5">
        <span className="text-[11px] font-semibold uppercase tracking-[0.08em] text-[#3F4757]">Note (optional)</span>
        <ExInput readOnly={readOnly} value={progress.answers[key] ?? ""} onChange={(e) => update((p) => ({ ...p, answers: { ...p.answers, [key]: e.target.value } }))} placeholder={LOG_EXAMPLE} className={field} />
      </label>
    </div>
  );
}

/**
 * One table of Onboarding record, as the file has it: a label column and a column to fill. Each row
 * is checked against the screen it is copied from, since KR1 asks for an exact copy.
 */
export function RmfForm({ task, t, readOnly }: { task: Task; t: number; readOnly: boolean }) {
  const { desk, progress, update, start, frozen } = useDesk();
  const table = RMF.tables[t];
  const gk = rmfKey(task.id);
  const cells = progress.grids?.[gk] ?? {};
  const want = rmfExpected(desk, start, t);
  const checked = !!cells[rmfAt(t)];
  // Paths that look right and are not: the next task's folders and one stray top-level folder, so choosing is a judgment (U-01).
  const decoys = t === 1 && desk.tasks["F1.2"] ? [...folders(desk, desk.tasks["F1.2"]).slice(1), `/${desk.mentee}/01_Inputs`] : [];
  const screen = table.from.split("›").pop()!.split(",")[0].trim();
  const set = (cell: string, v: string) => update((p) => ({ ...p, grids: { ...p.grids, [gk]: { ...(p.grids?.[gk] ?? {}), [cell]: v } } }));
  return (
    <div className="mt-3 grid gap-1.5">
      <p className="text-[11px] font-semibold uppercase tracking-[0.08em] text-[#3F4757]">
        {RMF.file} · {table.title}
      </p>
      <p className="text-[12.5px] text-[#5B6474]">
        {t === 1 ? "Choose each folder's path, as shown in " : "Fill in each value from "}<strong className="font-semibold text-[#111827]">{table.from}</strong>{t === 1 ? "." : ", exactly as written there."}{!checked && !readOnly && " Then click Check my answers."}
      </p>
      <table className="w-full border-collapse border border-[#E3E5EA] text-[13.5px]">
        <tbody>
          {table.rows.map((r, i) => {
            const cell = `${t},${i}`;
            const v = cells[cell] ?? "";
            // No flag before the check: it would be the answer, row by row, as the learner types. After it, live.
            const off = !same(v, want[i]) && (checked ? true : readOnly && !!v.trim());
            return (
              <tr key={i}>
                <th scope="row" className="w-[38%] border-b border-r border-[#EEF0F3] bg-[#F8F9FB] px-3.5 py-3 text-left align-top text-[12.5px] font-semibold text-[#4B5563]">{r}</th>
                <td className="border-b border-[#EEF0F3] p-0 align-top">
                  {isDateRow(t, i) ? (
                    // Type or pick; what is shown, stored and checked is the pack's DD-MMM-YYYY (the field shows that format
                    // itself, so the "Recorded as" line that used to repeat it under the native picker is gone).
                    <span className="block">
                      <DateField
                        value={dmyToIso(v)}
                        readOnly={readOnly || frozen}
                        onChange={(iso) => set(cell, isoToDmy(iso))}
                        aria-label={`${table.title}: ${r}`}
                        aria-invalid={off}
                        className={`block min-h-[38px] w-full px-3 py-2 text-[13px] outline-none focus:shadow-[inset_0_0_0_2px_#4338CA] ${v.trim() ? "bg-white text-[#111827]" : "bg-[#EEF0FF]/70 text-[#6B7280]"}`}
                      />
                    </span>
                  ) : t === 1 ? (
                    // The Folders table: each path is chosen from the four My Tasks shows, not typed character by
                    // character, where one slash wrong was a flag (owner, 17 Nov 2026). The paths are on screen already;
                    // the act is matching each folder to its path.
                    <select
                      value={[...want, ...decoys].find((w) => same(w, v)) ?? ""}
                      disabled={readOnly}
                      onChange={(e) => set(cell, e.target.value)}
                      aria-label={`${table.title}: ${r}`}
                      aria-invalid={off}
                      className={`block min-h-[38px] w-full px-3 py-2 font-mono text-[12.5px] outline-none focus:shadow-[inset_0_0_0_2px_#4338CA] ${v.trim() ? "bg-white text-[#111827]" : "bg-[#EEF0FF]/70 text-[#5B6474]"}`}
                    >
                      <option value="">Choose the path</option>
                      {[...want, ...decoys].sort().map((w) => <option key={w} value={w}>{w}</option>)}
                    </select>
                  ) : (
                    <ExInput
                      value={v}
                      readOnly={readOnly}
                      onChange={(e) => set(cell, e.target.value)}
                      aria-label={`${table.title}: ${r}`}
                      aria-invalid={off}
                      placeholder={`As ${screen} shows it`}
                      className={`block min-h-[38px] w-full px-3 py-2 text-[13px] outline-none placeholder:italic placeholder:text-[#6B7280] focus:shadow-[inset_0_0_0_2px_#4338CA] ${v.trim() ? "bg-white text-[#111827]" : "bg-[#EEF0FF]/70"}`}
                    />
                  )}
                  {off && isDateRow(t, i) && checked && !readOnly && dmyToIso(v) && !(cells[rmfMiss(t)] ?? "").split(",").includes(String(i)) ? (
                    // A date written and checked before the plan moved: right when it was written, so it is kept, and the
                    // learner chooses to re-date it (the start-date move does not touch typed work).
                    <span data-rmf-moved className="flex flex-wrap items-center gap-2 px-3 pb-1.5 text-[12px] text-[#92400E]">
                      Your plan has moved since you wrote this date. {screen} now shows {want[i]}.
                      <button type="button" onClick={() => set(cell, want[i])} className="rounded border border-[#92400E] px-1.5 py-0.5 font-semibold hover:bg-[#FEF3C7]">Update to {want[i]}</button>
                    </span>
                  ) : off && <span className="block px-3 pb-1.5 text-[12px] text-[#92400E]">Not what {screen} shows. Read “{r}” there again.</span>}
                  {checked && !off && !readOnly && (
                    <span data-rmf-verdict="right" className="block px-3 pb-1.5 text-[12px] text-[#14532D]">Right: matches {screen}.</span>
                  )}
                </td>
              </tr>
            );
          })}
        </tbody>
      </table>
      {!readOnly && <RmfCheck task={task} t={t} />}
    </div>
  );
}

/**
 * Handing in a deliverable the way every task does: each file named by the convention, then Submit,
 * which returns the receipt the pack describes: a hash of what was handed in and the UTC time.
 */
export function SubmitWork({ task, s, readOnly }: { task: Task; s: Step; readOnly: boolean }) {
  const { desk, progress, update } = useDesk();
  const key = stepKey(task.id, s.n);
  const codes = submitCodes(task, s);
  const files = codes.filter((c) => fileExts(task, c).length);
  const name = (c: string) => progress.answers[`${key}#${c}`] ?? "";
  const at = progress.logs?.[key];
  // A message placed at the hand-in is answered first; a register handed in here (F1.2 FAM-MAP) goes in with no
  // empty cell in the columns it hands in; each file is named. The line beside Submit names the next of these.
  const why = submitWhy(desk, progress, task, s);
  const submit = async () => {
    const list = files.map((c) => name(c).trim());
    const hash = await receiptHash(desk, progress, task, list);
    // Each file its own fingerprint (tester, 4 Nov: a two-file receipt showed one hash for both). `#hash` stays the
    // hand-in's as a whole, which the step's one-line summary quotes.
    const each = list.length > 1 ? await Promise.all(list.map((f) => receiptHash(desk, progress, task, [f]))) : [];
    update((p) => ({ ...p, logs: { ...(p.logs ?? {}), [key]: new Date().toISOString() }, answers: { ...p.answers, [key]: (list.length ? list : codes).join(", "), [`${key}#hash`]: hash, ...Object.fromEntries(each.map((h, i) => [`${key}#hash#${files[i]}`, h])) } }));
  };
  // A receipt from before per-file hashes has the one hash; it is shown once, as it was.
  const perFile = files.length > 1 && files.every((c) => progress.answers[`${key}#hash#${c}`]);
  return (
    <div className="mt-3 grid gap-3">
      {!readOnly && <HandInJobs task={task} s={s} />}
      {files.map((c) => {
        const v = name(c);
        const ok = fileNameOk(desk, task, c, v);
        const ext = fileExts(task, c);
        return (
          <div key={c} data-guide="file-name" className="grid gap-1.5">
            <label htmlFor={`fn-${key}-${c}`} className="text-[11px] font-semibold uppercase tracking-[0.08em] text-[#3F4757]">File name for {c} · saved in 02_Working</label>
            <ExInput
              id={`fn-${key}-${c}`}
              data-guide="file-name-input"
              readOnly={readOnly}
              value={v}
              onChange={(e) => update((p) => ({ ...p, answers: { ...p.answers, [`${key}#${c}`]: e.target.value } }))}
              placeholder={`e.g. M0000-00000_X0.0_ABC-DE_v1.${ext[0] ?? "docx"}`}
              aria-invalid={!!v.trim() && !ok}
              aria-describedby={`fp-${key}-${c}`}
              className={`${field} font-mono text-[13px]`}
            />
            {/* The naming convention, spelled out with this mentee's own values: the four parts, what
                each one is, and the joins. "Mentee ID, task, code, version" alone said what to look up,
                not where; every value is here. */}
            <div id={`fp-${key}-${c}`} className="rounded border border-[#E9ECF1] bg-[#F7F8FA] px-3 py-2.5">
              <p className="text-[12px] text-[#3F4757]">Four parts, in this order:</p>
              <ol className="mt-1.5 grid gap-1">
                {[
                  [desk.mentee, "your mentee ID"],
                  [task.id, "this task"],
                  [c, "this file's code"],
                  ["v1", "first version"],
                ].map(([part, what], i) => (
                  <li key={what} className="grid grid-cols-[16px_auto_1fr] items-baseline gap-x-2 text-[12px]">
                    <span className="text-right font-mono text-[11px] text-[#6B7280]">{i + 1}</span>
                    <span className="font-mono text-[13px] font-semibold text-[#111827]">{part}</span>
                    <span className="text-[#5B6474]">{what}</span>
                  </li>
                ))}
              </ol>
              <p className="mt-2 text-[12px] text-[#3F4757]">
                Join them with an underscore <span className="font-mono font-semibold text-[#111827]">_</span> and end with{" "}
                <span className="font-mono font-semibold text-[#111827]">.{ext.join(" or .")}</span>
              </p>
            </div>
            {v.trim() && !ok && <span className="text-[12px] text-[#92400E]">Not quite. Type the four parts above in order, joined by _, then .{ext[0]}.</span>}
          </div>
        );
      })}
      {!files.length && <p className="text-[13.5px] text-[#3F4757]">{codes.join(", ") || "Your work"} is handed in on the platform; no file to name.</p>}
      {at ? (
        <dl data-guide="receipt" className="grid gap-1 rounded border border-[#BBF7D0] bg-[#F0FDF4] px-3 py-2.5 text-[12.5px] text-[#14532D]">
          <dt className="text-[11px] font-semibold uppercase tracking-[0.08em]">Receipt</dt>
          {perFile ? (
            files.map((c, i) => (
              <dd key={c} className="grid gap-0.5">
                <span>{(progress.answers[key] ?? "").split(", ")[i] || c}</span>
                <span className="break-all font-mono text-[11.5px]">SHA-256 {progress.answers[`${key}#hash#${c}`]}</span>
              </dd>
            ))
          ) : (
            <>
              <dd>{progress.answers[key]}</dd>
              <dd className="break-all font-mono text-[11.5px]">SHA-256 {progress.answers[`${key}#hash`]}</dd>
            </>
          )}
          <dd className="font-mono text-[11.5px]">{at.replace("T", " ").slice(0, 19)} UTC</dd>
        </dl>
      ) : null}
      {!readOnly && (
        <div className="flex flex-wrap items-center gap-3">
          <button data-guide="submit" type="button" disabled={!!why} onClick={submit} className="h-9 rounded bg-[#111827] px-4 text-[13px] font-semibold text-white hover:brightness-110 disabled:cursor-not-allowed disabled:bg-[#E3E6EC] disabled:text-[#6B7280]">
            {at ? "Save again" : "Save to 02_Working"}
          </button>
          {why && <span data-guide="submit-why" className="text-[12.5px] text-[#5B6474]">{why}</span>}
        </div>
      )}
    </div>
  );
}

/**
 * A hand-in that is more than naming and submitting (T6.1 step 8: a message, a fourth sheet, a Tech Lab, two files):
 * its jobs in order, each ticked when done, the next one marked (owner, 2 Nov 2026: "nothing walks the learner through
 * them in order"). The guide reads `data-job` / `data-state` to pick up at the next job.
 */
function HandInJobs({ task, s }: { task: Task; s: Step }) {
  const { desk, progress } = useDesk();
  const key = stepKey(task.id, s.n);
  const inj = task.inj.filter((id) => holdStep(desk, id) === s.n);
  const sheets = handedIn(task.id, s.n).filter((r) => r.steps[s.n]?.length);
  const labs = s.n === task.steps.length ? LABS.filter((l) => l.task === task.id && labOpen(l, progress)) : []; // the final hand-in only
  const files = submitCodes(task, s).filter((c) => fileExts(task, c).length).length;
  const sent = !!progress.logs?.[key];
  const jobs: { id: string; text: string; done: boolean; skipped?: boolean; lab?: (typeof LABS)[number] }[] = [
    ...(inj.length ? [{ id: "msg", text: `Reply to the ${desk.inj[inj[0]].sender}'s message: Open Inbox, below.`, done: inj.every((id) => !!progress.msgs[id]) }] : []),
    ...sheets.map((r) => ({ id: "sheet", text: r.job ?? `Fill ${r.code}.`, done: !regEmpty(desk, progress, task, s.n, r).length })),
    ...labs.map((lab) => ({ id: "lab", lab, text: `Tech Lab ${lab.tool.split("|")[1].replace(" (business SaaS)", "")} (required, ${labDone(lab, progress) ? "complete" : "not done yet"}): Systems › ${lab.tool.split("|")[1]} on the toolbar. This hand-in waits until you have marked it complete.`, done: labDone(lab, progress) })),
    { id: "files", text: files > 1 ? `Name the ${files} files, then Save to 02_Working.` : files ? "Name the file, then Save to 02_Working." : "Save to 02_Working.", done: sent },
    { id: "complete", text: "Mark step complete.", done: !!progress.done[key] },
  ];
  if (jobs.length < 3) return null; // naming, Save to 02_Working and Mark complete alone need no list
  const now = jobs.find((j) => !j.done && !j.skipped);
  return (
    <div data-guide="jobs" className="rounded border border-[#DDE1E8] bg-[#F7F8FA] px-3 py-2.5">
      <p className="text-[11px] font-semibold uppercase tracking-[0.08em] text-[#3F4757]">This step, in order</p>
      <ol className="mt-1.5 grid gap-1.5">
        {jobs.map((j, i) => (
          <li key={`${j.id}-${i}`} data-job={j.id} data-state={j.done ? "done" : j === now ? "now" : j.skipped ? "skipped" : "todo"} className={`grid grid-cols-[18px_1fr] items-baseline gap-x-2 text-[12.5px] leading-snug ${j === now ? "font-semibold text-[#111827]" : j.done ? "text-[#15803D]" : "text-[#5B6474]"}`}>
            <span className="text-right font-mono text-[11px]">{j.done ? <Icon name="check" size={12} className="inline" /> : i + 1}</span>
            <span>
              {j === now && <span className="mr-1 rounded-[3px] bg-[#EEF0FF] px-1 py-px text-[11px] font-semibold text-[#3730A3]">Next</span>}
              {j.text}
              {j.skipped && " Not done before Save to 02_Working."}
              {j.lab && !j.done && <span className="ml-2 text-[#78350F]">Open it from the toolbar: {j.lab.tool.replace("|", " › ")}</span>}
            </span>
          </li>
        ))}
      </ol>
    </div>
  );
}

/**
 * A task's template register (lib/desk/registers): worked rows read-only, the mentee's rows with the
 * current step's columns open — a drop-down where the template or step gives options — and the rest
 * shown as filled so far. A register built from nothing takes rows from the steps that add them, up
 * to its target. Read-only in a reading window and after submission.
 */
const addendumOf = (desk: Desk) => (desk.orgs.A as { addendum?: string }).addendum ?? "The addendum";
/** "D–G": the first and last of the columns a register hands in. */
const handInSpan = (reg: Register) => {
  const c = reg.handIn!.cols.map((ci) => reg.cols[ci].h.split(" ")[0]);
  if (!c.every((x) => /^[A-Z]$/.test(x))) return reg.handIn!.cols.map((ci) => reg.cols[ci].h).join(", ");
  return c.length > 1 ? `${c[0]}–${c[c.length - 1]}` : c[0];
};

/** A list of IDs, each item on one line ("E-015 Accept"): a line break falls between items, never inside an ID. */
const listed = (v: string) =>
  v ? v.split(", ").map((x, i, a) => <Fragment key={i}><span className="whitespace-nowrap">{x}</span>{i < a.length - 1 ? ", " : ""}</Fragment>) : "";

/** Deliverable codes, each on its own line with the name the programme gives it and the task that produces it.
 *  "LI-SOA; LI-RTP" and "LI-POL (5.2 check)" are read too; an entry that is not a code is shown as written. */
export function Named({ v, desk }: { v: string; desk: Desk }) {
  const tasks = Object.values(desk.tasks);
  return (
    <span className="grid gap-1">
      {v.split(/\s*[;,]\s+/).map((item) => {
        const m = item.match(/^([A-Z][A-Z0-9]*(?:-[A-Z0-9]+)+)(?: \((.+)\))?$/);
        const from = m ? tasks.filter((t) => t.subs.some((x) => x.code === m[1])) : [];
        const name = m ? from[0]?.subs.find((x) => x.code === m[1])?.name : undefined;
        if (!m || !name) return <span key={item}>{item}</span>;
        return (
          <span key={item}>
            <span className="whitespace-nowrap font-semibold">{m[1]}</span>
            <span className="text-[#5B6474]"> · {name} ({from.length > 1 ? "every task" : from[0].id}){m[2] ? `: ${m[2]}` : ""}</span>
          </span>
        );
      })}
    </span>
  );
}

/** "step 6" / "steps 6 and 7": the steps that fill the given columns, for the hand-in's line about empty cells. */
const fillSteps = (cols: number[], reg: Register) => {
  const ns = Object.entries(reg.steps).filter(([, cs]) => cs.some((c) => cols.includes(c))).map(([n]) => Number(n)).sort((a, b) => a - b);
  return ns.length ? `step${ns.length > 1 ? "s" : ""} ${ns.length > 1 ? `${ns.slice(0, -1).join(", ")} and ${ns[ns.length - 1]}` : ns[0]}` : "the step that fills the column";
};

/** A reason with every hyphenated ID ("E-035", "temp-user-99") kept on one line: a line never breaks inside one. */
const keepIds = (t: string) => t.split(/(\b[A-Za-z][A-Za-z0-9]*-[A-Za-z0-9-]*[A-Za-z0-9]\b)/).map((x, i) => (i % 2 ? <span key={i} className="whitespace-nowrap">{x}</span> : x));

/** A phone-width screen (≤ 600 px), where a checked row's reason moves under the row. */
const PHONE = "(width < 600px)";
const usePhone = () =>
  useSyncExternalStore(
    (cb) => { const m = window.matchMedia(PHONE); m.addEventListener("change", cb); return () => m.removeEventListener("change", cb); },
    () => window.matchMedia(PHONE).matches,
    () => false,
  );

export function RegisterWork({ task, s, readOnly, of }: { task: Task; s?: Step; readOnly: boolean; /** One of several registers a step hands in. */ of?: Register }) {
  const { desk, progress, update, here, frozen } = useDesk();
  const phone = usePhone();
  const reg = (of ?? regOf(task.id, s?.n ?? (here?.task === task.id ? here.n : undefined)) ?? REGISTERS[task.id])!;
  const gk = regKey(task.id, reg.code);
  const rows = regRows(reg, progress, task.id);
  const open = new Set(readOnly || !s ? [] : (reg.steps[s.n] ?? []));
  const adding = !readOnly && !!s && !!reg.grow && reg.grow.adds[s.n] !== undefined;
  // The trimming step (T3.1 step 6) removes rows; it adds none.
  const trimming = !readOnly && !!s && reg.grow?.trim === s.n;
  // The rows this step answers for (T3.1 step 1: two offices, two rows), and how many of them the register holds.
  const need = adding ? reg.grow!.adds[s!.n] : 0;
  const stepRows = adding ? rows.filter((_, ri) => addedBy(reg, progress, task.id, ri) === s!.n).length : 0;
  const full = !!reg.grow && rows.length === reg.grow.target;
  const edit = (fn: (c: Record<string, string>) => Record<string, string>) => update((p) => ({ ...p, grids: { ...p.grids, [gk]: fn(p.grids?.[gk] ?? {}) } }));
  // The AI mentor labels the learner's saved cells with these (backend tutor.own_work): names only, never a value.
  const sheetAt = s && !readOnly && !of ? stepKey(task.id, s.n) : "";
  useEffect(() => {
    if (!sheetAt) return;
    const label = (r: string[]) => r.slice(0, 2).filter(Boolean).join(" · ").slice(0, 80);
    sheetFocus.set({ task: task.id, step: s!.n, code: reg.code.slice(0, 60), cols: reg.cols.slice(0, 40).map((c) => c.h.slice(0, 80)), rows: rows.slice(0, 200).map(label) });
    return () => sheetFocus.set(null);
  }, [sheetAt, reg, rows, task.id, s]);
  // The step's rows are put in place when it opens: nobody is asked to add one. Empty rows an older build let
  // the learner pile up go; a row with anything typed stays (registers.ts seedRows).
  const held = !!reg.grow?.trim && !!progress.done[`${task.id}-${reg.grow.trim}`];
  useEffect(() => {
    if (!adding) return;
    update((p) => {
      const cells = p.grids?.[gk] ?? {};
      const next = seedRows(cells, s!.n, need, held);
      return next === cells ? p : { ...p, grids: { ...p.grids, [gk]: next } };
    });
    // When the step opens, and again if its row count changes under it.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [adding, s?.n, stepRows]);
  // A row the trimming step removed can be put back in the step that holds it; a row beyond the step's count
  // (typed on an older build) can be removed here.
  const missing = adding && isSeeded(progress.grids?.[gk] ?? {}, s!.n) ? Math.max(0, need - stepRows) : 0;
  const spare = adding && stepRows > need;
  const cuts = spare || trimming;
  // The copying steps whose rows are not all here: [step, rows held, rows it adds]. Once the trimming step is done the
  // register is meant to be smaller, so nothing is short then.
  const short: [number, number, number][] = !reg.grow || held ? [] : Object.entries(reg.grow.adds)
    .map(([n, want]) => [Number(n), rows.filter((_, ri) => addedBy(reg, progress, task.id, ri) === Number(n)).length, want] as [number, number, number])
    .filter(([n, have, want]) => have < want && !(trimming && rows.length >= reg.grow!.target) && (!s || n < s.n));
  // The trimming step can take its removals back (tester, 18 Nov 2026: one wrong click lost a row built over several
  // steps, and the register could be emptied). The × goes once the register is down to size, and Undo restores the
  // table as it was before the last removal. ponytail: held for this visit only; after a reload the row is put back
  // in the step that holds it, as before.
  const [undo, setUndo] = useState<Record<string, string>[]>([]);
  const canCut = !trimming || rows.length > reg.grow!.target;
  const set = (cell: string, v: string) => edit((c) => ({ ...c, [cell]: v }));
  // A column that arrives as a draft: in its empty cells, once, when the step opens.
  const draft = s && !readOnly ? reg.draft?.[s.n]?.(desk, progress) : undefined;
  // Until its rows are checked, a drafted column says whose it is: a filled cell otherwise reads as a finished answer.
  const drafted = draft && s && !progress.rowChecks?.[`${task.id}-${s.n}`] ? draft.col : -1;
  useEffect(() => {
    if (draft) edit((c) => ({ ...Object.fromEntries(draft.v.flatMap((x, ri) => (x ? [[`${ri},${draft.col}`, x]] : []))), ...c }));
    // Once per step.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [s?.n, !!draft]);
  // A value the column reads (`cells`) is recorded in its proper form once the mentee leaves the cell.
  const tidy = (ri: number, ci: number) => {
    const v = cellValue(reg, progress, task.id, ri, ci);
    const fixed = reg.cells?.[ci]?.fix(v, liveRow(reg, progress, task.id, ri), desk, ri, addedBy(reg, progress, task.id, ri));
    if (fixed && fixed !== v) set(`${ri},${ci}`, fixed);
  };
  // No rules between columns: rows are read across, and the step's own columns are told apart by their tint.
  const th = REG_TH;
  const td = REG_TD;
  // A working step shows what it needs and no more: the row's identity (the columns before the first
  // one it fills), the columns it fills, and nothing a later step fills. Column A goes when every row
  // shown belongs to one organisation, and the worked rows fold away behind one line.
  // The report step (F2.2 step 4) works on one column it does not fill: each row's "Report data issue".
  const reporting = !!s && !readOnly && reg.report?.step === s.n;
  const working = !!s && !readOnly && (open.size > 0 || reporting || !!reg.view?.[s.n]);
  // The hand-in step (F1.2 step 6): the mentee's rows, the columns handed in, every empty cell marked.
  const checking = !!s && !readOnly && reg.handIn?.step === s.n;
  // A derived cell still empty is not the learner's to fill: it says what writes it, and is not counted.
  const empty = checking ? new Set(regEmpty(desk, progress, task, s!.n, reg).filter((c) => { const [ri, ci] = c.split(",").map(Number); return derivedAt(reg, progress, task.id, ri, ci) === null; })) : new Set<string>();
  const [showWorked, setShowWorked] = useState(false);
  const [showEarlier, setShowEarlier] = useState(false);
  // A sprint's tracker lists every earlier sprint's rows too (CIT-S8: 38). A finding step opens on the worked example and this
  // sprint's own rows, with "show all"; any row opens in full in a panel, so a long cell is read without scrolling sideways.
  const [allRows, setAllRows] = useState(false);
  const [detail, setDetail] = useState<number | null>(null);
  const tracker = reg.code.startsWith("CIT-S");
  const firstOpen = Math.min(...open);
  // A column written from the ones this step fills is shown filling itself beside them.
  const stepCols = new Set(Object.values(reg.steps).flat());
  const derivedHere = (ci: number) => !stepCols.has(ci) && !reg.derived?.[ci]?.quiet && !!reg.derived?.[ci]?.from.some((c) => open.has(c));
  // A checklist step (F2.2 step 2) shows each check's cell beside it: the table names the row only.
  const checkingList = !!s && !readOnly && !!reg.checklist?.[s.n];
  const ident = (ci: number) => (checkingList ? ci <= 1 : reg.ident ? reg.ident.includes(ci) : ci < firstOpen && ci > 0);
  // The row's name stays in view when the table scrolls sideways (F1.2: the Standard column).
  const stick = reg.ident ? reg.ident[0] : 1;
  // Copies are checked against the addendum on screen: re-render once it has loaded.
  useDoc(addendumOf(desk));
  useDocs(reg.load ?? []);
  // Columns past the right edge: said in words, since a hidden column gives no sign it is there (tester report, 3 Dec
  // 2026: T6.1 step 1 asks for a cell in the last column, which starts off screen at laptop width).
  const scroller = useRef<HTMLDivElement>(null);
  const [moreRight, setMoreRight] = useState(false);
  const [moreLeft, setMoreLeft] = useState(false); // said only to a mentor, whose table can open part way along (below)
  useEffect(() => {
    const el = scroller.current;
    if (!el) return;
    const read = () => { setMoreRight(el.scrollWidth - el.clientWidth - el.scrollLeft > 24); setMoreLeft(el.scrollLeft > 24); };
    read();
    el.addEventListener("scroll", read, { passive: true });
    const ro = new ResizeObserver(read);
    ro.observe(el);
    if (el.firstElementChild) ro.observe(el.querySelector("table") ?? el);
    return () => { el.removeEventListener("scroll", read); ro.disconnect(); };
  }, []);
  // A mentor starts at what the mentee filled in this step: a table too wide for that is scrolled just far enough to show
  // those columns beside the row's name, and no further than the first of them.
  useEffect(() => {
    const el = scroller.current;
    if (!frozen || !el) return;
    // Filled in this step; where nothing is yet, what they filled before it.
    const now = (c: HTMLElement) => c.matches("[data-verdict]") || [...c.querySelectorAll<HTMLInputElement>("input, textarea, select")].some((x) => !!x.value);
    const before = (c: HTMLElement) => !!c.querySelector("[data-mine]");
    // A cell that sticks is always in view, and its place is measured from the page, not the table: left out.
    const all = [...el.querySelectorAll("tbody tr")].map((r) => [...r.querySelectorAll<HTMLElement>("td:not(.sticky)")]);
    const row = all.find((r) => r.some(now)) ?? all.find((r) => r.some(before));
    if (!row) return;
    const first = row.findIndex(row.some(now) ? now : before);
    const last = row[Math.max(...all.filter((r) => r.length === row.length).map((r) => r.findLastIndex((c) => now(c) || before(c))))];
    const over = last.offsetLeft + last.offsetWidth - el.clientWidth;
    if (over <= 0) return;
    // To the start of a column, so none is cut in half at the row's name.
    const named = row[0].parentElement!.querySelector<HTMLElement>("td.sticky")?.offsetWidth ?? 0;
    const start = row.slice(0, first + 1).map((c) => c.offsetLeft - named);
    el.scrollLeft = start.find((x) => x >= over) ?? start[first];
  }, [frozen, phone]);
  // On a phone a list column moves to a full-width line under its row (`list`).
  // Not in a finding step: every cell there can be the one a question asks for, under its own heading.
  const under = (ci: number) => !study && (phone ? !!reg.cols[ci].list || !!reg.cols[ci].prose : reg.cols[ci].prose === "always") && !(s && reg.steps[s.n]?.includes(ci));
  const shown = (ci: number) => !under(ci) && shownAll(ci);
  const shownAll = (ci: number) =>
    reporting ? ci === 0 || ci === 1 || ci === reg.report!.col : s && reg.view?.[s.n]?.includes(ci) ? true : checking ? (reg.handIn!.ident ? reg.handIn!.ident.includes(ci) : ident(ci)) || reg.handIn!.cols.includes(ci) : !working || open.has(ci) || derivedHere(ci) || ident(ci);
  const awaits = (ri: number, ci: number) => !!reg.awaiting?.[ci]?.(liveRow(reg, progress, task.id, ri), ri, addedBy(reg, progress, task.id, ri));
  const awaitingRows = working ? rows.filter((r, ri) => reg.mine(r, desk) && [...open].some((ci) => awaits(ri, ci))) : [];
  // Copy down: once the first of the mentee's rows holds an allowed value, the rest can take it.
  const downCol = s && working ? reg.fillDown?.[s.n] : undefined;
  const mineIdx = rows.map((_, ri) => ri).filter((ri) => reg.mine(rows[ri], desk) && (downCol === undefined || !awaits(ri, downCol)));
  const downFrom = downCol !== undefined && mineIdx.length ? cellValue(reg, progress, task.id, mineIdx[0], downCol) : "";
  const downOk = downCol !== undefined && !!downFrom && cellOk(reg, desk, progress, task.id, rows, mineIdx[0], downCol);
  const downLeft = downCol !== undefined ? mineIdx.filter((ri) => !cellOk(reg, desk, progress, task.id, rows, ri, downCol)) : [];
  const workedCount = reg.rows.filter((r) => !reg.mine(r, desk)).length;
  // A sprint's tracker keeps its worked example (row 0, the other organisation's A.8.13) in view on a working step: it is the
  // pattern every column copies and the guides point at it. Only the earlier sprints' rows fold (owner, 1 Dec 2026: on T6.2
  // step 7 the worked row was folded with the 14 earlier-sprint rows). docs/li101/check-hunt.md.
  // Every other table the same (owner, 1 Dec 2026: "the first worked row is not shown"; F1.3 step 2, T5.1 step 6 and
  // T5.2 step 2 said "the grey rows are worked examples" with all of them folded): the first worked row stays in view
  // where it holds a value in a column this step fills (registers.ts `pinsWorked`), and only the others fold.
  const pinWorked = working && !checking && (tracker || (!!s && pinsWorked(reg, desk, s.n)));
  const foldCount = workedCount - (pinWorked ? 1 : 0);
  // A consistency step (T3.2 step 12): the rows its last check flagged, fixed in place.
  const cons = s && !readOnly && reg.consistency?.step === s.n ? reg.consistency : undefined;
  const flagged = cons ? (progress.answers[`${stepKey(task.id, s!.n)}#checked`] ?? "").split(",").filter((x) => x && x !== "none").map(Number) : [];
  // A finding step (STUDY): only the worked rows, their cells clickable, the mentee's own rows folded
  // to one line. The step is about how a finished row looks, so those are the rows on the screen.
  const ladder = s && !readOnly ? LADDER[task.id]?.[s.n] : undefined;
  // A ladder step reads the same worked rows; nothing is clicked, its row is lit.
  const study = s && !readOnly ? (STUDY[task.id]?.[s.n] ?? (ladder ? [] : undefined)) : undefined;
  // A template with no worked rows (T3.2 LI-SOA): a finding step reads the template's own rows.
  // A sprint's tracker (T3.2 step 3, registers.ts `studyAll`): the step locates the learner's own rows too.
  const studyAll = !!study && (workedCount === 0 || !!reg.studyAll?.includes(s!.n));
  const ladderDone = !!ladder && (progress.acks[s ? stepKey(task.id, s.n) : ""] ?? []).includes("done");
  const sk = s ? stepKey(task.id, s.n) : "";
  const found = study ? (progress.acks[sk] ?? []) : [];
  const active = study?.find((q) => !found.includes(q.id));
  const foundAt = new Set(study ? study.map((q) => progress.answers[`${sk}#${q.id}`]).filter(Boolean) : []);
  const missAt = study ? progress.answers[`${sk}#miss`] : undefined;
  const pick = (ri: number, ci: number) => {
    if (!active) return;
    const cell = `${ri},${ci}`;
    const hit = ci === active.col && (!active.row || active.row(rows[ri].map(String)));
    update((p) => hit
      ? { ...p, acks: { ...p.acks, [sk]: [...(p.acks[sk] ?? []), active.id] }, answers: { ...p.answers, [`${sk}#${active.id}`]: cell, [`${sk}#miss`]: "" } }
      : withMiss(p, sk, active.id, cell));
  };
  const mineCount = rows.filter((r) => reg.mine(r, desk)).length;
  // A long table (over 20 rows of the learner's) says how its rows stand, and can show one kind at a time: by the column
  // the step decides, else by the last column of statuses. The rows are taken when the button is pressed, so a row being
  // changed does not leave the screen under the learner's hands; the rows keep their order, which the guides name.
  const [picked, setPicked] = useState<{ v: string; rows: number[]; step?: number } | null>(null);
  const subset = picked?.step === s?.n ? picked : null; // a filter ends with its step
  const stepRow = (ri: number) => reg.mine(rows[ri], desk) && !(s && !readOnly && reg.only?.[s.n] && !reg.only[s.n](rows[ri].map(String), progress));
  const countable = !study && !adding && !cons && mineCount > 20 ? rows.map((_, ri) => ri).filter(stepRow) : [];
  const countCol = (() => {
    if (countable.length <= 20) return -1;
    const rc = s && !readOnly ? reg.checkRows?.[s.n]?.col : undefined;
    if (rc !== undefined && shown(rc)) return rc;
    return toneColumn(reg.cols.map((c, ci) => (shown(ci) ? c.h : "")), countable.map((ri) => reg.cols.map((_, ci) => (shown(ci) ? standing(reg, progress, task.id, ri, ci) : ""))));
  })();
  // A mentor reads the picks, with what each check said beside them: their count is of the picks too.
  const countOf = (ri: number) => (readOnly && !frozen ? standing : cellValue)(reg, progress, task.id, ri, countCol).trim();
  const tally = countCol < 0 ? [] : [...new Set(countable.map(countOf))].sort((x, y) => (x ? (y ? cellOrder(x, y) : -1) : 1)).map((v) => ({ v, rows: countable.filter((ri) => countOf(ri) === v) }));
  // A tree step (F2.1 step 2): its path and tier are written by the walk beside the table, never typed.
  // A row's path cell picks that row for the walk; the row being walked is lit.
  const tree = s && working ? reg.tree?.[s.n] : undefined;
  // A checklist step (F2.2 step 2) the same way: its decision cell picks the row to check.
  const chk = s && working ? reg.checklist?.[s.n] : undefined;
  const walkCol = tree?.path ?? chk?.col;
  // Once the step's answers are checked its rows are locked: no row is walked again.
  const rowsChecked = !!s && !!reg.checkRows?.[s.n] && !!progress.rowChecks?.[`${task.id}-${s.n}`];
  // Checked wrong with tries left: the rows already right are locked, the wrong ones say so and stay open.
  const tried = s && reg.checkRows?.[s.n] && !rowsChecked ? triesAt(progress, `${task.id}-${s.n}`) : undefined;
  const walking = walkCol !== undefined && !rowsChecked && !frozen ? treeRow(reg, desk, progress, task.id, s!.n, walkCol) : undefined;
  const reported = reporting ? (progress.answers[reportKey(task.id, s!.n)] ?? "").split(",").filter((x) => x && x !== "none").map(Number) : [];
  const reportMiss = reporting ? progress.answers[`${sk}#miss`] : undefined;
  const toggleReport = (ri: number) => {
    const exposed = exposedRows(reg, desk).includes(ri);
    if (!exposed && !reported.includes(ri)) return update((p) => ({ ...p, answers: { ...p.answers, [`${sk}#miss`]: String(ri) } }));
    const next = reported.includes(ri) ? reported.filter((x) => x !== ri) : [...reported, ri];
    update((p) => ({ ...p, answers: { ...p.answers, [reportKey(task.id, s!.n)]: next.join(","), [`${sk}#miss`]: "" } }));
  };
  // In a finding step the first column names the row when the rows differ (F2.1's Asset ID); one
  // organisation on every row (F1.2) is named above the table instead. Columns the worked rows leave
  // empty (a later step's) are not shown.
  const worked = rows.map((_, ri) => ri).filter((ri) => studyAll || !reg.mine(rows[ri], desk));
  const sameFirst = worked.every((ri) => rows[ri][0] === rows[worked[0]]?.[0]);
  // A later step's column the worked rows give nothing for is hidden too (F2.2 Fix: "—" by itself).
  const studyHide = (ci: number) => (ci === 0 && sameFirst) || worked.every((ri) => !cellValue(reg, progress, task.id, ri, ci)) || (stepCols.has(ci) && worked.every((ri) => !rows[ri][ci]));
  const filledBy = new Set([...Object.values(reg.steps).flat(), ...Object.keys(reg.derived ?? {}).map(Number)]);
  const firstFill = Math.min(...Object.keys(reg.steps).map(Number));
  // Output columns: the ones this step fills; on a register only read (a hand-in, a View), every column the mentee filled.
  const out = (ci: number) => open.has(ci) || (!working && filledBy.has(ci));
  // The row in hand, where no walk picks one: the first of the step's own rows with a cell still to fill. A row
  // with all of them filled carries a quiet check (filled, not marked right: the step's check says that).
  const toFill = (ri: number, ci: number) => !rows[ri][ci] && !awaits(ri, ci) && derivedAt(reg, progress, task.id, ri, ci) === null;
  const ownRow = (ri: number) => reg.mine(rows[ri], desk) && (!adding || addedBy(reg, progress, task.id, ri) === s!.n) && (!s || !reg.only?.[s.n] || reg.only[s.n](rows[ri].map(String), progress));
  const filling = working && !study && !reporting && !cons && walkCol === undefined && !rowsChecked && open.size > 0;
  const fillCols = (ri: number) => [...open].filter((ci) => toFill(ri, ci));
  const live = filling && !frozen ? rows.findIndex((_, ri) => ownRow(ri) && fillCols(ri).some((ci) => !cellValue(reg, progress, task.id, ri, ci).trim())) : -1;
  const rowFilled = (ri: number) => filling && ownRow(ri) && fillCols(ri).length > 0 && fillCols(ri).every((ci) => !!cellValue(reg, progress, task.id, ri, ci).trim());
  // A cell the mentee filled themselves, marked when a mentor reads it: not one given, numbered or worked out from others.
  const theirs = (ri: number, ci: number) => !!frozen && reg.mine(rows[ri], desk) && !rows[ri][ci] && !reg.cols[ci].auto && derivedAt(reg, progress, task.id, ri, ci) === null;
  const inHand = walking ?? (live >= 0 ? live : undefined);
  const firstShown = reg.cols.findIndex((_, ci) => shown(ci));
  const readRow = (ri: number) => (
    <button type="button" onClick={() => setDetail(detail === ri ? null : ri)} aria-expanded={detail === ri} aria-label={`Read ${rows[ri][1]} in full`} title="Read this row in full" className="ml-1.5 inline-grid h-6 w-6 place-items-center rounded align-middle text-[#4338CA] hover:bg-[#EEF0FF] focus-ring">
      <Icon name={detail === ri ? "chevronDown" : "chevronRight"} size={13} />
    </button>
  );
  // A question about an earlier sprint's row (T5.2 step 6: "the status sprint 1 gave A.5.4") opens the folded rows by
  // itself: its row was hidden behind "Show all", so the learner clicked a visible row and got "Not that cell".
  const needEarlier = !!(study && tracker && active?.row && rows.some((r, ri) => ri !== 0 && !reg.mine(r, desk) && active.row!(r.map(String))));
  const showAll = allRows || needEarlier;
  const hiddenRows = study && tracker && !showAll ? rows.filter((r, ri) => !reg.mine(r, desk) && ri !== 0).length : 0;
  // "CLS-RES · Classification worksheet (template T-CLS)": the template sits beside the caption, quieter.
  const tm = reg.title.match(/^(.*?)\s*\((template [^)]*)\)$/i);
  const caption = tm ? tm[1] : reg.title;
  const template = tm ? tm[2][0].toUpperCase() + tm[2].slice(1) : "";
  return (
    <div ref={scroller} data-guide="register" data-reg={reg.code} className="overflow-x-auto border-b border-[#DDE1E8] bg-white">
      {moreRight && (
        <p data-guide="more-right" className="sticky left-0 flex flex-wrap items-center justify-end gap-2 border-b border-[#FDE68A] bg-[#FFFBEB] px-3 py-1 text-[12px] text-[#78350F]">
          More columns to the right: scroll the table sideways.
          <button type="button" onClick={() => scroller.current?.scrollBy({ left: scroller.current.clientWidth * 0.7, behavior: "smooth" })} className="rounded border border-[#F59E0B] bg-white px-2 py-0.5 text-[12px] font-semibold text-[#78350F] focus-ring">Show them →</button>
        </p>
      )}
      {frozen && moreLeft && (
        <p className="sticky left-0 flex flex-wrap items-center gap-2 border-b border-[#DDE1E8] bg-[#F7F8FA] px-3 py-1 text-[12px] text-[#3F4757]">
          <button type="button" onClick={() => scroller.current?.scrollTo({ left: 0, behavior: "smooth" })} className="rounded border border-[#C9CED8] bg-white px-2 py-0.5 text-[12px] font-semibold text-[#111827] focus-ring">Show the first columns</button>
          More columns to the left.
        </p>
      )}
      {/* The sheet's caption: its code and name, then the template it is built on, quieter. */}
      <p className="sticky left-0 flex flex-wrap items-baseline gap-x-2.5 gap-y-1 bg-white px-4 pb-3 pt-4 sm:px-5">
        <span className="font-sans text-[11px] font-semibold uppercase tracking-[0.09em] text-[#111827]">{caption}</span>
        {template && <span className="text-[12.5px] text-[#6B7280]">{template}</span>}
        {!study && (!working || showWorked || pinWorked) && reg.rows.some((r) => !reg.mine(r, desk)) && (
          <span className="text-[12.5px] text-[#6B7280]"><span className="font-medium text-[#4338CA]">{frozen ? "Their" : "Your"} rows</span> · worked examples in grey</span>
        )}
        {reg.grow && <span className={`ml-auto text-[12.5px] font-semibold tabular-nums ${full ? "text-[#15803D]" : "text-[#4B5563]"}`}>{rows.length} / {reg.grow.target} rows</span>}
      </p>
      {working && s && reg.helper?.[s.n] && (
        // Where every row's answer is read, said once: the same place serves all of them.
        <p data-guide="facts" className="sticky left-0 flex items-center gap-2 border-b border-[#E9ECF1] bg-[#FFFBF2] px-3 py-2 text-[12.5px] text-[#78350F]">
          <span className="h-[7px] w-[7px] shrink-0 rounded-full bg-[#F59E0B]" aria-hidden />
          <span>What kind of instrument each standard is: read it in <strong className="font-semibold">Learn › Framework Quick Reference</strong>.</span>
        </p>
      )}
      {awaitingRows.length > 0 && (
        // Rows the pack gives no content for in this step's column: said once, above the table.
        <p data-guide="awaiting" className="sticky left-0 flex items-start gap-2 border-b border-[#E9ECF1] bg-[#F7F8FA] px-3 py-2 text-[12.5px] leading-snug text-[#3F4757]">
          <Icon name="info" size={14} className="mt-px shrink-0 text-[#5B6474]" />
          {reg.awaitingNote ? (
            <span><strong className="font-semibold">Awaiting content:</strong> {reg.awaitingNote(desk, s?.n)}</span>
          ) : (
            <span>
              <strong className="font-semibold">Awaiting content:</strong> {awaitingRows.map((r) => String(r[1]).split(" (")[0]).join(" and ")}.{" "}
              {addendumOf(desk)} names {awaitingRows.length > 1 ? "them" : "it"} in no office row of Section 2, and Section 3 does not say &ldquo;all offices&rdquo;. The programme is adding this; leave {awaitingRows.length > 1 ? "these cells" : "this cell"} as {awaitingRows.length > 1 ? "they are" : "it is"}.
            </span>
          )}
        </p>
      )}
      {/* Not on a register the step itself fills (T6.2 LVR-KPI): its own work and check say what is left. */}
      {checking && open.size === 0 && (
        <p data-guide="empty-check" className={`sticky left-0 flex items-center gap-2 border-b px-3 py-2 text-[12.5px] ${empty.size ? "border-[#FDE68A] bg-[#FFFBEB] text-[#78350F]" : "border-[#BBF7D0] bg-[#F0FDF4] text-[#14532D]"}`}>
          <Icon name={empty.size ? "info" : "checkCircle"} size={14} className="shrink-0" />
          {empty.size
            ? `${empty.size} empty cell${empty.size > 1 ? "s" : ""} in columns ${handInSpan(reg)} of your rows. An empty cell fails the automated review, so ${empty.size > 1 ? "each is" : "it is"} marked amber. Fill ${empty.size > 1 ? "them" : "it"} in ${fillSteps([...empty].map((c) => Number(c.split(",")[1])), reg)}.`
            : `No empty cell in columns ${handInSpan(reg)} of your ${mineCount} rows.`}
        </p>
      )}
      {study && (
        <p className="sticky left-0 flex items-center gap-2 border-b border-[#E9ECF1] bg-[#F7F8FF] px-3 py-2 text-[12.5px] text-[#3730A3]">
          <Icon name="info" size={14} className="shrink-0" />
          {studyAll && Object.values(reg.steps).some((c) => c.length) ? `${reg.code} lists ${rows.length} rows. Your decisions fill them from step ${firstFill}.` : studyAll || mineCount === 0 ? `${reg.code} is given and fixed: ${rows.length} rows, read-only.` : <>Showing the {rows.length - mineCount} worked rows {sameFirst ? `of ${rows[worked[0]]?.[0]}` : `(${worked.map((ri) => rows[ri][0]).join(", ")})`}. Your {mineCount} rows are filled from step {firstFill}, the same way.</>}
        </p>
      )}
      {drafted >= 0 && (
        // Tester, 23 Nov 2026: the filled cells looked like finished answers and were checked as they stood.
        <p data-guide="draft-banner" className="sticky left-0 flex items-start gap-2 border-b border-[#FDE68A] bg-[#FFFBEB] px-3 py-2 text-[12.5px] leading-snug text-[#78350F]">
          <Icon name="info" size={14} className="mt-px shrink-0" />
          <span>
            <strong className="font-semibold">A colleague&rsquo;s draft, not your answers.</strong> {reg.draftBy?.[s!.n] ?? "A colleague filled"} <strong className="font-semibold">{reg.cols[drafted].h}</strong> before you opened this step. It is not taken from your earlier tasks, and some of it may be wrong. Read each cell against the source and correct what differs. Check my answers locks the rows, and you get one check.
          </span>
        </p>
      )}
      {tracker && study && !needEarlier && (hiddenRows > 0 || allRows) && (
        <button type="button" data-guide="all-rows" onClick={() => setAllRows(!allRows)} className="sticky left-0 flex w-full items-center gap-1.5 border-b border-[#E9ECF1] bg-[#F7F8FA] px-3 py-2 text-left text-[12.5px] text-[#3F4757] hover:bg-[#F3F4F7] focus-ring">
          <Icon name={allRows ? "chevronDown" : "chevronRight"} size={13} />
          {allRows ? `Showing all ${rows.length} rows. Show only the worked example and this sprint's ${mineCount}` : `Showing the worked example and this sprint's ${mineCount} rows. Show all ${rows.length}, with the earlier sprints'`}
        </button>
      )}
      {tracker && detail !== null && rows[detail] && (
        <section data-guide="row-detail" aria-label={`${rows[detail][1]} in full`} className="sticky left-0 max-w-[760px] border-b border-[#C7CBF5] bg-[#F7F8FF] px-4 py-3 text-[13.5px] leading-[1.55] text-[#1F2937]">
          <div className="flex items-baseline gap-2">
            <h3 className="font-semibold text-[#111827]">{rows[detail][1]} · {rows[detail][2]}</h3>
            <span className="text-[12.5px] text-[#5B6474]">{rows[detail][0]} · owner {rows[detail][3]}</span>
            <button type="button" onClick={() => setDetail(null)} aria-label="Close the row" className="ml-auto grid h-7 w-7 place-items-center rounded text-[#3F4757] hover:bg-white focus-ring"><Icon name="x" size={14} /></button>
          </div>
          {[4, 5, 6, 7, 8, 9].map((ci) => {
            const v = cellValue(reg, progress, task.id, detail, ci);
            return v ? <p key={ci} className="mt-2"><span className="block text-[11px] font-semibold uppercase tracking-[0.06em] text-[#5B6474]">{reg.cols[ci].h}</span>{v}</p> : null;
          })}
        </section>
      )}
      {reg.cols.some((c) => c.prose) && (
        <p className="sticky left-0 border-b border-[#E9ECF1] bg-white px-3 py-1.5 text-[12px] text-[#5B6474]">
          Written cells are format-checked and kept with your hand-in. No person marks them.{" "}
          {!frozen && <a href="/app/guide#marking" target="_blank" rel="noreferrer" className="font-medium text-[#4338CA] underline">How cells are marked</a>}
        </p>
      )}
      {readOnly && rows.length > 0 && (
        <div className="sticky left-0 flex border-b border-[#E9ECF1] bg-white px-3 py-1.5">
          <ExcelButton title={reg.title} sheet={() => {
            // The columns on screen, each cell as it stands: where a check corrected it, the corrected value.
            const cs = reg.cols.map((_, ci) => ci).filter(shownAll);
            return { head: cs.map((ci) => reg.cols[ci].h), rows: rows.map((_, ri) => cs.map((ci) => standing(reg, progress, task.id, ri, ci))) };
          }} />
        </div>
      )}
      {tally.length > 1 && tally.length <= 7 && (
        <div role="group" data-reg-filter aria-label={`Show rows by ${reg.cols[countCol].h}`} className="sticky left-0 flex flex-wrap items-center gap-1.5 border-b border-[#E9ECF1] bg-white px-3 py-2 text-[12.5px] text-[#3F4757]">
          <span className="mr-0.5">{reg.cols[countCol].h}</span>
          {tally.map((t) => <CountChip key={t.v} v={t.v} label={t.v || "Empty"} h={reg.cols[countCol].h} n={t.rows.length} on={subset?.v === t.v} onClick={() => setPicked(subset?.v === t.v ? null : { ...t, step: s?.n })} />)}
          {subset && <><span role="status" className="ml-1 tabular-nums text-[#5B6474]">Showing {subset.rows.length} of {countable.length} rows</span><button type="button" onClick={() => setPicked(null)} className={`rounded px-1.5 py-0.5 font-semibold text-[#4338CA] hover:bg-[#EEF0FF] ${press}`}>Show all</button></>}
        </div>
      )}
      <table className="w-full border-collapse text-[13.5px] leading-[1.5] text-[#4B5563]">
        <thead className="bg-[#F8F9FB] font-sans text-[10.5px] uppercase tracking-[0.08em] text-[#6B7280]">
          <tr>
            {/* In a finding step column A is the same organisation on every row: named above instead. */}
            {reg.cols.map((c, ci) => (study && studyHide(ci)) || !shown(ci) ? null : <th key={c.h} style={((w) => (c.wrap ? { whiteSpace: "normal", minWidth: w ?? 110 } : w ? { minWidth: w } : undefined))(phone && (working || checking || study) && ci === stick && c.w ? Math.min(c.w, 132) : c.w)} title={working && derivedHere(ci) ? "Filled by itself from the columns you fill" : tree && open.has(ci) ? "Written by the walk beside the table" : undefined} className={`${th} ${(working || checking || study) && ci === stick ? "sticky left-0 z-[1] bg-[#F8F9FB] shadow-[1px_0_0_#E3E5EA]" : ""} ${out(ci) ? "!bg-[#F1F2FF] text-[#4338CA]" : ""} ${c.auto ? "sticky left-0 z-[1] bg-[#F8F9FB] shadow-[1px_0_0_#E3E5EA]" : ""} ${c.pin && !phone && open.has(ci) ? "sticky right-0 z-[1] shadow-[-1px_0_0_#DDE1E8]" : ""} ${c.what ? "align-top" : ""}`}><GlossText text={c.h} />{ci === drafted && <span data-guide="draft-tag" className="mt-1 block w-fit rounded border border-dashed border-[#B45309] bg-[#FFFBEB] px-1.5 py-px font-sans text-[10.5px] font-semibold normal-case tracking-normal text-[#92400E]">Colleague&rsquo;s draft · review and correct</span>}{c.what && <span className="mt-1 block max-w-[30ch] font-sans text-[11.5px] font-normal normal-case leading-snug tracking-normal text-[#6B7280]">{c.what}</span>}</th>)}
            {cuts && <th className={th}><span className="sr-only">Remove</span></th>}
          </tr>
        </thead>
        <tbody>
          {rows.map((r, ri) => {
            const mine = reg.mine(r, desk);
            const by = reg.grow ? addedBy(reg, progress, task.id, ri) : 0;
            if (subset && tally.length > 1 && !subset.rows.includes(ri)) return null;
            if (study && mine && !studyAll) return null;
            if (study && tracker && !showAll && !mine && ri !== 0) return null;
            // A step that works on some rows only (T3.2 steps 10–11: the deep-dive controls).
            if (s && !readOnly && reg.only?.[s.n] && !reg.only[s.n](r.map(String), progress) && !(pinWorked && ri === 0)) return null;
            if (cons && !flagged.includes(ri)) return null;
            const lit = !!ladder && ladder.row(r.map(String));
            if (study)
              return (
                <tr key={ri} data-worked={(!mine && ri === 0) || undefined} data-guide={lit ? "ladder-row" : undefined} className={lit ? "bg-[#F7F8FF] shadow-[inset_3px_0_0_#4338CA]" : ""}>
                  {reg.cols.map((c, ci) => {
                    if (studyHide(ci)) return null;
                    const cell = `${ri},${ci}`;
                    const slip = s && reg.slips?.[s.n]?.col === ci && !foundAt.has(cell) ? reg.slips[s.n].at[r[0]] : undefined;
                    const v = slip ?? cellValue(reg, progress, task.id, ri, ci);
                    const tone = foundAt.has(cell) || (lit && ladderDone && ci === ladder!.col) ? "bg-[#DCFCE7] text-[#14532D] font-semibold shadow-[inset_0_0_0_2px_#16A34A]" : missAt === cell ? "bg-[#FEF3C7] shadow-[inset_0_0_0_2px_#F59E0B]" : ladder ? "" : "hover:bg-[#EEF0FF]";
                    return (
                      // The row's name stays in view when the table scrolls sideways.
                      <td key={ci} className={`${td} p-0 ${ci === stick ? "sticky left-0 z-[1] bg-white shadow-[1px_0_0_#DDE1E8]" : ""}`}>
                        <button
                          type="button"
                          onClick={() => pick(ri, ci)}
                          disabled={!active || !!ladder || frozen}
                          aria-label={`${c.h}, ${r[1]}: ${v || "empty"}`}
                          className={`block min-h-[38px] w-full px-3 py-2 text-left text-[13px] text-[#111827] focus-ring disabled:cursor-default ${tone}`}
                        >
                          {v ? (theirs(ri, ci) && !slip ? <span data-mine>{v}</span> : <Toned v={v} h={c.h} />) : null}
                          {/* Amber alone did not say "wrong": the hint is beside the table, often below the fold. */}
                          {missAt === cell && !foundAt.has(cell) && <span data-miss className="mt-1 block text-[11.5px] font-semibold text-[#92400E]">Not this cell. Read the hint under the question, then try another.</span>}
                        </button>
                        {tracker && ci === stick && readRow(ri)}
                      </td>
                    );
                  })}
                </tr>
              );
            if ((working || checking) && !mine && !showWorked && !(pinWorked && ri === 0)) return null;
            // An adding step works on its own new rows: the earlier steps' rows fold behind one line.
            if (adding && by !== s!.n && !showEarlier) return null;
            // A checked row's reason: beside the answer on a wide screen; on a phone, full width under the row,
            // since the verdict column can sit past the screen's edge (owner, 28 Oct 2026).
            const rcRow = s ? reg.checkRows?.[s.n] : undefined;
            const rowFb = rcRow && mine && shown(rcRow.col) ? progress.rowChecks?.[`${task.id}-${s!.n}`]?.rows[cellValue(reg, progress, task.id, ri, rcRow.label)] : undefined;
            const at = tried && rcRow && mine ? tried.rows[cellValue(reg, progress, task.id, ri, rcRow.label)] : undefined;
            const changed = !!at && [rcRow!.col, ...withCols(rcRow!)].map((ci) => cellValue(reg, progress, task.id, ri, ci)).join(" · ") !== at.last;
            const mark = at && !at.right ? (
              <span data-tried={changed ? "changed" : "wrong"} className={`flex items-center gap-1 px-3 pb-1.5 text-[12px] leading-snug ${changed ? "text-[#5B6474]" : "font-semibold text-[#B42318]"}`}>
                <Icon name={changed ? "edit" : "x"} size={12} className="shrink-0" /> {changed ? "Changed. Not checked yet." : frozen ? "Wrong" : "Wrong. Try again."}
              </span>
            ) : null;
            return (
              <Fragment key={ri}>
              <tr data-row={ri} data-worked={(!mine && ri === 0) || undefined} data-live={inHand === ri || undefined} className={mine ? (inHand === ri ? LIVE_ROW : "") : "bg-[#FAFAFB] text-[#6B7280]"}>
                {reg.cols.map((c, ci) => {
                  if (!shown(ci)) return null;
                  const v = cellValue(reg, progress, task.id, ri, ci);
                  const cell = `${ri},${ci}`;
                  const label = `${c.h}, row ${ri + 1}`;
                  // Awaiting even where a split copied a value in (T3.1: an article the new duty does not name).
                  if (mine && !r[ci] && (!v.trim() || reg.split) && awaits(ri, ci))
                    return (
                      <td key={ci} className={`${td} px-3.5 py-3 text-[12.5px] italic text-[#6B7280]`} title="Not in the pack yet: see the note above the table">
                        Awaiting content
                      </td>
                    );
                  // A per-row decision already checked: the pick, locked, with its verdict and reason. First,
                  // so that a walk's tier, or a value the platform records, shows it too.
                  const rc = s ? reg.checkRows?.[s.n] : undefined;
                  const fb = rc && ci === rc.col && mine ? progress.rowChecks?.[`${task.id}-${s!.n}`]?.rows[cellValue(reg, progress, task.id, ri, rc.label)] ?? (at?.right ? { pick: at.last, best: at.last, correct: true, why: "" } : undefined) : undefined;
                  if (fb)
                    return (
                      <td key={ci} data-verdict={fb.correct === true ? "right" : fb.correct === false ? "wrong" : "unscored"} className={`${td} px-3.5 py-3 ${fb.correct === true ? "bg-[#F0FDF4]" : fb.correct === false ? "bg-[#FFFBEB]" : "bg-[#F7F8FA]"}`}>
                        <span className="flex items-start gap-1.5 text-[13px] font-medium text-[#111827]">
                          <Icon name={fb.correct === true ? "checkCircle" : "info"} size={14} className={`mt-0.5 shrink-0 ${fb.correct === true ? "text-[#15803D]" : fb.correct === false ? "text-[#B45309]" : "text-[#5B6474]"}`} />
                          {fb.pick}
                        </span>
                        {fb.correct !== true && fb.best && (
                          <span className="mt-0.5 block text-[12px] text-[#78350F]">
                            {fb.correct === false ? "Answer: " : "Answer (not one of the options): "}
                            <strong className="font-semibold">{fb.best}</strong>
                          </span>
                        )}
                        <span className="mt-0.5 block max-w-[280px] text-[12px] leading-snug text-[#5B6474] max-[600px]:hidden">{keepIds(fb.why)}</span>
                      </td>
                    );
                  if (walkCol !== undefined && mine && ci === walkCol)
                    return (
                      <td key={ci} className={`${td} bg-[#FBFBFF] p-0`}>
                        <button
                          type="button"
                          data-walked={v ? "true" : undefined}
                          disabled={rowsChecked || at?.right}
                          onClick={() => update((p) => ({ ...p, answers: { ...p.answers, [`${sk}#row`]: String(ri) } }))}
                          aria-label={tree ? `Walk the tree for ${r[0]}` : `Check ${r[0]} against the checklist`}
                          className={`block min-h-[46px] w-full min-w-[170px] px-3.5 py-3 text-left text-[12.5px] leading-snug focus-ring enabled:hover:bg-[#EEF0FF] disabled:cursor-default ${v ? "text-[13.5px] text-[#111827]" : "text-[#9CA3AF]"}`}
                        >
                          {v || (walking === ri ? (
                            <span className="inline-flex items-center gap-1.5 font-semibold text-[#4338CA]">
                              <span aria-hidden className="h-[7px] w-[7px] shrink-0 rounded-full bg-[#4338CA] shadow-[0_0_0_3px_#DFE2FB]" />
                              {tree ? "Walking it now" : "Checking it now"}
                            </span>
                          ) : tree ? "Not walked yet" : "Not checked yet")}
                        </button>
                        {ci === rcRow?.col && mark}
                      </td>
                    );
                  if ((tree && mine && ci === tree.tier) || (chk?.codes === ci && mine))
                    return <td key={ci} className={`${td} whitespace-nowrap bg-[#FBFBFF] px-3.5 py-3 ${v ? "font-medium text-[#111827]" : "text-[#C4C8D0]"}`}>{v ? <Toned v={v} h={c.h} /> : "—"}{ci === rcRow?.col && mark}</td>;
                  if (reporting && mine && ci === reg.report!.col)
                    return (
                      <td key={ci} className={`${td} px-3.5 py-3`}>
                        <span className="block text-[#111827]">{v}</span>
                        {!readOnly && (
                          <button
                            type="button"
                            data-reported={reported.includes(ri) ? "true" : undefined}
                            onClick={() => toggleReport(ri)}
                            aria-label={`Report data issue: ${r[0]}`}
                            className={`mt-1.5 inline-flex h-7 items-center gap-1 rounded border px-2 text-[12px] font-semibold focus-ring ${reported.includes(ri) ? "border-[#BBF7D0] bg-[#F0FDF4] text-[#15803D]" : "border-[#C9CED8] bg-white text-[#3F4757] hover:border-[#4338CA]"}`}
                          >
                            {reported.includes(ri) ? <><Icon name="check" size={12} /> Reported · undo</> : "Report data issue"}
                          </button>
                        )}
                        {reportMiss === String(ri) && <span className="mt-1 block max-w-[240px] text-[12px] leading-snug text-[#92400E]">Its content note says {v}: nothing to report here.</span>}
                      </td>
                    );
                  // A value the platform writes on this row (F2.2: an accepted item's defect code "none").
                  if (mine && open.has(ci) && derivedAt(reg, progress, task.id, ri, ci) !== null)
                    return <td key={ci} className={`${td} ${c.wrap ? "" : "whitespace-nowrap"} bg-[#FBFBFF] px-3.5 py-3`} title="Recorded by itself"><Toned v={v} h={c.h} /></td>;
                  // A column judged with the decided one (`with`) locks with it once checked (F1.3 step 2's source).
                  if (mine && !r[ci] && !c.auto && open.has(ci) && (!adding || by === s!.n) && !((rowsChecked || at?.right) && !!rc && withCols(rc).includes(ci))) {
                    const base = `block min-h-[38px] w-full min-w-[150px] px-3 py-2 text-[13px] outline-none focus:shadow-[inset_0_0_0_2px_#4338CA] ${v.trim() ? "bg-white text-[#111827]" : "bg-[#EEF0FF]/70"}`;
                    const opts = c.opts === "step" ? s?.opt : typeof c.opts === "function" ? c.opts(desk, liveRow(reg, progress, task.id, ri), by, progress) : c.opts;
                    const rule = reg.cells?.[ci];
                    const dated = typeof c.date === "function" ? c.date(liveRow(reg, progress, task.id, ri)) : c.date;
                    const copied = !opts && !dated && cellCopied(desk, reg, ci, v);
                    const off = copied || (!!rule && !!v.trim() && rule.fix(v, liveRow(reg, progress, task.id, ri), desk, ri, by) === null);
                    const ex = opts || dated ? undefined : exampleFor(desk, reg, ci, s?.n);
                    return (
                      <td key={ci} className={`${td} p-0 ${c.pin && !phone && open.has(ci) ? "sticky right-0 z-[1] bg-white shadow-[-1px_0_0_#DDE1E8]" : ""}`}>
                        {opts && opts.some((o) => o.length > 40) ? (
                          // A select cannot wrap: where the options are sentences (T7.2's "so what" lines) the chosen one would be
                          // cut at the cell's edge. The cell shows it wrapped in full; the select, invisible, lies over it and takes
                          // the click and the keyboard. Short drop-downs stay native.
                          <div className="relative focus-within:shadow-[inset_0_0_0_2px_#4338CA] max-[600px]:max-w-[230px]">
                            <span aria-hidden data-chosen className={`${base.replace(/focus:\S+/, "")} whitespace-normal pr-8 leading-snug ${v ? "" : "text-[#3F4757]"}`}>{v || "Choose…"}</span>
                            <Icon name="chevronDown" size={14} className="pointer-events-none absolute right-2.5 top-3 text-[#3F4757]" />
                            <select value={v} onChange={(e) => set(cell, e.target.value)} aria-label={label} aria-invalid={off} className="absolute inset-0 h-full w-full cursor-pointer opacity-0">
                              <option value="">Choose…</option>
                              {opts.map((o) => <option key={o}>{o}</option>)}
                            </select>
                          </div>
                        ) : opts ? (
                          <select value={v} onChange={(e) => set(cell, e.target.value)} aria-label={label} aria-invalid={off} className={base}>
                            <option value="">Choose…</option>
                            {opts.map((o) => <option key={o}>{o}</option>)}
                          </select>
                        ) : null}
                        {opts ? null : dated ? (
                          // A date is picked, not typed: no format to get wrong. A value typed before this was a picker
                          // and never tidied to YYYY-MM-DD shows as empty and is flagged below.
                          dated === "time" ? (
                            // A date and time, picked: stored as the pack writes a time, "2026-01-31 09:00 UTC".
                            <div className={`flex items-center ${v.trim() ? "bg-white" : "bg-[#EEF0FF]/70"}`}>
                              <input type="datetime-local" value={v.match(/^(\d{4}-\d{2}-\d{2})[ T](\d{2}:\d{2})/)?.slice(1, 3).join("T") ?? ""} onChange={(e) => set(cell, e.target.value ? `${e.target.value.slice(0, 16).replace("T", " ")} UTC` : "")} aria-label={label} aria-invalid={off} className={`${base} !bg-transparent tabular-nums`} />
                              <span className="shrink-0 pl-1 pr-3 text-[12px] font-semibold text-[#5B6474]">UTC</span>
                            </div>
                          ) :
                          <div className={`flex items-center ${v.trim() ? "bg-white" : "bg-[#EEF0FF]/70"}`}>
                            <DateField value={/^\d{4}-\d{2}-\d{2}$/.test(v) ? v : ""} disabled={v === "none"} readOnly={frozen} onChange={(iso) => set(cell, iso)} aria-label={label} aria-invalid={off} className={`${base} !bg-transparent tabular-nums disabled:text-[#6B7280]`} />
                            {dated === "none" && (
                              <label className="flex shrink-0 cursor-pointer items-center gap-1.5 pl-1 pr-3 text-[12.5px] text-[#3F4757]">
                                <input type="checkbox" data-none={label} checked={v === "none"} onChange={(e) => set(cell, e.target.checked ? "none" : "")} className="h-4 w-4 accent-[#4338CA]" />
                                none
                              </label>
                            )}
                          </div>
                        ) : c.w ? (
                          // A long value (a sentence) wraps and the box grows with it, rather than clip.
                          <textarea rows={1} value={v} onChange={(e) => set(cell, e.target.value)} onKeyDown={(e) => e.key === "Enter" && e.preventDefault()} onBlur={() => tidy(ri, ci)} placeholder={ex ?? "e.g. a few words"} aria-label={label} aria-describedby={ex && `ex-${gk}-${ci}`} aria-invalid={off} className={`${base} block resize-none leading-snug [field-sizing:content] placeholder:italic placeholder:text-[#6B7280]`} />
                        ) : (
                          <input value={v} onChange={(e) => set(cell, e.target.value)} onBlur={() => tidy(ri, ci)} placeholder={ex ?? "e.g. a few words"} aria-label={label} aria-describedby={ex && `ex-${gk}-${ci}`} aria-invalid={off} className={`${base} placeholder:italic placeholder:text-[#6B7280]`} />
                        )}
                        {ci === rcRow?.col && mark}
                        {off && <span className="block max-w-[260px] px-3 pb-1.5 text-[12px] leading-snug text-[#92400E]">{copied ? COPIED_HINT : rule!.hint(liveRow(reg, progress, task.id, ri), desk, ri, by)}</span>}
                        {/* A format-only cell (`kept`) that passes says so, and says what the check was: silence read as "not checked"
                            (tester report, 3 Dec 2026: T7.1 step 5, the gaps written in an evidence pack). */}
                        {!!rule?.kept && !opts && !dated && !!v.trim() && !off && <span data-written-ok className="block max-w-[260px] px-3 pb-1.5 text-[11.5px] leading-snug text-[#5B6474]"><span className="font-semibold text-[#166534]">Saved.</span> Checked for format only. It gets no mark and is kept with your hand-in.</span>}
                      </td>
                    );
                  }
                  // A line the platform writes, not written yet: what writes it (T6.1 UAR-MEMO's second system), never an empty to fill.
                  const waits = mine && !v.trim() && derivedAt(reg, progress, task.id, ri, ci) !== null ? reg.derived?.[ci]?.waits?.((x) => cellValue(reg, progress, task.id, ri, x)) : undefined;
                  if (waits)
                    return (
                      <td key={ci} data-waits className={`${td} px-3.5 py-3 text-[12.5px] italic text-[#5B6474]`}>
                        {waits}
                      </td>
                    );
                  return (
                    <td key={ci} className={`${td} px-3.5 py-3 ${mine && out(ci) && !empty.has(cell) ? "bg-[#FBFBFF]" : ""} ${(working || checking) && ci === stick ? "sticky left-0 z-[1] bg-white shadow-[1px_0_0_#DDE1E8] max-[600px]:max-w-[132px] max-[600px]:text-[12px]" : ""} ${mine && v.length <= 24 && !c.wrap ? "whitespace-nowrap" : ""} ${empty.has(cell) ? "bg-[#FEF3C7] shadow-[inset_0_0_0_2px_#F59E0B]" : ""} ${c.auto ? "sticky left-0 z-[1] whitespace-nowrap bg-white text-[12.5px] font-semibold tabular-nums text-[#6B7280] shadow-[1px_0_0_#E3E5EA]" : ci === 1 && mine ? "text-[14px] font-semibold leading-[1.4] text-[#111827]" : ci === 0 && mine && /^[A-Z][A-Z0-9]*-[A-Z0-9.-]+$/.test(v) ? "whitespace-nowrap text-[12.5px] font-semibold tabular-nums text-[#6B7280]" : ""}`}>
                      {tracker && ci === stick && readRow(ri)}
                      {ci === firstShown && live === ri && <LiveDot />}
                      {v.trim() && theirs(ri, ci) ? <span data-mine>{c.named ? <Named v={v} desk={desk} /> : v}</span> : c.named && v ? <Named v={v} desk={desk} /> : c.list && v ? listed(v) : v ? <Toned v={v} h={c.h} /> : mine ? <span className="text-[#C4C8D0]">—</span> : ""}
                      {ci === firstShown && !tried && rowFilled(ri) && <span role="img" aria-label="Row filled" title="Every cell of this row is filled" className="ml-1.5 inline-block align-middle text-[#9CA3AF]"><Icon name="check" size={12} /></span>}
                      {c.auto && by > 0 && <span className="block text-[10.5px] font-normal text-[#6B7280]">step {by}</span>}
                      {mine && (() => {
                        const answer = checkedAnswer(reg, progress, task.id, ri, ci);
                        return answer ? <span data-checked-answer className="mt-0.5 block whitespace-normal text-[12px] font-normal text-[#78350F]">{frozen ? <><span className="font-semibold text-[#B91C1C]">Wrong.</span> Answer: </> : "Checked · answer: "}<strong className="font-semibold">{answer}</strong></span> : null;
                      })()}

                    </td>
                  );
                })}
                {cuts && (
                  <td className={`${td} p-0`}>
                    {(trimming ? canCut : by === s!.n) && <button type="button" onClick={() => { if (trimming) setUndo((u) => [...u, progress.grids?.[gk] ?? {}]); edit((cells) => removeRow(cells, ri)); }} aria-label={`Remove row ${ri + 1}`} className="grid h-[38px] w-10 place-items-center text-[#6B7280] hover:bg-[#FEF2F2] hover:text-[#B91C1C] focus-ring">
                      <Icon name="x" size={14} />
                    </button>}
                  </td>
                )}
              </tr>
              {reg.cols.map((c, ci) => (under(ci) && shownAll(ci) ? (
                <tr key={`u${ci}`} data-under-row={ri}>
                  <td colSpan={reg.cols.filter((_, cj) => shown(cj)).length + (cuts ? 1 : 0)} className="border-b border-[#E9ECF1] bg-white p-0">
                    <p className={`sticky left-0 ${phone ? "w-[calc(100vw-26px)]" : "max-w-[760px]"} px-3 py-1.5 text-[12.5px] leading-snug text-[#3F4757]`}>
                      <span className="font-semibold text-[#5B6474]">{c.h}:</span> {c.named && cellValue(reg, progress, task.id, ri, ci) ? <Named v={cellValue(reg, progress, task.id, ri, ci)} desk={desk} /> : (c.prose ? cellValue(reg, progress, task.id, ri, ci) : listed(cellValue(reg, progress, task.id, ri, ci))) || "—"}
                    </p>
                  </td>
                </tr>
              ) : null))}
              {phone && rowFb?.why && (
                <tr data-why-row={ri}>
                  <td colSpan={reg.cols.filter((_, ci) => shown(ci)).length + (cuts ? 1 : 0)} className="border-b border-[#E9ECF1] bg-[#FAFAFB] p-0">
                    <p className="sticky left-0 w-[calc(100vw-26px)] px-3 py-1.5 text-[12px] leading-snug text-[#5B6474]">
                      {/* The verdict too: on a phone the verdict cell can sit off screen beside the row's name. */}
                      <span className={`font-semibold ${rowFb.correct === true ? "text-[#15803D]" : rowFb.correct === false ? "text-[#B45309]" : "text-[#3F4757]"}`}>
                        {cellValue(reg, progress, task.id, ri, rcRow!.label)} · {rowFb.correct === true ? "right" : rowFb.correct === false ? `answer: ${rowFb.best}` : "not scored"}.{" "}
                      </span>
                      {keepIds(rowFb.why)}
                    </p>
                  </td>
                </tr>
              )}
              </Fragment>
            );
          })}
        </tbody>
      </table>
      {[...open].map((ci) => <span key={ci} id={`ex-${gk}-${ci}`} hidden>{exampleFor(desk, reg, ci, s?.n)}</span>)}
      {cons && !flagged.length && (
        <p className="sticky left-0 px-3 py-4 text-center text-[13px] text-[#5B6474]">
          {progress.answers[`${stepKey(task.id, s!.n)}#checked`] ? "The last check flagged no row: nothing to fix." : "Click Check consistency, beside the table: the rows it flags are listed here, to fix."}
        </p>
      )}
      {downCol !== undefined && downLeft.length > 0 && (
        <div data-guide="fill-down" className="sticky left-0 flex flex-wrap items-center gap-x-3 gap-y-1 border-t border-[#E9ECF1] bg-[#F7F8FF] px-3 py-2 text-[12.5px] text-[#3F4757]">
          <button
            type="button"
            disabled={!downOk}
            onClick={() => edit((c) => ({ ...c, ...Object.fromEntries(downLeft.map((ri) => [`${ri},${downCol}`, downFrom])) }))}
            className="inline-flex h-8 items-center gap-1.5 rounded border border-[#C7CBF5] bg-white px-3 text-[13px] font-semibold text-[#3730A3] hover:bg-[#EEF0FF] focus-ring disabled:cursor-not-allowed disabled:border-[#E3E6EC] disabled:text-[#6B7280]"
          >
            <Icon name="arrowDown" size={13} /> Copy to every row
          </button>
          <span>{downOk ? `Copies “${downFrom}” into the ${downLeft.length} row${downLeft.length > 1 ? "s" : ""} not yet filled.` : "Fill the first row; then copy it down."}</span>
        </div>
      )}
      {(working || checking) && foldCount > 0 && (
        <button type="button" onClick={() => setShowWorked(!showWorked)} className="sticky left-0 flex w-full flex-wrap items-center gap-2 bg-white px-4 py-3.5 text-left text-[13.5px] font-medium text-[#4B5563] hover:bg-[#F8F9FB] focus-ring sm:px-5">
          <Icon name={showWorked ? "chevronDown" : "chevronRight"} size={14} className="text-[#9CA3AF]" />
          {showWorked ? "Hide" : "Show"} the {pinWorked ? (tracker ? `${foldCount} rows of earlier sprints` : `${foldCount} other worked row${foldCount > 1 ? "s" : ""}`) : `${workedCount} worked row${workedCount > 1 ? "s" : ""}`}
          {!pinWorked && (sameFirst ? [rows[worked[0]]?.[0]] : worked.length > 4 ? [`${rows[worked[0]][0]} to ${rows[worked[worked.length - 1]][0]}`] : worked.map((ri) => rows[ri][0])).map((x) => (
            <span key={String(x)} className="whitespace-nowrap rounded-[5px] border border-[#E0E3EA] bg-white px-[7px] py-px text-[12.5px] font-semibold text-[#4B5563]">{x}</span>
          ))}
        </button>
      )}
      {adding && rows.some((_, ri) => addedBy(reg, progress, task.id, ri) !== s!.n) && (
        <button type="button" data-guide="earlier-rows" onClick={() => setShowEarlier(!showEarlier)} className="sticky left-0 flex w-full items-center gap-1.5 border-t border-[#E9ECF1] bg-[#F7F8FA] px-3 py-2 text-left text-[12.5px] text-[#3F4757] hover:bg-[#F3F4F7] focus-ring">
          <Icon name={showEarlier ? "chevronDown" : "chevronRight"} size={13} />
          {showEarlier ? "Hide" : "Show"} the {rows.filter((_, ri) => addedBy(reg, progress, task.id, ri) !== s!.n).length} rows from earlier steps
        </button>
      )}
      {trimming && undo.length > 0 && (
        <button
          type="button"
          data-guide="undo-remove"
          onClick={() => { const last = undo[undo.length - 1]; edit(() => last); setUndo(undo.slice(0, -1)); }}
          className="sticky left-0 flex w-full items-center justify-center gap-1.5 border-t border-dashed border-[#C7CBF5] bg-[#F7F8FF] px-3 py-2.5 text-[13px] font-semibold text-[#3730A3] hover:bg-[#EEF0FF] focus-ring"
        >
          <Icon name="history" size={14} /> Undo: put back the row you just removed
        </button>
      )}
      {missing > 0 && (
        <button
          type="button"
          data-guide="put-back"
          onClick={() => edit((cells) => addRow(cells, s!.n))}
          className="sticky left-0 flex w-full items-center justify-center gap-1.5 border-t border-dashed border-[#C7CBF5] bg-[#F7F8FF] px-3 py-2.5 text-[13px] font-semibold text-[#3730A3] hover:bg-[#EEF0FF] focus-ring"
        >
          <Icon name="plus" size={14} /> Put back a row you removed ({missing} of this step&apos;s {need})
        </button>
      )}
      {/* An empty or short table names the steps that build it (tester, 18 Nov 2026: later tables were empty and nothing
          said whether the work was lost, unsaved or not loaded). */}
      {reg.grow && !adding && short.length > 0 && (
        <p data-guide="rows-missing" className={`sticky left-0 px-3 text-center text-[13px] ${rows.length ? "border-t border-[#E9ECF1] py-2.5 text-[#92400E]" : "py-6 text-[#5B6474]"}`}>
          {rows.length ? "Some rows are missing." : "No rows here yet."} This table is built in earlier steps:{" "}
          {short.map(([n, have, want], i) => <span key={n}>{i ? ", " : ""}<strong className="font-semibold">step {n}</strong> has {have} of its {want} rows</span>)}.
          {" "}Open {short.length > 1 ? "those steps" : "that step"}: each puts its rows in place, and a row that was removed can be put back there.
        </p>
      )}
    </div>
  );
}

/**
 * A consistency check (T3.2 step 12, "Click Check consistency. Fix any row the platform highlights by
 * re-applying L06"): the button lists the rows that break the rule, which are then fixed in the table and
 * checked again. The step is done once a check has run and no row breaks the rule.
 */
export function ConsistencyWork({ task, s }: { task: Task; s: Step }) {
  const { desk, progress, update } = useDesk();
  const reg = regOf(task.id, s.n)!;
  const c = reg.consistency!;
  const key = `${stepKey(task.id, s.n)}#checked`;
  const ran = progress.answers[key];
  const rows = regRows(reg, progress, task.id);
  const bad = rows.map((_, ri) => ri).filter((ri) => c.bad(liveRow(reg, progress, task.id, ri), desk));
  const run = () => update((p) => ({ ...p, answers: { ...p.answers, [key]: bad.length ? bad.join(",") : "none" } }));
  const listed = (ran ?? "").split(",").filter((x) => x && x !== "none").map(Number);
  return (
    <div data-guide="consistency" className="mt-3 grid gap-2">
      <button type="button" onClick={run} className="inline-flex h-9 w-fit items-center gap-1.5 rounded bg-[#111827] px-4 text-[13px] font-semibold text-white hover:brightness-110 focus-ring">
        <Icon name="checkCircle" size={14} /> {ran ? "Check consistency again" : "Check consistency"}
      </button>
      {ran && (
        <div data-guide="consistency-result" className={`rounded border px-3 py-2 text-[13px] leading-snug ${listed.length ? "border-[#FDE68A] bg-[#FFFBEB] text-[#78350F]" : "border-[#BBF7D0] bg-[#F0FDF4] text-[#14532D]"}`}>
          {listed.length ? (
            <>
              <p className="font-semibold">{listed.length} row{listed.length > 1 ? "s break" : " breaks"} rule L06:</p>
              <ul className="mt-1 grid gap-0.5">
                {listed.map((ri) => <li key={ri}><span className="font-mono font-semibold">{rows[ri][0]}</span> · {c.why(liveRow(reg, progress, task.id, ri), desk)}</li>)}
              </ul>
              <p className="mt-1">Fix each in the table, then check again.</p>
            </>
          ) : (
            <p>No row breaks rule L06: every control marked Not applicable is one Ref-SoA exclusions lists.</p>
          )}
        </div>
      )}
      {c.also && <p className="flex items-start gap-2 text-[12.5px] leading-snug text-[#3F4757]"><Icon name="info" size={14} className="mt-px shrink-0 text-[#5B6474]" />{c.also}</p>}
    </div>
  );
}

/** Beside the register: what this step does to it, and how far. */
export function RegisterProgress({ task, s }: { task: Task; s: Step }) {
  const { desk, progress, frozen } = useDesk();
  const reg = regOf(task.id, s.n)!;
  const g = regStatus(desk, progress, task, s.n);
  const cols = reg.steps[s.n] ?? [];
  const adds = reg.grow?.adds[s.n];
  // Columns the pack gives nothing for on any row (awaiting) are not named as work.
  const rows0 = regRows(reg, progress, task.id);
  const typed = (ci: number) => rows0.some((r, ri) => reg.mine(r, desk) && !reg.awaiting?.[ci]?.(liveRow(reg, progress, task.id, ri), ri, addedBy(reg, progress, task.id, ri)) && derivedAt(reg, progress, task.id, ri, ci) === null);
  const names = <strong>{cols.filter(typed).map((ci) => reg.cols[ci].h).join(", ")}</strong>;
  // Columns the platform writes from these (F1.2 F: the rules used), said so they are not typed.
  const autoCols = Object.entries(reg.derived ?? {}).filter(([ci, d]) => !d.quiet && !Object.values(reg.steps).flat().includes(+ci) && d.from.some((c) => cols.includes(c))).map(([ci]) => reg.cols[+ci].h);
  const auto = autoCols.map((h) => h.split(" ")[0]);
  const note = reg.note?.[s.n]?.(desk, progress);
  const keep = reg.grow?.keep;
  const kept = keep ? rows0.filter((_, ri) => cellValue(reg, progress, task.id, ri, keep.col) === keep.value).length : 0;
  const chk = reg.checkRows?.[s.n];
  return (
    <div className="mt-3 grid gap-2">
      {chk && <RowCheck task={task} s={s} chk={chk} />}
      {!frozen && cols.length > 0 && g.cells > 0 && !progress.rowChecks?.[`${task.id}-${s.n}`] && !triesAt(progress, `${task.id}-${s.n}`) && (
        // Testing team, 23 Nov 2026 (week 12): no table said what it is, how many answers it takes, or what a wrong one does.
        <ul data-guide="table-rules" className="grid gap-1 rounded border border-[#E3E5EA] bg-[#F7F8FA] px-3 py-2.5 text-[12.5px] leading-snug text-[#3F4757]">
          <li><strong className="font-semibold text-[#111827]">This table:</strong> {reg.title.split(" · ").slice(1).join(" · ") || reg.title}.</li>
          <li><strong className="font-semibold text-[#111827]">Answers needed:</strong> {g.cells}: every cell of {names} on your rows. {g.filled} filled so far.</li>
          <li>
            <strong className="font-semibold text-[#111827]">If an answer is wrong:</strong>{" "}
            {chk
              ? <>you get <strong data-guide="three-tries" className="font-semibold text-[#111827]">{ROW_TRIES} tries</strong>. Check my answers marks the wrong rows, and you change them and check again. The answers and the reasons show once every row is right, or after the third try. Your score counts the first try only.</>
              : "you can change any cell until the step is marked complete. A value the cell cannot take is flagged when you leave the cell, with a hint."}
          </li>
        </ul>
      )}
      {note && (
        // Where this step's rows come from, and how many: said once, before the work.
        <NoteList text={note} guide="step-note" className="rounded border-l-[3px] border-[#4338CA] bg-[#F7F8FF] px-3 py-2.5" />
      )}
      {(!frozen || (reg.grow && !cols.length)) && <p className="flex items-start gap-2 text-[13.5px] leading-relaxed text-[#111827]">
        <Icon name="edit" size={15} className="mt-0.5 shrink-0 text-[#4338CA]" />
        <span>
          {!reg.grow && cols.length > 0 && !cols.some(typed) ? (
            <>Nothing to fill in this step yet: the note above the table says why. Mark the step complete to go on.</>
          ) : reg.grow && !cols.length ? (
            <>
              The register must hold exactly <strong>{reg.grow.target} rows</strong>
              {keep ? <>, at least {keep.min} of them of Type “{keep.value}”</> : null}. Remove a row with the × at its end. The × goes once the register is at {reg.grow.target} rows, and Undo, under the table, puts back the last row you removed.
              {keep && <span className={`block text-[12.5px] ${kept >= keep.min ? "text-[#15803D]" : "text-[#92400E]"}`}>{kept} of your rows are of Type “{keep.value}”.</span>}
              {/* Which rows had to go is checked once the register is down to size: right or not, and why. */}
              {reg.grow.drop && rows0.length === reg.grow.target && (
                <span data-guide="trim-verdict" className={`block text-[12.5px] ${rows0.some((_, ri) => reg.grow!.drop!.bad(liveRow(reg, progress, task.id, ri), desk)) ? "text-[#92400E]" : "text-[#15803D]"}`}>
                  {rows0.some((_, ri) => reg.grow!.drop!.bad(liveRow(reg, progress, task.id, ri), desk))
                    ? "Not yet: a row you kept binds neither of your two offices. Read Section 2 again for the laws each office names. To bring back a row you removed, open the step that holds it and click Put back a row, then remove this one here."
                    : `Right. ${reg.grow.drop.why(desk)}`}
                </span>
              )}
            </>
          ) : adds !== undefined ? (
            <>
              {g.rows < adds && isSeeded(progress.grids?.[regKey(task.id, reg.code)] ?? {}, s.n)
                ? <>This step holds <strong>{g.rows} of its {adds} rows</strong>: you removed the rest when you brought the register to size. Fill {names} on each.</>
                : <>This step&apos;s <strong>{adds} row{adds === 1 ? " is" : "s are"} in place</strong>, one for each source line. Fill {names} on each.</>}
              {g.rows > adds && <span className="block text-[12.5px] text-[#92400E]">This step takes {adds} rows and holds {g.rows}: remove {g.rows - adds} with the × at the end of a row.</span>}
            </>
          ) : cols.length === reg.cols.length ? (
            <>Fill <strong>every column</strong> of each row in {reg.code}.</>
          ) : (
            <>{reg.draft?.[s.n] ? "Check" : "Fill"} {names} on every row of the register.</>
          )}
          {auto.length > 0 && (auto.every((x) => /^[A-Z]$/.test(x)) ? ` Column ${auto.join(", ")} records the rule by itself as you fill it.` : ` ${autoCols.join(", ")} fills itself from your choice.`)}
          {(reg.code.startsWith("CIT-S") ? reg.rows.some((r) => !reg.mine(r, desk) && cols.some((ci) => r[ci])) : pinsWorked(reg, desk, s.n)) && ` ${reg.worked ?? "The grey row above yours is a worked example to copy the pattern from."}`}
          {/* UX101 W4 (C-08): the worked rows are the other organisation's and cite its addendum; a copied pattern must not copy the source. */}
          {(() => {
            const theirs = (desk.orgs.B as { addendum?: string }).addendum, ours = (desk.orgs.A as { addendum?: string }).addendum;
            if (!theirs || !ours || !reg.rows.some((r) => !reg.mine(r, desk) && r.some((c) => c.includes(theirs)))) return null;
            return <span data-guide="source-differs" className="mt-1 block font-medium text-[#92400E]">The worked rows are {desk.orgs.B.name}&apos;s, so they cite {theirs}. Your rows are {desk.orgs.A.name}&apos;s: your source is {ours}, never {theirs}.</span>;
          })()}
        </span>
      </p>}
      {!frozen && (reg.grow || g.cells > 0) && <dl className="grid grid-cols-2 border border-[#DDE1E8]">
        {reg.grow && (
          <div className="border-r border-[#DDE1E8] px-3 py-2">
            <dt className="text-[11px] font-semibold uppercase tracking-[0.06em] text-[#5B6474]">{adds !== undefined ? "Rows this step" : "Rows"}</dt>
            <dd className="font-mono text-[15px] font-semibold tabular-nums text-[#111827]">
              {adds !== undefined ? g.rows : regRows(reg, progress, task.id).length}
              {!cols.length ? ` / ${reg.grow.target}` : ""}
            </dd>
          </div>
        )}
        {cols.length > 0 && (
          <div className="px-3 py-2">
            <dt className="text-[11px] font-semibold uppercase tracking-[0.06em] text-[#5B6474]">Cells filled</dt>
            <dd className="font-mono text-[15px] font-semibold tabular-nums text-[#111827]">{g.filled} / {g.cells}</dd>
          </div>
        )}
      </dl>}
    </div>
  );
}

/**
 * A fixed-section document template (lib/desk/registers BRIEFS) drawn as a page: the worked section
 * as given, the others as the mentee fills them, with the step's own section open and each section's
 * "Source:" line. The label sits in the footer, where the pack says it is printed. A copied value
 * that differs from its source (open beside it) is flagged under it, as Onboarding record flags a value
 * that differs from its screen. On a finding step (STUDY) the worked section's lines are the answers.
 * On the hand-in step the page is drawn at A4 and says whether it fits on one.
 */
export function BriefWork({ task, s, readOnly, handIn }: { task: Task; s?: Step; readOnly: boolean; handIn?: boolean }) {
  const { desk, progress, update, here, frozen } = useDesk();
  const b = (briefOf(task.id, s?.n ?? (here?.task === task.id ? here.n : undefined)) ?? BRIEFS[task.id])!;
  const gk = briefKey(task.id, b.code);
  const v = progress.grids?.[gk] ?? {};
  const cur = readOnly || !s || handIn ? -1 : (b.steps[s.n] ?? -1);
  const set = (k: string, x: string) => update((p) => ({ ...p, grids: { ...p.grids, [gk]: { ...(p.grids?.[gk] ?? {}), [k]: x } } }));
  useDoc(addendumOf(desk)); // the copies are compared with it
  // A section that arrives as a first draft: on the page once its source is loaded, once.
  const curSec = cur >= 0 ? b.sections[cur] : undefined;
  const draft = curSec?.draft?.(desk);
  useEffect(() => {
    if (!draft || !curSec) return;
    const cells: [string, string][] = curSec.lines ? draft.v.map((x, li) => [`${cur},${li}`, x]) : [[`${cur},0`, draft.v.join("\n")]];
    if (cells.some(([k]) => v[k] !== undefined)) return;
    update((p) => ({ ...p, grids: { ...p.grids, [gk]: { ...(p.grids?.[gk] ?? {}), ...Object.fromEntries(cells) } } }));
    // Once, when the draft is first available.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [!!draft, cur]);
  const given = b.sections.find((x) => x.given);
  useDoc(given?.given?.[0] ?? addendumOf(desk));
  // A section copied from a Group document (F2.1: SITL-STD-001 Section 6) is compared with it too.
  useDoc(b.sections.map((x) => x.src?.(desk).split(" ")[0]).find((d) => d && d !== addendumOf(desk)) ?? addendumOf(desk));
  // A finding step: the prompts' answers are lines of the worked section.
  const sk = s ? stepKey(task.id, s.n) : "";
  const study = s && !readOnly ? STUDY[task.id]?.[s.n] : undefined;
  const found = study ? (progress.acks[sk] ?? []) : [];
  const active = study?.find((q) => !found.includes(q.id));
  const foundAt = new Set(study ? study.map((q) => progress.answers[`${sk}#${q.id}`]).filter(Boolean) : []);
  const missAt = study ? progress.answers[`${sk}#miss`] : undefined;
  const pick = (li: number, lines: string[]) => {
    if (!active?.line) return;
    const hit = active.line(lines) === li;
    update((p) => hit
      ? { ...p, acks: { ...p.acks, [sk]: [...(p.acks[sk] ?? []), active.id] }, answers: { ...p.answers, [`${sk}#${active.id}`]: String(li), [`${sk}#miss`]: "" } }
      : withMiss(p, sk, active.id, String(li)));
  };
  // Hand-in: the page at A4 (794 × 1123 px at 96 dpi), scaled to the room there is; does it fit?
  const [fit, setFit] = useState<{ scale: number; over: boolean } | null>(null);
  const [box, setBox] = useState<HTMLDivElement | null>(null);
  useEffect(() => {
    if (!handIn || !box) return;
    const measure = () => {
      const page = box.querySelector<HTMLElement>("[data-page-body]");
      if (!page) return;
      const scale = Math.min(1, (box.clientWidth - 32) / 794);
      const over = page.offsetHeight > 1123 - 96; // the page's top and bottom margins (56 + 40)
      setFit((f) => (f && Math.abs(f.scale - scale) < 0.01 && f.over === over ? f : { scale, over }));
    };
    measure();
    const ro = new ResizeObserver(measure);
    ro.observe(box);
    return () => ro.disconnect();
  }, [handIn, box, progress.grids]);
  const input = "w-full rounded border border-[#C9CED8] bg-white px-2.5 py-1.5 text-[13.5px] text-[#111827] placeholder:italic placeholder:text-[#6B7280] focus:border-[#4338CA] focus:outline-none focus:ring-2 focus:ring-[#4338CA]/15 aria-[invalid=true]:border-[#F59E0B]";
  const flag = (t: string) => <span className="block text-[12px] leading-snug text-[#92400E]">{t}</span>;
  // The A4 page is laid out at A4 width and scaled down; the phone's narrow-screen layout must not reflow it,
  // or a page that fits measures as two (T3.1 step 19 at 390 px). Narrow-screen classes apply off the page only.
  const m = (c: string) => (handIn ? "" : c);
  return (
    <div ref={setBox} className="flex-1 bg-[#E9ECF1] p-4">
      {handIn && fit && (
        <p data-guide="page-fit" className={`mx-auto mb-3 flex max-w-[794px] items-center gap-2 rounded border px-3 py-2 text-[12.5px] ${fit.over ? "border-[#FDE68A] bg-[#FFFBEB] text-[#78350F]" : "border-[#BBF7D0] bg-[#F0FDF4] text-[#14532D]"}`}>
          <Icon name={fit.over ? "info" : "checkCircle"} size={14} className="shrink-0" />
          {fit.over ? "Printed on A4, the brief runs onto a second page (the dashed line is where page 1 ends)." : `Printed on A4, it fits on one page${b.label ? `, with the label “${b.label}” in its footer` : ""}.`}
        </p>
      )}
      <div style={handIn && fit ? { zoom: fit.scale } : undefined} className={handIn ? "mx-auto w-[794px]" : ""}>
        <article
          aria-label={b.title}
          data-guide={handIn ? "brief-page" : undefined}
          className={`relative mx-auto bg-white shadow-[0_1px_3px_rgba(17,24,39,0.12)] ${handIn ? "min-h-[1123px] w-[794px] px-[60px] pb-[40px] pt-[56px]" : "max-w-[720px] px-7 py-6"}`}
        >
          {handIn && fit?.over && <span aria-hidden className="pointer-events-none absolute inset-x-0 top-[1123px] border-t-2 border-dashed border-[#F59E0B]" />}
          <div data-page-body className="grid gap-4">
            <p className="text-[11px] font-semibold uppercase tracking-[0.08em] text-[#5B6474]">{b.title}</p>
            {b.sections.map((sec, i) => {
              const editing = i === cur;
              const src = (v[`${i},src`] ?? "").trim();
              const srcOff = !!src && !briefSrcOk(desk, sec, src);
              const list = (v[`${i},0`] ?? "").split("\n");
              // A draft shows no flag before its check: the flag would point at the slips.
              const flags = sec.draft && !v[`${i},at`] ? null : sec.lines ? briefFlags(desk, sec, sec.lines.map((_, li) => v[`${i},${li}`] ?? "")) : briefFlags(desk, sec, list);
              const lines = sec.given ? givenLines(sec) : null;
              return (
                <section key={sec.h} data-guide={editing ? "brief-section" : sec.given && study ? "brief-worked" : undefined} className={`grid gap-1.5 ${editing ? "-mx-3 rounded border border-[#C7CBF5] bg-[#F7F8FF] px-3 py-2.5" : ""}`}>
                  <h3 className="text-[14px] font-bold text-[#111827]">
                    {sec.h}
                    {sec.given && <span className="ml-2 text-[11px] font-semibold uppercase tracking-[0.06em] text-[#6B7280]">worked example</span>}
                    {editing && <span className="ml-2 text-[11px] font-semibold uppercase tracking-[0.06em] text-[#4338CA]">this step</span>}
                  </h3>
                  {sec.given ? (
                    !lines ? (
                      <div className="h-24 animate-pulse rounded bg-[#F3F4F7]" aria-busy="true" />
                    ) : (
                      <ul className="grid gap-0.5 text-[13.5px] text-[#111827]">
                        {[...lines, `Source: ${sec.given[0]} Section ${sec.given[1]}`].map((t, li) => {
                          const last = li === lines.length;
                          const tone = foundAt.has(String(li)) ? "bg-[#DCFCE7] font-semibold text-[#14532D] shadow-[inset_0_0_0_2px_#16A34A]" : missAt === String(li) ? "bg-[#FEF3C7] shadow-[inset_0_0_0_2px_#F59E0B]" : study ? "hover:bg-[#EEF0FF]" : "";
                          const cls = last ? "mt-1 text-[12.5px] text-[#5B6474]" : "";
                          return (
                            <li key={li}>
                              {study ? (
                                <button type="button" data-line={li} onClick={() => pick(li, lines)} disabled={!active || frozen} className={`-mx-1.5 block w-[calc(100%+12px)] rounded px-1.5 py-0.5 text-left focus-ring disabled:cursor-default ${cls} ${tone}`}>
                                  {t}
                                </button>
                              ) : (
                                <span className={`block ${cls}`}>{t}</span>
                              )}
                            </li>
                          );
                        })}
                      </ul>
                    )
                  ) : sec.lines ? (
                    <dl className="grid gap-1.5 text-[13.5px]">
                      {sec.lines.map((l, li) => (
                        <div key={l.l} className={`grid grid-cols-[120px_minmax(0,1fr)] items-start gap-2 ${m("max-[480px]:grid-cols-1 max-[480px]:gap-0.5")}`}>
                          <dt className={`pt-1.5 text-[#5B6474] ${m("max-[480px]:pt-0")}`}>
                            {l.l}
                            {editing && l.at && <span className="block text-[11px] leading-tight text-[#6B7280]">{l.at}</span>}
                          </dt>
                          <dd>
                            {l.awaiting ? (
                              <span className={`block pt-1.5 text-[12.5px] italic text-[#6B7280] ${m("max-[480px]:pt-0")}`} title="Not in the pack yet">Awaiting content: the platform does not have {l.col}.</span>
                            ) : editing ? (
                              <>
                                <ExInput value={v[`${i},${li}`] ?? ""} onChange={(e) => set(`${i},${li}`, e.target.value)} aria-label={`${l.l}`} aria-invalid={!!flags?.[li]} placeholder="e.g. one value, word for word" className={input} />
                                {flags?.[li] && flag(flags[li]!)}
                              </>
                            ) : (
                              <span className={`block pt-1.5 text-[#111827] ${m("max-[480px]:pt-0")}`}>{v[`${i},${li}`] ? <Toned v={v[`${i},${li}`]} h={l.l} /> : <span className="text-[#C4C8D0]">—</span>}</span>
                            )}
                          </dd>
                        </div>
                      ))}
                    </dl>
                  ) : editing ? (
                    <>
                      <ExTextarea
                        rows={Math.max(5, list.length + 1)}
                        value={v[`${i},0`] ?? ""}
                        onChange={(e) => set(`${i},0`, e.target.value)}
                        aria-label={`Section ${sec.h}`}
                        aria-invalid={!!flags?.some(Boolean)}
                        data-first-ok={!!list[0]?.trim() && !!flags && !flags[0] ? "true" : undefined}
                        placeholder={"e.g. First item, word for word\nSecond item on its own line"}
                        className={`${input} resize-y leading-[1.5]`}
                      />
                      {flags?.map((f, li) => f && <span key={li} className="block text-[12px] leading-snug text-[#92400E]">Line {li + 1}, “{list[li].trim()}”: {f}</span>)}
                    </>
                  ) : (
                    <p className="whitespace-pre-line text-[13.5px] text-[#111827]">{v[`${i},0`] || <span className="text-[#C9CED8]">—</span>}</p>
                  )}
                  {!sec.given &&
                    (editing ? (
                      <label className="grid grid-cols-[120px_minmax(0,1fr)] items-start gap-2 text-[13px] max-[480px]:grid-cols-1 max-[480px]:gap-0.5">
                        <span className="pt-1.5 font-semibold text-[#3F4757] max-[480px]:pt-0">Source:</span>
                        <span>
                          <ExInput data-guide="brief-source" value={v[`${i},src`] ?? ""} onChange={(e) => set(`${i},src`, e.target.value)} aria-label={`Source of section ${sec.h}`} aria-invalid={srcOff} placeholder={{ section: "e.g. ABC-DOC-000 Section 0", document: "e.g. ABC-DOC-000", rule: "e.g. Rule R00", page: "e.g. Ref-Page name" }[srcKind(sec.src!(desk))]} className={input} />
                          {/* The format, never the line itself (owner, 24 Nov 2026): "Rule + rule number", with an example from another rule. */}
                          {srcOff && flag({
                            section: "Not quite. The format is: document code + the word Section + section number, and nothing else. For example: " + (/SITL-POL-006 Section 4/.test(sec.src!(desk)) ? "SITL-STD-001 Section 3." : "SITL-POL-006 Section 4."),
                            document: "Not quite. The format is: document code. For example: " + (/SITL-POL-006/.test(sec.src!(desk)) ? "SITL-STD-001." : "SITL-POL-006."),
                            rule: "Not quite. The format is: Rule + rule number. For example: " + (/R07/.test(sec.src!(desk)) ? "Rule R12." : "Rule R07."),
                            page: "Not quite. The format is: the reference page's name, as Learn › Reference pages lists it. For example: " + (/Ref-Maturity Model/.test(sec.src!(desk)) ? "Ref-ISMS processes." : "Ref-Maturity Model."),
                          }[srcKind(sec.src!(desk))])}
                        </span>
                      </label>
                    ) : (
                      src && <p className="text-[12.5px] text-[#5B6474]">Source: {src.replace(/^source:\s*/i, "")}</p>
                    ))}
                  {editing && sec.draft && <BriefCheck task={task} b={b} i={i} />}
                </section>
              );
            })}
          </div>
          {b.label && <footer data-guide="brief-label" className={`border-t border-[#DDE1E8] pt-2 text-center text-[11px] font-semibold uppercase tracking-[0.1em] text-[#5B6474] ${handIn ? "absolute inset-x-[60px] bottom-[14px]" : "mt-6"}`}>{b.label}</footer>}
        </article>
      </div>
    </div>
  );
}

/**
 * Under a drafted section (F1.3 steps 2 and 3): Check my answers, then each slip's verdict. As RmfCheck: no count
 * before the check, and a slip still wrong says where to read, never its value.
 */
function BriefCheck({ task, b, i }: { task: Task; b: Brief; i: number }) {
  const { desk, progress, update, frozen } = useDesk();
  const sec = b.sections[i];
  const gk = briefKey(task.id, b.code);
  const v = progress.grids?.[gk] ?? {};
  const typed = sec.lines ? sec.lines.map((_, li) => v[`${i},${li}`] ?? "") : (v[`${i},0`] ?? "").split("\n").filter((x) => x.trim());
  const draft = sec.draft?.(desk);
  const want = sec.want?.(desk);
  const flags = briefFlags(desk, sec, typed);
  const [asked, setAsked] = useState(false);
  const [sure, setSure] = useState(false);
  const [justChecked, setJustChecked] = useState(false);
  useEffect(() => {
    if (justChecked) document.querySelector('[data-guide="brief-result"]')?.scrollIntoView({ block: "nearest" });
  }, [justChecked]);
  if (!draft || !want || !flags) return null;
  const wrong = (li: number) => !(typed[li] ?? "").trim() || !!flags[li];
  const bad = Array.from({ length: Math.max(want.length, typed.length) }, (_, li) => li).filter(wrong);
  const label = (li: number) => sec.lines?.[li].l ?? `Line ${li + 1}`;
  const where = sec.src!(desk);
  const at = v[`${i},at`];
  if (!at && frozen) return <NotChecked task={task} />;
  if (!at) {
    // As a drafted table column (RowCheck): the section says whose it is, and a draft nobody changed is asked about once.
    const untouched = draft.v.every((x, li) => (typed[li] ?? "").trim() === x.trim());
    const run = () => {
      update((p) => ({ ...p, grids: { ...p.grids, [gk]: { ...(p.grids?.[gk] ?? {}), [`${i},at`]: new Date().toISOString(), [`${i},miss`]: bad.join(",") } } }));
      setJustChecked(true);
    };
    return (
      <div className="mt-1 grid gap-2">
        <p data-guide="draft-banner" className="flex items-start gap-2 rounded border border-[#FDE68A] bg-[#FFFBEB] px-3 py-2 text-[12.5px] leading-snug text-[#78350F]">
          <Icon name="info" size={14} className="mt-px shrink-0" />
          <span><strong className="font-semibold">A colleague&rsquo;s draft, not your answers.</strong> A colleague wrote this section before you opened the step. It is not taken from your earlier tasks, and some lines may be wrong. Read each line against {where} and correct what differs. Check my answers can be used once.</span>
        </p>
        {asked && untouched ? (
          <div data-guide="check-unchanged" role="alert" className="rounded border border-[#FDE68A] bg-[#FFFBEB] px-3 py-2.5 text-[13px] text-[#78350F]">
            <p className="font-semibold">You have not changed anything in the colleague&rsquo;s draft.</p>
            <p className="mt-0.5 text-[12.5px]">Checking it as it stands cannot be undone. If you have read every line against {where} and none differs, check it. Otherwise go back and review.</p>
            <div className="mt-2 flex flex-wrap gap-2">
              <button type="button" onClick={() => setAsked(false)} className="h-9 rounded bg-[#111827] px-4 text-[13px] font-semibold text-white hover:brightness-110 focus-ring">Go back and review</button>
              <button type="button" onClick={run} className="h-9 rounded border border-[#D1D5DB] bg-white px-4 text-[13px] font-semibold text-[#111827] hover:bg-[#F7F8FA] focus-ring">Check as it stands</button>
            </div>
          </div>
        ) : sure ? (
          <ConfirmBar message="Check my answers locks this section, and each line then shows the answer and why. Continue?" yes="Yes, lock this section" onYes={() => (setSure(false), run())} onNo={() => setSure(false)} />
        ) : (
          <button
            type="button"
            data-guide="brief-check"
            onClick={untouched ? () => setAsked(true) : asksBeforeLock(task.week) ? () => setSure(true) : run}
            className="inline-flex h-9 w-fit items-center gap-1.5 rounded bg-[#4338CA] px-4 text-[13px] font-semibold text-white hover:brightness-90"
          >
            <Icon name="check" size={14} strokeWidth={2.5} /> Check my answers
          </button>
        )}
      </div>
    );
  }
  const slips = draft.why.flatMap((w, li) => (w ? [li] : []));
  const missed = (v[`${i},miss`] ?? "").split(",").filter(Boolean).map(Number);
  const found = slips.filter((li) => !missed.includes(li)).length;
  return (
    <div data-guide="brief-result" role="status" className="mt-1 grid gap-1 rounded border border-[#DDE1E8] bg-[#F7F8FA] px-3 py-2 text-[13px] leading-snug text-[#111827]">
      <p className="font-semibold">{found === slips.length ? `You found all ${slips.length} lines that were wrong.` : `You found ${found} of the ${slips.length} lines that were wrong.`}</p>
      {missed.some((li) => !slips.includes(li)) && <p>A line that was right was changed. It is flagged on the page.</p>}
      <ul className="grid gap-1">
        {slips.map((li) => (
          <li key={li} data-brief-verdict={wrong(li) ? "open" : "right"}>
            <strong className="font-semibold">{label(li)}:</strong>{" "}
            {wrong(li) ? `read it again in ${where}.` : <>{missed.includes(li) ? "corrected" : "you found this"}. The draft had “{draft.v[li]}”. {draft.why[li]}</>}
          </li>
        ))}
      </ul>
      <p className={bad.length ? "text-[#92400E]" : "text-[#14532D]"}>
        {bad.length ? `${bad.length} still ${bad.length === 1 ? "differs" : "differ"} from ${where}: correct the flagged ${bad.length === 1 ? "line" : "lines"}.` : `All ${want.length} lines now match ${where}; the other ${want.length - slips.length} were right as drafted.`}
      </p>
      {!(v[`${i},src`] ?? "").trim() && <p className="text-[#92400E]">The Source line is still empty.</p>}
    </div>
  );
}

/** Beside the brief: which section this step fills, and whether it is complete. */
export function BriefProgress({ task, s }: { task: Task; s: Step }) {
  const { desk, progress, frozen } = useDesk();
  const b = briefOf(task.id, s.n)!;
  const g = briefStatus(progress, task, s.n, desk);
  const sec = b.sections[b.steps[s.n]];
  // A draft is checked under the section (BriefCheck); no count or verdict here, either would say how many slips are left.
  if (sec.draft)
    return frozen ? null : (
      <p className="mt-3 flex items-start gap-2 text-[13.5px] leading-relaxed text-[#111827]">
        <Icon name="edit" size={15} className="mt-0.5 shrink-0 text-[#4338CA]" />
        <span>
          {/* The step's numbered instruction above says how; this only says where, against what. */}
          Work in section <strong>{sec.h}</strong> on the page, against <strong>{sec.src?.(desk)}</strong>.
        </span>
      </p>
    );
  return (
    <div className="mt-3 grid gap-2">
      <p className="flex items-start gap-2 text-[13.5px] leading-relaxed text-[#111827]">
        <Icon name="edit" size={15} className="mt-0.5 shrink-0 text-[#4338CA]" />
        <span>
          Fill section <strong>{sec.h}</strong> on the page, word for word from its source{sec.lines ? "" : ", one item per line"}, then its Source line. Anything that differs from the source is flagged under it.
        </span>
      </p>
      <dl className="border border-[#DDE1E8] px-3 py-2">
        <dt className="text-[11px] font-semibold uppercase tracking-[0.06em] text-[#5B6474]">{sec.lines ? "Lines filled" : "Parts filled (list, Source)"}</dt>
        <dd className="font-mono text-[15px] font-semibold tabular-nums text-[#111827]">{g.filled} / {g.cells}</dd>
      </dl>
      {/* A copy is done when it is the source's, not when it is typed: said once every part is in. */}
      {g.filled === g.cells && (
        <p data-guide="brief-verdict" className={`flex items-start gap-2 text-[12.5px] leading-snug ${g.right ? "text-[#15803D]" : "text-[#92400E]"}`}>
          <Icon name={g.right ? "checkCircle" : "info"} size={14} className="mt-px shrink-0" />
          {g.right
            ? "Every line matches its source."
            : !sec.lines && g.want && g.items < g.want
              ? `${g.items} of the ${g.want} items of the source are listed. Read the source again for the rest.`
              : "Something differs from the source: see the flag on the page."}
        </p>
      )}
    </div>
  );
}

/**
 * The Onboarding record file, opened at the table this step fills — each table is its own step (1, 4,
 * 5), so the others are not shown here. It is what the step's modal shows; the screen the values
 * come from opens in its own window beside it, from the toolbar.
 */
export function RmfFile({ task, t, readOnly, handIn }: {
  task: Task;
  t: number;
  readOnly: boolean;
  /** The step that hands the file in: all three tables, as filled, under the name it is saved as. */
  handIn?: { name: string };
}) {
  const { desk } = useDesk();
  return (
    <div className="flex-1 bg-[#E9ECF1] p-4">
      <article aria-label={RMF.file} data-guide={handIn ? "rmf-file" : undefined} className="mx-auto grid max-w-[760px] gap-5 bg-white px-6 py-5 shadow-[0_1px_3px_rgba(17,24,39,0.12)]">
        <header className="border-b border-[#DDE1E8] pb-3">
          <p className="font-mono text-[11px] font-semibold uppercase tracking-[0.08em] text-[#5B6474]">
            {task.id} · {handIn ? "02_Working" : "01_Inputs"} · {desk.mentee}
          </p>
          <h3 className="break-all text-[18px] font-bold text-[#111827]">{handIn?.name || RMF.file}</h3>
          <p className="text-[12.5px] text-[#5B6474]">
            {handIn
              ? "The file you hand in: all three tables, as you checked and filled them in steps 1, 4 and 5."
              : `The other tables, ${RMF.tables.filter((_, i) => i !== t).map((x) => x.title).join(" and ")}, are filled in their own steps.`}
          </p>
        </header>
        {handIn ? (
          RMF.tables.map((_, i) => <RmfForm key={i} task={task} t={i} readOnly />)
        ) : (
          <div data-guide="rmf-table">
            <RmfForm task={task} t={t} readOnly={readOnly} />
          </div>
        )}
      </article>
    </div>
  );
}

/** For a mentor: every row the mentee got wrong at first, what they chose and, once the table is settled, the answer and why. */
function FirstPicks({ rows, answers }: { rows: Record<string, { first: string; last: string; right: boolean }>; answers?: RowsFeedback["rows"] }) {
  const stop = (t: string) => `“${t || "nothing"}”`;
  return (
    <ul data-first-picks className="mt-1.5 grid gap-1 text-[12.5px] leading-relaxed text-[#3F4757]">
      {Object.entries(rows).filter(([, x]) => !x.right || x.first !== x.last).map(([l, x]) => (
        <li key={l}>
          <strong className="font-semibold text-[#111827]">{l}:</strong> first they chose {stop(x.first)}{x.last !== x.first ? `, then ${stop(x.last)}${x.right ? ", which is right" : ""}` : ""}.
          {answers?.[l] && <> {!x.right && answers[l].best && <>The answer is {stop(answers[l].best)}. </>}{answers[l].why}</>}
        </li>
      ))}
    </ul>
  );
}

/**
 * The check of one Onboarding record table: made once, when every row has a value. It records when, and which rows were
 * wrong then; after it the table flags its rows live, so a wrong row is corrected and its flag clears.
 */
function RmfCheck({ task, t }: { task: Task; t: number }) {
  const { desk, progress, start, update, frozen } = useDesk();
  const table = RMF.tables[t];
  const gk = rmfKey(task.id);
  const cells = progress.grids?.[gk] ?? {};
  const want = rmfExpected(desk, start, t);
  const right = (i: number) => !!(cells[`${t},${i}`] ?? "").trim() && same(cells[`${t},${i}`], want[i]);
  const empty = table.rows.filter((_, i) => !(cells[`${t},${i}`] ?? "").trim()).length;
  const left = table.rows.filter((_, i) => !right(i)).length;
  const at = cells[rmfAt(t)];
  const missed = (cells[rmfMiss(t)] ?? "").split(",").filter(Boolean).length;
  // The verdict comes into view when it appears (on a phone it lands below the fold), not on every visit.
  const [justChecked, setJustChecked] = useState(false);
  useEffect(() => {
    if (justChecked) document.querySelector('[data-guide="rmf-result"]')?.scrollIntoView({ block: "nearest" });
  }, [justChecked]);
  const check = () => {
    update((p) => ({ ...p, grids: { ...p.grids, [gk]: { ...(p.grids?.[gk] ?? {}), [rmfAt(t)]: new Date().toISOString(), [rmfMiss(t)]: table.rows.flatMap((_, i) => (right(i) ? [] : [i])).join(",") } } }));
    setJustChecked(true);
  };
  const [sure, setSure] = useState(false);
  if (!at && frozen) return <NotChecked task={task} />;
  if (!at && sure) return <ConfirmBar className="mt-2" message="Your answers for this table are checked once. A row that is wrong can still be corrected after. Continue?" yes="Yes, check my answers" onYes={() => (setSure(false), check())} onNo={() => setSure(false)} />;
  if (!at)
    return (
      <span className="mt-2 flex flex-wrap items-center gap-2.5">
        <button type="button" data-guide="rmf-check" disabled={empty > 0} onClick={() => (asksBeforeLock(task.week) ? setSure(true) : check())} className="inline-flex h-9 w-fit items-center gap-1.5 rounded bg-[#4338CA] px-4 text-[13px] font-semibold text-white hover:brightness-90 disabled:cursor-not-allowed disabled:bg-[#E3E6EC] disabled:text-[#6B7280]">
          <Icon name="check" size={14} strokeWidth={2.5} /> Check my answers
        </button>
        {empty > 0 && <span className="text-[12.5px] text-[#5B6474]">Fill in {empty === table.rows.length ? `all ${empty} rows` : `the ${empty} empty ${empty === 1 ? "row" : "rows"}`} first.</span>}
      </span>
    );
  return (
    <div data-guide="rmf-result" role="status" className="mt-2 grid gap-1 rounded border border-[#DDE1E8] bg-[#F7F8FA] px-3 py-2 text-[13px] leading-snug text-[#111827]">
      <p className="font-semibold">
        {missed ? `At ${frozen ? "their" : "your"} check ${table.rows.length - missed} of ${table.rows.length} values matched ${table.from}.` : `At ${frozen ? "their" : "your"} check all ${table.rows.length} values matched ${table.from}.`}
      </p>
      {(left > 0 || missed > 0) && (
        <p className={left ? "text-[#92400E]" : "text-[#14532D]"}>
          {left ? `${left} still ${left === 1 ? "differs" : "differ"}: ${frozen ? "flagged above." : `correct the flagged ${left === 1 ? "row" : "rows"}. A flag clears as soon as its row matches; there is no second check.`}` : `${frozen ? "They" : "You"} have corrected ${missed === 1 ? "it" : "them"} since: all ${table.rows.length} values match now.`}
        </p>
      )}
    </div>
  );
}

/** Beside the file: how far the table is before its check, and after it where the result is. */
export function RmfProgress({ task, t }: { task: Task; t: number }) {
  const { progress, frozen } = useDesk();
  const table = RMF.tables[t];
  if (frozen) return null; // the result is under the table
  const cells = progress.grids?.[rmfKey(task.id)] ?? {};
  // Counted as filled, not as right: which rows match is what the check says.
  const filled = table.rows.filter((_, i) => (cells[`${t},${i}`] ?? "").trim()).length;
  // Once it is checked the button is gone, so the instruction's "click Check my answers" is answered here.
  if (cells[rmfAt(t)])
    return (
      <p data-rmf-checked className="mt-3 flex items-start gap-1.5 text-[13px] leading-snug text-[#14532D]">
        <Icon name="checkCircle" size={15} className="mt-px shrink-0" />
        <span>You have already checked this table, and a check is made once. The result is under the table.</span>
      </p>
    );
  return (
    <div className="mt-3 grid gap-2">
      <dl className="border border-[#DDE1E8] px-3 py-2">
        <dt className="text-[11px] font-semibold uppercase tracking-[0.06em] text-[#5B6474]">Rows filled in</dt>
        <dd className="font-mono text-[15px] font-semibold tabular-nums text-[#111827]">{filled} / {table.rows.length}</dd>
      </dl>
    </div>
  );
}

/**
 * Beside the worked rows: the finding prompts (STUDY), one at a time. Each found answer shows what
 * was found and why that column exists; a wrong cell gets the prompt's hint.
 */
export function StudyWork({ task, s, prompts }: { task: Task; s: Step; prompts: StudyPrompt[] }) {
  const { desk, progress, frozen } = useDesk();
  const reg = regOf(task.id, s.n)!;
  const key = stepKey(task.id, s.n);
  const found = progress.acks[key] ?? [];
  const active = prompts.find((q) => !found.includes(q.id));
  const miss = progress.answers[`${key}#miss`];
  const misses = active ? missesOf(progress, key, active.id) : 0;
  // In a brief (F1.3) the answers are lines of its worked section, the last one its Source line.
  const worked = briefOf(task.id, s.n)?.sections.find((x) => x.given);
  const lines = worked ? givenLines(worked) : null;
  const valueAt = (cell: string) => {
    if (worked) return lines?.[+cell] ?? `Source: ${worked.given![0]} Section ${worked.given![1]}`;
    const [ri, ci] = cell.split(",").map(Number);
    // An empty cell found (F2.2: E-002 shows no timestamp) is named by its column.
    return cellValue(reg, progress, task.id, ri, ci) || `${reg.cols[ci].h}: empty`;
  };
  // The question on screen, for the AI mentor: its text and hint, and the cell last clicked when that was a miss.
  const missCell = active && miss ? valueAt(miss) : undefined;
  useEffect(() => {
    studyFocus.set(active ? { task: task.id, step: s.n, prompt: { id: active.id, ask: active.ask, hint: active.hint }, cell: missCell } : null);
  }, [active, missCell, task.id, s.n]);
  useEffect(() => () => studyFocus.set(null), []);
  return (
    <div data-guide="study" className="mt-3 grid gap-2">
      {/* A finding step whose register shows its note (`studyNote`, T8.1 step 1: the tabletop's scenario) says it first. */}
      {reg?.studyNote?.includes(s.n) && reg.note?.[s.n] && <NoteList text={reg.note[s.n](desk, progress)} guide="step-note" className="rounded border-l-[3px] border-[#4338CA] bg-[#F7F8FF] px-3 py-2.5" />}
      <p className="text-[13.5px] leading-snug text-[#111827]">
        {worked ? "Your sections must be copied the same way. Check section 1 against its source and click the line each question asks for." : !Object.keys(reg.steps).length || reg.studyNote?.includes(s.n) ? "Answer each question by clicking the cell that answers it." : reg.rows.every((r) => reg.mine(r, desk)) ? `Check ${reg.code} against the standard before you fill it. Click the cell each question asks for.` : "Your rows must end up like these. Find each answer in the worked rows and click its cell."}
      </p>
      <ol className="grid gap-2">
        {prompts.map((q, i) => {
          const done = found.includes(q.id);
          const on = !frozen && q === active;
          return (
            <li key={q.id} data-found={done ? q.id : undefined} className={`rounded border px-3 py-2.5 ${done ? "border-[#BBF7D0] bg-[#F0FDF4]" : on ? "border-[#C7CBF5] bg-[#F7F8FF]" : "border-[#E9ECF1] bg-white"}`}>
              <p className={`flex items-start gap-2 text-[13.5px] ${done || on ? "font-semibold text-[#111827]" : "text-[#6B7280]"}`}>
                <span className={`mt-px grid h-5 w-5 shrink-0 place-items-center rounded-full text-[11px] font-bold ${done ? "bg-[#16A34A] text-white" : on ? "bg-[#4338CA] text-white" : "bg-[#EEF0F4] text-[#6B7280]"}`}>
                  {done ? <Icon name="check" size={11} strokeWidth={3} /> : i + 1}
                </span>
                {q.ask}
              </p>
              {done && (
                <div className="mt-1.5 pl-7 text-[13px] leading-snug text-[#3F4757]">
                  <p data-mine className="w-fit font-mono text-[12.5px] font-semibold text-[#14532D]">{valueAt(progress.answers[`${key}#${q.id}`] ?? "")}</p>
                  <p className="mt-1">{q.why}</p>
                </div>
              )}
              {q === active && miss && <p className="mt-1.5 pl-7 text-[12.5px] text-[#92400E]">Not that cell. {q.hint}</p>}
              {!frozen && on && miss && offerWhy(misses) && <MentorNudge id={`${task.id}-${s.n}`} />}
              {!frozen && on && miss && offerWhy(misses) && (
                <button type="button" data-ask="why" onClick={() => askMentor({ text: studyWhy(q.ask, missCell ?? "", q.hint), task: task.id, step: s.n })} className="ml-7 mt-1.5 inline-flex h-8 items-center gap-1.5 rounded border border-[#C7CBF5] bg-white px-2.5 text-[12.5px] font-semibold text-[#4338CA] hover:bg-[#F5F6FF] focus-ring">
                  <Icon name="chat" size={13} /> Ask the mentor why
                </button>
              )}
            </li>
          );
        })}
      </ol>
      <p className="text-[12.5px] text-[#5B6474] tabular-nums">{frozen && !found.length && progress.done[key] ? "Marked done. There is no record of which cells they clicked." : `${found.length} of ${prompts.length} found`}</p>
    </div>
  );
}

/**
 * Beside the worked rows: a question-in-order rule applied to one worked row. Each question is
 * answered yes or no; a wrong answer says why from the row itself; the first right "yes" is the
 * rule's outcome, which is the value the row already shows.
 */
/** Learn › Framework Quick Reference's description of a standard, if it has one ("ISO/IEC 27001:2022" →
 *  the "ISO/IEC 27001" entry). A family entry ("GDPR / DPA 2012 / KVKK") matches each of its names. */
function quickRef(desk: Desk, name: string): string | undefined {
  const lines = (desk.tp["learn|Framework Quick Reference"]?.pl as { p?: string[] } | undefined)?.p ?? [];
  for (const l of lines) {
    const m = l.match(/^<b>(.+?)<\/b>\s*(.*)$/);
    if (m && m[1].split(" / ").some((x) => name.toLowerCase().startsWith(x.trim().toLowerCase()))) return m[2];
  }
  return undefined;
}

const walkBtn = "h-11 w-[100px] rounded-lg border border-[#C7CBF5] bg-white text-[14px] font-bold text-[#111827] hover:border-[#4338CA] hover:bg-[#F5F6FF] focus-ring";
const walkRecord = (v: string) => `h-9 rounded-lg border px-3 text-[13px] font-semibold hover:brightness-95 focus-ring ${tierTone(v)}`;
const walkLabel = "text-[13px] font-semibold tracking-[0.07em] text-[#4338CA] [font-variant-caps:all-small-caps]";

export function LadderWork({ task, s, ladder }: { task: Task; s: Step; ladder: Ladder }) {
  const { desk, progress, update } = useDesk();
  const reg = regOf(task.id, s.n)!;
  const key = stepKey(task.id, s.n);
  const steps = ladderSteps(desk.rules[ladder.rule]?.[1] ?? "");
  const ri = reg.rows.findIndex((r) => ladder.row(r.map(String)));
  const row = reg.rows[ri] ?? [];
  const value = String(row[ladder.col] ?? "");
  const stop = steps.findIndex((x) => x.then === value);
  const acks = progress.acks[key] ?? [];
  const at = acks.filter((a) => a.startsWith("q")).length; // questions answered right so far
  const done = acks.includes("done");
  const [miss, setMiss] = useState<number | null>(null);
  const answer = (i: number, yes: boolean) => {
    if (yes !== (i === stop)) return setMiss(i);
    setMiss(null);
    update((p) => ({ ...p, acks: { ...p.acks, [key]: [...(p.acks[key] ?? []), `q${i}`, ...(yes ? ["done"] : [])] } }));
  };
  return (
    <div data-guide="ladder" className="mt-3 grid gap-2">
      <p className="text-[13.5px] leading-snug text-[#111827]">
        Rule {ladder.rule}, applied to the lit row: <strong className="font-semibold">{String(row[1])}</strong>. Ask the questions in order and
        stop at the first yes.
      </p>
      <WalkCard title={`Rule ${ladder.rule}`}>
      <ol>
        {steps.map((x, i) => {
          const last = i === steps.length - 1; // "Otherwise": not a question
          const answered = i < at;
          const on = !done && i === at;
          if (i > at && !done) return null;
          if (done && i > stop) return null;
          return (
            <WalkStep key={i} q={i} mark={on ? "now" : last ? "default" : "done"} label={i + 1} text={last ? "Otherwise" : x.q} tag={answered ? (i === stop ? "Yes" : "No") : undefined}>
              {on && !last && (
                <div className="mt-2.5 flex gap-2">
                  <button type="button" onClick={() => answer(i, true)} className={walkBtn}>Yes</button>
                  <button type="button" onClick={() => answer(i, false)} className={walkBtn}>No</button>
                </div>
              )}
              {on && miss === i && (
                <p className="mt-2 rounded-[10px] border border-[#F5E3B0] bg-[#FFFAEB] px-3 py-2.5 text-[12.5px] leading-snug text-[#78350F]">
                  {/* About this question only: what the standard is, in the reference's words. Never the
                      answer, the question that stops, or the type: the walk is how the learner gets there. */}
                  {(() => {
                    const ref = quickRef(desk, String(row[1]));
                    return ref
                      ? <>Not quite. Learn › Framework Quick Reference says {String(row[1]).split(":")[0]} is “{ref}” Read the question again with that in mind.</>
                      : <>Not quite. Read what {String(row[1]).split(":")[0]} is in Learn › Framework Quick Reference, then answer again.</>;
                  })()}
                </p>
              )}
            </WalkStep>
          );
        })}
        {done && (
          <WalkStep guide="ladder-done" mark="stop" label={<Icon name="check" size={13} strokeWidth={3} />} text={<span className={`inline-block rounded border px-2 py-0.5 text-[13px] font-semibold ${tierTone(value)}`}>{value}</span>}>
            <p className="mt-1 text-[13px] leading-snug text-[#4B5563]">
              First yes at question {stop + 1} → <strong className="font-semibold text-[#111827]">{value}</strong>. That is what the row shows in column D. In step 3 you ask these questions for each of your own rows.
            </p>
          </WalkStep>
        )}
      </ol>
      </WalkCard>
    </div>
  );
}

/**
 * Beside a register whose column is chosen with a question-in-order rule (F1.2 step 3, R01): one row
 * at a time, the rule's questions in order; the first yes writes that type into the row's cell, and
 * the helper moves to the next empty row. The mentee answers about the standard themselves, so this
 * is their decision, made the rule's way: there is no key here and no right-or-wrong shown.
 * Picking straight from the drop-down in the table works just as well.
 */
export function RuleHelper({ task, s, helper }: { task: Task; s: Step; helper: { rule: string; col: number } }) {
  const { desk, progress, update } = useDesk();
  const reg = regOf(task.id, s.n)!;
  const gk = regKey(task.id, reg.code);
  const steps = ladderSteps(desk.rules[helper.rule]?.[1] ?? "");
  const mine = reg.rows.map((r, ri) => ri).filter((ri) => reg.mine(reg.rows[ri], desk));
  const value = (ri: number) => cellValue(reg, progress, task.id, ri, helper.col);
  const left = mine.filter((ri) => !value(ri).trim());
  const [pick, setPick] = useState<number | null>(null);
  const ri = pick ?? left[0];
  const [at, setAt] = useState(0);
  const write = (v: string) => {
    update((p) => ({ ...p, grids: { ...p.grids, [gk]: { ...(p.grids?.[gk] ?? {}), [`${ri},${helper.col}`]: v } } }));
    setPick(null);
    setAt(0);
  };
  const g = regStatus(desk, progress, task, s.n);
  return (
    <div data-guide="rule-helper" className="mt-3 grid gap-2">
      <p className="flex items-center justify-between gap-2 text-[13.5px] text-[#111827]">
        <span>Pick each row&apos;s type in column <strong>{reg.cols[helper.col].h.split(" ")[0]}</strong>.</span>
        <span className="shrink-0 font-mono text-[12.5px] text-[#3F4757] tabular-nums">{g.filled} / {g.cells}</span>
      </p>
      {ri === undefined ? (
        <p className="rounded border border-[#BBF7D0] bg-[#F0FDF4] px-3 py-2 text-[13.5px] text-[#14532D]">Every row has a type. Check them, then mark the step complete.</p>
      ) : (
        <WalkCard title={`Rule ${helper.rule}`}>
          <p className={walkLabel}>Not sure? Work it out with rule {helper.rule}:</p>
          <p className="mt-1 text-[16px] font-bold text-[#111827]">{String(reg.rows[ri][1])}</p>
          <p className="mt-0.5 text-[12.5px] text-[#6B7280]">Read what it is in Learn › Framework Quick Reference.</p>
          <ol className="mt-3.5 border-t border-[#EEF0F3] pt-3.5">
            {steps.map((x, i) => {
              if (i > at) return null;
              const last = i === steps.length - 1;
              return (
                <WalkStep key={i} q={i} mark={i < at ? "done" : last ? "default" : "now"} label={i + 1} text={last ? `Otherwise: ${x.then}` : x.q} tag={i < at ? "No" : undefined}>
                  {i === at && (
                    <div className="mt-2.5 flex gap-2">
                      {last ? (
                        <button type="button" onClick={() => write(x.then)} className="h-9 rounded-lg bg-[#4338CA] px-3.5 text-[13.5px] font-semibold text-white hover:bg-[#3730A3] focus-ring">Use {x.then}</button>
                      ) : (
                        <>
                          <button type="button" onClick={() => write(x.then)} className={walkBtn}>Yes</button>
                          <button type="button" onClick={() => setAt(i + 1)} className={walkBtn}>No</button>
                        </>
                      )}
                    </div>
                  )}
                </WalkStep>
              );
            })}
          </ol>
          <p className="mt-3 text-[12px] text-[#6B7280]">A yes writes that type into the row. You can change any row in the table.</p>
        </WalkCard>
      )}
      {left.length > 1 && (
        <p className="text-[12px] text-[#5B6474]">
          Or jump to:{" "}
          {left.filter((x) => x !== ri).map((x, i) => (
            <button key={x} type="button" onClick={() => { setPick(x); setAt(0); }} className="mr-2 font-medium text-[#3730A3] underline-offset-2 hover:underline focus-ring">
              {String(reg.rows[x][1]).split(" (")[0]}{i < left.length - 2 ? "" : ""}
            </button>
          ))}
        </p>
      )}
    </div>
  );
}

/** The row a tree step is walking: the one the mentee picked, else the first of theirs not yet walked. */
function treeRow(reg: Register, desk: Desk, p: Progress, taskId: string, n: number, col: number): number | undefined {
  const picked = p.answers[`${stepKey(taskId, n)}#row`];
  if (picked) return Number(picked);
  const i = reg.rows.findIndex((r, ri) => reg.mine(r, desk) && !cellValue(reg, p, taskId, ri, col));
  return i >= 0 ? i : undefined;
}

/**
 * Beside a register whose rows are classified with a decision tree (F2.1 step 2, SITL-STD-001 Section 5): the
 * tree's own questions for one row at a time, in order. The first yes gives the outcome; the walk
 * writes the path (each question and its answer) and the tier into the row. The tier is the mentee's
 * decision, answered from the row's facts; once every row is walked, Check my answers (`checkRows`)
 * compares the tiers with the key, which comes from the backend only then.
 */
export function TreeWork({ task, s, tree }: { task: Task; s: Step; tree: { doc: string; sec: string; path: number; tier: number } }) {
  const { desk, progress, update } = useDesk();
  const reg = regOf(task.id, s.n)!;
  const gk = regKey(task.id, reg.code);
  const sk = stepKey(task.id, s.n);
  useDoc(tree.doc);
  const qs = treeQuestions(tree.doc, tree.sec);
  // Checked against the key: the rows are locked, so nothing is walked again.
  const rc = reg.checkRows?.[s.n];
  const checked = !!rc && !!progress.rowChecks?.[`${task.id}-${s.n}`];
  const ri = checked ? undefined : treeRow(reg, desk, progress, task.id, s.n, tree.path);
  // How far the row in hand has got (every question before `at` answered no), and a yes awaiting its tier.
  const [walk, setWalk] = useState<{ ri?: number; at: number; yes: boolean }>({ at: 0, yes: false });
  const cur = walk.ri === ri ? walk : { ri, at: 0, yes: false };
  const walked = reg.rows.filter((r, i) => reg.mine(r, desk) && cellValue(reg, progress, task.id, i, tree.path)).length;
  const mineN = reg.rows.filter((r) => reg.mine(r, desk)).length;
  const tierOf = (n: string) => s.opt?.find((o) => o.startsWith(`Tier ${n}`)) ?? `Tier ${n}`;
  const write = (tier: string, last: string) => {
    const path = [...Array.from({ length: cur.at }, (_, i) => `Q${i + 1} No`), last, tier.split(" —")[0]].join(" → ");
    update((p) => ({
      ...p,
      grids: { ...p.grids, [gk]: { ...(p.grids?.[gk] ?? {}), [`${ri},${tree.path}`]: path, [`${ri},${tree.tier}`]: tier } },
      answers: { ...p.answers, [`${sk}#row`]: "" },
    }));
    setWalk({ at: 0, yes: false });
  };
  return (
    <div data-guide="tree" className="mt-3 grid gap-2">
      <p className="flex items-center justify-between gap-2 text-[13.5px] text-[#111827]">
        <span>Walk the tree for each of your rows. Each walk fills the row&apos;s path and tier.</span>
        <span className="shrink-0 font-mono text-[12.5px] text-[#3F4757] tabular-nums">{walked} / {mineN}</span>
      </p>
      {ri === undefined ? (
        <>
          {!checked && (
            <p className="rounded border border-[#BBF7D0] bg-[#F0FDF4] px-3 py-2 text-[13.5px] text-[#14532D]">
              Every row has a path and a tier. To change one, click its path in the table and walk it again{rc ? " before you check your answers" : ""}.
            </p>
          )}
          {rc && <RowCheck task={task} s={s} chk={rc} />}
        </>
      ) : (
        <WalkCard title="Decision tree" guide="tree-row">
          <p className={walkLabel}>{cellValue(reg, progress, task.id, ri, tree.path) ? "Walking again" : "Now walking"} · highlighted in the table</p>
          <p className="mt-1 text-[16px] font-bold text-[#111827]"><span className="text-[#4338CA]">{reg.rows[ri][0]}</span> · {reg.rows[ri][1]}</p>
          <p className="mt-0.5 text-[12.5px] text-[#6B7280]">Answer from the row&apos;s facts. The questions of <span className="whitespace-nowrap">{tree.doc}</span> Section {tree.sec}, in order: stop at the first yes.</p>
          {!qs ? (
            <div className="mt-3 h-20 animate-pulse rounded bg-[#EEF0FF]" aria-busy="true" />
          ) : (
            <ol className="mt-3.5 border-t border-[#EEF0F3] pt-3.5">
              {qs.map((x, i) => {
                if (i > cur.at) return null;
                const last = i === qs.length - 1; // "Otherwise": not a question
                const tiers = [...x.then.matchAll(/Tier (\d)/g)].map((m) => m[1]);
                const on = i === cur.at;
                return (
                  <Fragment key={i}>
                    <WalkStep q={i} mark={!on ? "done" : last ? "default" : "now"} label={`Q${i + 1}`} text={last ? `Otherwise → ${x.then}` : x.q} tag={!on ? "No" : cur.yes ? "Yes" : undefined}>
                      {on && last && (
                        <div className="mt-2.5 flex flex-wrap gap-2">
                          <button type="button" onClick={() => write(tierOf(tiers[0]), "Otherwise")} className={walkRecord(tierOf(tiers[0]))}>Record {tierOf(tiers[0])}</button>
                        </div>
                      )}
                      {on && !last && !cur.yes && (
                        <div className="mt-2.5 flex gap-2">
                          <button type="button" onClick={() => setWalk({ ...cur, yes: true })} className={walkBtn}>Yes</button>
                          <button type="button" onClick={() => setWalk({ ...cur, at: i + 1 })} className={walkBtn}>No</button>
                        </div>
                      )}
                      {on && !last && cur.yes && !tiers.length && (
                        // An outcome that is not a Group tier (Section 5: "apply the national scheme (Section 4.1)").
                        <p className="mt-2 rounded-[10px] border border-[#F5E3B0] bg-[#FFFAEB] px-3 py-2.5 text-[12.5px] leading-snug text-[#78350F]">
                          Yes → {x.then}. That is not a Group tier: read in {tree.doc} which organisations it covers, then answer again.{" "}
                          <button type="button" onClick={() => setWalk({ ...cur, yes: false })} className="font-semibold underline underline-offset-2 focus-ring">Answer again</button>
                        </p>
                      )}
                    </WalkStep>
                    {on && !last && cur.yes && tiers.length > 0 && (
                      <WalkStep mark="stop" label={<Icon name="check" size={13} strokeWidth={3} />} text={`Yes → ${x.then}.`}>
                        <div className="mt-2.5 flex flex-wrap items-center gap-2">
                          {tiers.map((t) => (
                            <button key={t} type="button" onClick={() => write(tierOf(t), `Q${i + 1} Yes`)} className={walkRecord(tierOf(t))}>Record {tierOf(t)}</button>
                          ))}
                          <button type="button" onClick={() => setWalk({ ...cur, yes: false })} className="px-1.5 text-[13px] font-semibold text-[#4B5563] hover:text-[#111827] focus-ring">Back</button>
                        </div>
                      </WalkStep>
                    )}
                  </Fragment>
                );
              })}
            </ol>
          )}
        </WalkCard>
      )}
      {ri !== undefined && walked > 0 && <p className="text-[12px] text-[#5B6474]">Click a row&apos;s path in the table to walk it again.</p>}
    </div>
  );
}

/**
 * Beside a register whose rows are decided with a checklist (F2.2 step 2, rule R09: the checks D1–D10 of
 * Ref-Defect codes, in order): one row at a time, each check with the cell it reads. The mentee marks the
 * check that fails, which records the fail value, or records the pass value when none fails. Their own
 * decision, made the rule's way: no key here and no right-or-wrong shown.
 */
export function ChecklistWork({ task, s, chk }: { task: Task; s: Step; chk: ChecklistSpec }) {
  const { desk, progress, update } = useDesk();
  const reg = regOf(task.id, s.n)!;
  const gk = regKey(task.id, reg.code);
  const sk = stepKey(task.id, s.n);
  const checks = (chk.checks?.() ?? desk.pages[chk.page]?.r ?? []) as string[][];
  const mark = chk.mark ?? "Fails";
  const order = checks.map(([c]) => c);
  const rc = reg.checkRows?.[s.n];
  const checked = !!rc && !!progress.rowChecks?.[`${task.id}-${s.n}`];
  const ri = checked ? undefined : treeRow(reg, desk, progress, task.id, s.n, chk.col);
  const done = reg.rows.filter((r, i) => reg.mine(r, desk) && cellValue(reg, progress, task.id, i, chk.col)).length;
  const mineN = reg.rows.filter((r) => reg.mine(r, desk)).length;
  // With `codes` (T5.2), every failing check is marked first, then recorded with its code; the marks of the row in
  // hand are kept as "<row>:D4,D6", and a row checked again starts from the codes it holds.
  const marksKey = `${sk}#marks`;
  const held = progress.answers[marksKey] ?? "";
  const marks = ri === undefined || chk.codes === undefined ? [] : held.startsWith(`${ri}:`) ? held.slice(String(ri).length + 1).split(",").filter(Boolean) : cellValue(reg, progress, task.id, ri, chk.codes).split(";").map((x) => x.trim()).filter((x) => order.includes(x));
  const toggle = (code: string) => update((p) => ({ ...p, answers: { ...p.answers, [marksKey]: `${ri}:${(marks.includes(code) ? marks.filter((x) => x !== code) : [...marks, code]).sort((a, b) => order.indexOf(a) - order.indexOf(b)).join(",")}` } }));
  const write = (v: string) =>
    update((p) => ({
      ...p,
      grids: { ...p.grids, [gk]: { ...(p.grids?.[gk] ?? {}), [`${ri},${chk.col}`]: v, ...(chk.codes !== undefined ? { [`${ri},${chk.codes}`]: v === chk.pass ? "none" : marks.join("; ") } : {}) } },
      answers: { ...p.answers, [`${sk}#row`]: "", [marksKey]: "", [`${sk}#last`]: String(ri) },
    }));
  const note = reg.note?.[s.n]?.(desk, progress);
  const lastAt = progress.answers[`${sk}#last`];
  const last = lastAt ? Number(lastAt) : undefined;
  const rule = s.w.match(/\brule (R\d+)\b/i)?.[1]; // F2.2/T5.2: R09, T12.1: R33
  return (
    <div data-guide="checklist" className="mt-3 grid gap-2">
      {note && <NoteList text={note} guide="step-note" className="rounded border-l-[3px] border-[#4338CA] bg-[#F7F8FF] px-3 py-2.5" />}
      <p className="flex items-center justify-between gap-2 text-[13.5px] text-[#111827]">
        <span>{chk.line ? `${chk.line} The result fills its` : `Check each of your items against ${order[0]} to ${order[order.length - 1]}; the result fills its`} {reg.cols[chk.col].h}{chk.codes !== undefined ? ` and ${reg.cols[chk.codes].h}` : ""}.</span>
        <span className="shrink-0 font-mono text-[12.5px] text-[#3F4757] tabular-nums">{done} / {mineN}</span>
      </p>
      {ri === undefined ? (
        <>
          {!checked && (
            <p className="rounded border border-[#BBF7D0] bg-[#F0FDF4] px-3 py-2 text-[13.5px] text-[#14532D]">
              Every item is decided. To change one, click its {reg.cols[chk.col].h} in the table and check it again{rc ? " before you check your answers" : ""}.
            </p>
          )}
          {rc && <RowCheck task={task} s={s} chk={rc} />}
        </>
      ) : (
        <WalkCard title={rule ? `Rule ${rule}` : "Checklist"} guide="checklist-row">
          <p className={walkLabel}>{cellValue(reg, progress, task.id, ri, chk.col) ? "Checking again" : "Now checking"} · lit in the table</p>
          <p className="mt-1 text-[16px] font-bold text-[#111827]">{(chk.head ?? [0, 1]).map((c) => cellValue(reg, progress, task.id, ri, c)).filter(Boolean).join(" · ")}</p>
          {/* Above the list, so it stays in reach on a phone, where the ten checks run past the screen. */}
          <div className="mt-1.5 flex flex-wrap items-center gap-x-3 gap-y-1.5">
            <p className="min-w-0 flex-1 basis-[180px] text-[12.5px] leading-snug text-[#6B7280]">
              {chk.codes === undefined ? "Read the checks in order. If one fails, click Fails on it. If none fails:" : chk.mark ? (marks.length ? `Marked ${mark.toLowerCase()}: ${marks.join(", ")}. When every one is read:` : `Mark each one that is ${mark.toLowerCase()}. If none is:`) : marks.length ? `Marked as failing: ${marks.join(", ")}. When every check is read:` : "Read the checks in order and mark every one that fails. If none fails:"}
            </p>
            {chk.codes !== undefined && marks.length ? (
              <button type="button" data-guide="record" onClick={() => write(chk.fail)} className="h-9 shrink-0 rounded-lg bg-[#4338CA] px-3.5 text-[13.5px] font-semibold text-white hover:bg-[#3730A3] focus-ring">
                {/* Rule R09: a D9 file is also reported as a data issue, and its content is not copied. */}
                Record {chk.fail}{marks.includes("D9") ? " and report data issue" : ""}
              </button>
            ) : (
              <button type="button" data-guide="record" onClick={() => write(chk.pass)} className="h-9 shrink-0 rounded-lg bg-[#4338CA] px-3.5 text-[13.5px] font-semibold text-white hover:bg-[#3730A3] focus-ring">
                Record {chk.pass}
              </button>
            )}
          </div>
          <ol className="mt-3.5 border-t border-[#EEF0F3] pt-3.5">
            {checks.map(([code, what], i) => {
              const at = chk.reads[code];
              const on = chk.codes !== undefined && marks.includes(code);
              return (
                <WalkStep
                  key={code}
                  check={code}
                  mark={on ? "now" : "default"}
                  label={what ? code : i + 1}
                  text={<span className={`block ${what ? "" : "font-semibold text-[#3730A3]"}`}>{what || code}</span>}
                  action={
                    chk.codes === undefined ? (
                      <button type="button" onClick={() => write(chk.fail)} className="h-8 shrink-0 rounded-lg border border-[#C7CBF5] bg-white px-3 text-[12.5px] font-bold text-[#111827] hover:border-[#B45309] hover:text-[#92400E] focus-ring">
                        Fails
                      </button>
                    ) : (
                      <button type="button" aria-pressed={on} aria-label={`${code} ${mark.toLowerCase()}`} onClick={() => toggle(code)} className={`h-8 shrink-0 rounded-lg border px-3 text-[12.5px] font-bold focus-ring ${on ? "border-[#B45309] bg-[#FFFBEB] text-[#92400E]" : "border-[#C7CBF5] bg-white text-[#111827] hover:border-[#B45309] hover:text-[#92400E]"}`}>
                        {on ? `${mark} ✓` : mark}
                      </button>
                    )
                  }
                >
                  {at !== undefined &&
                    [at].flat().map((c) => (
                      <span key={c} className="mt-0.5 block text-[12px] leading-snug text-[#5B6474]">
                        {reg.cols[c].h === code ? "" : `${reg.cols[c].h}: `}<span className="text-[#111827]">{cellValue(reg, progress, task.id, ri, c) || <em>empty</em>}</span>
                      </span>
                    ))}
                  {chk.aside?.[code] && <span className="mt-0.5 block text-[12px] leading-snug text-[#111827]">{chk.aside[code](reg.rows[ri], desk)}</span>}
                </WalkStep>
              );
            })}
          </ol>
        </WalkCard>
      )}
      {ri !== undefined && done > 0 && (
        <p className="flex flex-wrap items-center gap-x-2 gap-y-1 text-[12px] text-[#5B6474]">
          {/* The file just recorded, checked again from here: on a phone the table is a long way up. */}
          {chk.codes !== undefined && last !== undefined && last !== ri && (
            <button type="button" data-guide="check-again" onClick={() => update((p) => ({ ...p, answers: { ...p.answers, [`${sk}#row`]: String(last) } }))} className="h-7 rounded border border-[#C9CED8] bg-white px-2.5 text-[12px] font-semibold text-[#3730A3] hover:border-[#4338CA] focus-ring">
              Check {reg.rows[last][0]} again
            </button>
          )}
          <span>Click an item&apos;s {reg.cols[chk.col].h} in the table to check it again.</span>
        </p>
      )}
    </div>
  );
}

/**
 * Beside a register on its report step (F2.2 step 4, D9): how many items are reported, and, when the
 * mentee finds none to report, the line that says so. Reports are made on the rows themselves.
 */
export function ReportWork({ task, s }: { task: Task; s: Step }) {
  const { desk, progress, update } = useDesk();
  const reg = regOf(task.id, s.n)!;
  const key = reportKey(task.id, s.n);
  const v = progress.answers[key] ?? "";
  const n = v.split(",").filter((x) => x && x !== "none").length;
  const [miss, setMiss] = useState(false);
  const none = () => {
    if (exposedRows(reg, desk).length) return setMiss(true);
    setMiss(false);
    update((p) => ({ ...p, answers: { ...p.answers, [key]: "none", [`${stepKey(task.id, s.n)}#miss`]: "" } }));
  };
  return (
    <div data-guide="report" className="mt-3 grid gap-2">
      <p className="text-[13.5px] leading-snug text-[#111827]">
        Read the {reg.cols[reg.report!.col].h} of each of your items in the table. Report any that is not “{reg.report!.clean}”, on its row.
      </p>
      {v === "none" ? (
        <p data-guide="report-none" className="rounded border border-[#BBF7D0] bg-[#F0FDF4] px-3 py-2 text-[13.5px] text-[#14532D]">Recorded: none of your items shows unmasked data, so there is nothing to report.</p>
      ) : (
        <div className="flex flex-wrap items-center gap-3">
          {n === 0 && (
            <button type="button" onClick={none} className="h-8 rounded border border-[#C9CED8] bg-white px-3 text-[13px] font-semibold text-[#111827] hover:border-[#4338CA] focus-ring">
              None of my items shows unmasked data
            </button>
          )}
          <span className="text-[12.5px] text-[#5B6474] tabular-nums">{n} reported</span>
        </div>
      )}
      {n > 0 && reportDone(desk, progress, task) && <p data-guide="report-done" className="rounded border border-[#BBF7D0] bg-[#F0FDF4] px-3 py-2 text-[13.5px] text-[#14532D]">Right: every item that shows unmasked data is reported, and nothing of it was copied.</p>}
      {miss && <p className="text-[12.5px] text-[#92400E]">Look again: one of your items has a {reg.cols[reg.report!.col].h} that is not “{reg.report!.clean}”.</p>}
    </div>
  );
}

/**
 * Beside a register whose rows are split with rule R10 (T3.1 step 2): each row copied in by the earlier
 * step, its text with every " and " and ";" as a button. A joint that joins two duties is clicked: the row
 * keeps the first duty and a new row below takes the second, every other cell copied. Whether a joint
 * joins two duties is the mentee's call; the step is done when no row has a joint left.
 */
export function SplitWork({ task, s }: { task: Task; s: Step }) {
  const { progress, update } = useDesk();
  const reg = regOf(task.id, s.n)!;
  const { col } = reg.split![s.n];
  const gk = regKey(task.id, reg.code);
  const rs = splitRows(reg, progress, task.id, s.n);
  const left = rs.filter((ri) => joints(cellValue(reg, progress, task.id, ri, col)).length);
  const cut = (ri: number, j: { at: number; len: number }) =>
    update((p) => ({ ...p, grids: { ...p.grids, [gk]: splitRow(p.grids?.[gk] ?? {}, ri, col, cellValue(reg, p, task.id, ri, col), j, s.n, reg.cols.length) } }));
  return (
    <div data-guide="split" className="mt-3 grid gap-2">
      <p className="text-[13.5px] leading-snug text-[#111827]">
        Rule R10: where “and” or “;” joins two duties, each duty gets its own row. Click the joint to split the row there; the second duty moves to a new row below it.
      </p>
      <ol className="grid gap-1.5">
        {rs.map((ri) => {
          const v = cellValue(reg, progress, task.id, ri, col);
          const js = joints(v);
          const id = cellValue(reg, progress, task.id, ri, 0);
          return (
            <li key={ri} data-split-row={ri} className={`rounded border px-3 py-2 text-[13.5px] ${js.length ? "border-[#C7CBF5] bg-[#F7F8FF]" : "border-[#BBF7D0] bg-[#F0FDF4]"}`}>
              <span className="mr-2 font-mono text-[12px] font-semibold text-[#3F4757]">{id}</span>
              <span className="mr-2 text-[12px] text-[#5B6474]">{cellValue(reg, progress, task.id, ri, 5)}</span>
              <span className="text-[#111827]">
                {js.map((j, k) => (
                  <span key={k}>
                    {v.slice(k ? js[k - 1].at + js[k - 1].len : 0, j.at)}
                    <button type="button" data-joint={j.w} onClick={() => cut(ri, j)} aria-label={`Split ${id} at “${j.w}”`} className="mx-0.5 rounded border border-[#4338CA] bg-white px-1.5 font-semibold text-[#3730A3] hover:bg-[#EEF0FF] focus-ring">
                      {j.w}
                    </button>
                  </span>
                ))}
                {js.length ? v.slice(js[js.length - 1].at + js[js.length - 1].len) : v}
              </span>
              {!js.length && <span className="ml-2 whitespace-nowrap text-[12px] font-semibold text-[#15803D]">one duty</span>}
            </li>
          );
        })}
      </ol>
      <p className="text-[12.5px] text-[#5B6474]">
        {left.length ? `${left.length} row${left.length > 1 ? "s" : ""} still joined.` : "Every row holds one duty."} You can reword a new row in the table so that it reads as a whole duty.
      </p>
    </div>
  );
}

/**
 * Beside the register on a compare step (T3.1 step 7): for each office of the rows copied from Section 2, its
 * clock there, and the mentee's call against the second source for its country (SITL-ERM-001 Annex A),
 * same or different. A wrong call says what the second source reads.
 */
export function CompareWork({ task, s }: { task: Task; s: Step }) {
  const { desk, progress, update } = useDesk();
  const reg = regOf(task.id, s.n)!;
  const gk = regKey(task.id, reg.code);
  useDocs(["SITL-ERM-001", addendumOf(desk)]);
  const offices = compareOffices(reg, desk, progress, task.id);
  const set = (city: string, v: string) => update((p) => ({ ...p, grids: { ...p.grids, [gk]: { ...(p.grids?.[gk] ?? {}), [`cmp:${city}`]: v } } }));
  // Only the row that really differs gets the note: a wrong click writes nothing to undo.
  const pick = (city: string, r: { ri: number; differs: boolean; note: string }) =>
    update((p) => ({ ...p, grids: { ...p.grids, [gk]: { ...(p.grids?.[gk] ?? {}), [`cmp:${city}:row`]: String(r.ri), ...(r.differs ? { [`${r.ri},9`]: r.note } : {}) } } }));
  if (!offices) return <div className="mt-3 h-24 animate-pulse rounded bg-[#F3F4F7]" aria-busy="true" />;
  return (
    <div data-guide="compare" className="mt-3 grid gap-2">
      <p className="text-[13.5px] leading-snug text-[#111827]">
        For each office, find its country in SITL-ERM-001 Annex A and compare the breach-notification clock there with the one in your register.
      </p>
      {offices.map((o) => {
        const wrong = !!o.got && o.got !== (o.differs ? "differs" : "same");
        return (
          <section key={o.city} data-compare={o.city} className={`rounded border px-3 py-2.5 ${o.got && !wrong ? "border-[#BBF7D0] bg-[#F0FDF4]" : "border-[#C7CBF5] bg-[#F7F8FF]"}`}>
            <p className="text-[14px] font-semibold text-[#111827]">
              {o.city} <span className="font-normal text-[#5B6474]">· Annex A row: {o.country}</span>
            </p>
            <p className="mt-1 text-[13px] text-[#3F4757]">
              <span className="text-[#5B6474]">Your register ({addendumOf(desk)} Section 2):</span> {o.ours}
            </p>
            <div className="mt-2 flex flex-wrap items-center gap-2">
              {(["same", "differs"] as const).map((v) => (
                <button key={v} type="button" onClick={() => set(o.city, v)} aria-pressed={o.got === v} className={`h-8 rounded border px-3 text-[13px] font-semibold focus-ring ${o.got === v ? "border-[#4338CA] bg-[#4338CA] text-white" : "border-[#C9CED8] bg-white text-[#111827] hover:border-[#4338CA]"}`}>
                  {v === "same" ? "Same as Annex A" : "Differs from Annex A"}
                </button>
              ))}
            </div>
            {wrong && <p className="mt-1.5 text-[12.5px] leading-snug text-[#92400E]">Look again: Annex A reads “{o.theirs}” for {o.country}.</p>}
            {o.got === "differs" && o.differs && (
              <div className="mt-2">
                <p className="text-[12.5px] leading-snug text-[#3F4757]">Which of your {o.city} rows does Annex A differ on? Click it: the register records both values in that row&apos;s Frequency / deadline, and that you work to the shorter one until the owners resolve it.</p>
                <div className="mt-1.5 flex flex-wrap gap-2">
                  {o.details.map((r) => (
                    <button key={r.ri} type="button" data-compare-row={r.ri} onClick={() => pick(o.city, r)} aria-pressed={o.row === String(r.ri)} className={`min-h-8 rounded border px-3 py-1 text-left text-[13px] font-semibold focus-ring ${o.row === String(r.ri) ? "border-[#4338CA] bg-[#4338CA] text-white" : "border-[#C9CED8] bg-white text-[#3F4757]"}`}>
                      {r.ob}
                    </button>
                  ))}
                </div>
                {!!o.row && (o.details.find((r) => String(r.ri) === o.row)?.differs ? (
                  <p className="mt-1.5 text-[12.5px] text-[#14532D]">Recorded in that row: {o.details.find((r) => String(r.ri) === o.row)?.note}</p>
                ) : (
                  <p className="mt-1.5 text-[12.5px] leading-snug text-[#92400E]">Look again: on that row Annex A gives the same clock as the addendum.</p>
                ))}
              </div>
            )}
            {o.got === "same" && !o.differs && <p className="mt-1.5 text-[12.5px] text-[#14532D]">Recorded: the two sources agree, so there is no difference to note.</p>}
          </section>
        );
      })}
    </div>
  );
}

/**
 * Under a per-row decision's progress: "Check my answers" once every row is decided. Three tries (owner, 31 Dec 2026): a
 * wrong check marks the wrong rows and nothing more, and they are changed and checked again. Once every row is right, or
 * the third try is used, the rows lock and each shows the answer and why, and the step can be completed. The count and
 * the key are the backend's (api/desk.py try_rows). The score is the first try's.
 */
function RowCheck({ task, s, chk }: { task: Task; s: Step; chk: RowCheckSpec }) {
  const { desk, progress, update, frozen } = useDesk();
  const reg = regOf(task.id, s.n)!;
  const id = `${task.id}-${s.n}`;
  const fb = progress.rowChecks?.[id];
  const [busy, setBusy] = useState(false);
  // The checks that failed in a row, and why: after two the learner may record the picks without the check (below).
  const [failed, setFailed] = useState<{ n: number; why: string } | null>(null);
  const sent = useRef<{ picks: { label: string; pick: string }[]; shown: string[] }>({ picks: [], shown: [] });
  const ready = regStatus(desk, progress, task, s.n).ok;
  // A drafted column nobody has changed: asked once before the rows lock (tester, 23 Nov 2026).
  const draft = reg.draft?.[s.n]?.(desk, progress);
  const untouched = !!draft && draft.v.every((x, ri) => !x || cellValue(reg, progress, task.id, ri, draft.col) === x);
  const [asked, setAsked] = useState(false);
  const tried = fb ? undefined : triesAt(progress, id);
  const now = tried && Object.fromEntries((({ picks, shown }) => picks.map((x, i) => [shown[i], x.pick]))(rowPicks(reg, chk, desk, progress, task.id, s.n)));
  const wrong = Object.entries(tried?.rows ?? {}).filter(([, r]) => !r.right);
  // The same answers again would only use up a try.
  const same = !!now && wrong.length > 0 && wrong.every(([l, r]) => now[l] === r.last);
  const check = async () => {
    setAsked(false);
    setBusy(true);
    // The rows this step decides: a step that works on some rows only (`only`, or the rows it added)
    // checks those. The label is read as filled, since a register built row by row has no given cells.
    const own = (r: string[], ri: number) => reg.mine(r, desk) && (!reg.only?.[s.n] || reg.only[s.n](r, progress)) && (reg.grow?.adds[s.n] === undefined || addedBy(reg, progress, task.id, ri) === s.n);
    // What is sent (lib/desk/row-picks.ts, which the round-trip test runs on every step). Looked up by another column
    // (`ask`, T3.1 step 5: the policy of the row's Process): the answers come back in the order sent, each stored under
    // the row's own label, `shown`.
    const { picks, shown } = rowPicks(reg, chk, desk, progress, task.id, s.n);
    sent.current = { picks, shown };
    // The answer follows from the learner's own row by the step's rule: checked here, no key needed.
    if (chk.rule) {
      const rows: RowsFeedback["rows"] = {};
      regRows(reg, progress, task.id).forEach((r, ri) => {
        // As above: a value the platform wrote (T4.1: a covered row's fix location "—") is not checked.
        if (!own(r, ri) || derivedAt(reg, progress, task.id, ri, chk.col) !== null) return;
        const pick = cellValue(reg, progress, task.id, ri, chk.col);
        const { best, why } = chk.rule!(liveRow(reg, progress, task.id, ri), desk);
        // An empty answer: the rule says nothing for this row, so it is not scored.
        rows[cellValue(reg, progress, task.id, ri, chk.label)] = { pick, best, correct: best ? pick === best : null, why };
      });
      update((p) => ({ ...p, rowChecks: { ...(p.rowChecks ?? {}), [id]: { rows, at: new Date().toISOString() } } }));
      setBusy(false);
      return;
    }
    try {
      const r = await api.post<{ rows: ({ label: string } & RowsFeedback["rows"][string])[]; note?: string | null; settled?: boolean; n?: number }>("/me/desk/rows", { id, picks, tries: true });
      if (r.n) {
        // As the server just kept it (it is never sent back: progress-sync OBJECT_SECTIONS), so a reload reads the same.
        const rows = r.rows.map((x): [string, string, string, boolean] => [x.label, tried?.rows[x.label]?.first ?? x.pick, x.pick, x.correct !== false]);
        update((p) => ({ ...p, rowTries: { ...(p.rowTries ?? {}), [id]: { n: r.n!, rows: deepMap(rows, toCanon) } } }));
      }
      setFailed(null);
      if (r.settled === false) return;
      const byOrder = chk.ask !== undefined && r.rows.length === picks.length;
      const fb: RowsFeedback = { rows: Object.fromEntries(r.rows.map(({ label, ...x }, i) => [byOrder ? shown[i] : label, x])), note: r.note, at: new Date().toISOString() };
      update((p) => ({ ...p, rowChecks: { ...(p.rowChecks ?? {}), [id]: fb } }));
    } catch (e) {
      // What failed and what to do (lib/desk/check-error.ts); a failure on our side reaches the owner.
      setFailed((f) => ({ n: (f?.n ?? 0) + 1, why: checkFailure(e) }));
      reportCheckFailure(e, `Check my answers on ${task.id} step ${s.n}`);
    } finally {
      setBusy(false);
    }
  };
  // The service would not answer twice: the picks are kept as they stand, as "not scored" rows (neither right nor wrong), so the
  // step can be completed. The record leaves them out of the score (backend desk_record.task_scores).
  const recordUnchecked = () => {
    const rows = Object.fromEntries(sent.current.picks.map((p, i) => [sent.current.shown[i] ?? p.label, { pick: p.pick, best: "", correct: null, why: "" }]));
    update((q) => ({ ...q, rowChecks: { ...(q.rowChecks ?? {}), [id]: { rows, note: "Not checked: the checking service did not answer, so these rows are recorded as not scored.", at: new Date().toISOString() } } }));
    setFailed(null);
  };
  if (fb) {
    const all = Object.values(fb.rows);
    const right = all.filter((x) => x.correct === true).length;
    const scored = all.filter((x) => x.correct !== null).length;
    const after = triesAt(progress, id);
    if (scored === 0 && all.length && !chk.rule)
      return (
        <div data-guide="row-result" data-row-check="unchecked" className="rounded border border-[#FDE68A] bg-[#FFFBEB] px-3 py-2.5 text-[13px] text-[#78350F]">
          <p className="font-semibold">Recorded without the check · {all.length} row{all.length > 1 ? "s" : ""} not scored</p>
          <p className="mt-0.5 text-[12.5px]">{fb.note}</p>
        </div>
      );
    return (
      <div data-guide="row-result" className="rounded border border-[#DDE1E8] bg-[#F7F8FA] px-3 py-2.5 text-[13px] text-[#111827]">
        <p className="font-semibold">{right} of {scored} right{after ? (right === scored ? `, on try ${after.n + 1}` : ` after ${ROW_TRIES} tries`) : ""}{scored < all.length ? ` · ${all.length - scored} not scored` : ""}</p>
        {after && <p data-guide="first-try" className="mt-0.5 text-[12.5px] text-[#3F4757]">Right on {frozen ? "their" : "your"} first try: {firstTry(progress, id).filter(Boolean).length} of {scored}. That is what {frozen ? "the" : "your"} score counts.</p>}
        {frozen && after && <FirstPicks rows={after.rows} answers={fb.rows} />}
        {!frozen && <p className="mt-0.5 text-[12.5px] text-[#5B6474]">Each row in the table now shows the answer and why. Rows are locked.</p>}
        {/* Checked here from the learner's own rows by the step's rule, so the server holds no key for it and
            task_scores leaves it out (backend desk_record.py): say so, or "8 of 10" beside a score of 100 looks wrong. */}
        {chk.rule && <p className="mt-1 text-[12px] text-[#5B6474]">A practice check: it shows how you did, but it is not part of the task score.</p>}
        {scored < all.length && fb.note && <p className="mt-1 text-[12px] text-[#78350F]">{fb.note}</p>}
        {/* Settled, so the rows are locked: each row marked wrong offers the AI mentor at once (owner, 1 Dec 2026). */}
        {!frozen && all.some((x) => x.correct === false) && <MentorNudge id={`${task.id}-${s.n}`} />}
        {!frozen && all.some((x) => x.correct === false) && (
          <ul data-ask="why-rows" className="mt-2 grid gap-1.5 border-t border-[#E3E6EC] pt-2">
            {Object.entries(fb.rows).filter(([, x]) => x.correct === false).map(([label, x]) => (
              <li key={label} className="flex flex-wrap items-center gap-x-2 gap-y-1 text-[12.5px] text-[#3F4757]">
                <span className="min-w-0"><span className="font-mono font-semibold text-[#111827]">{label}</span> · you chose {x.pick || "nothing"}</span>
                <button type="button" data-ask="why" onClick={() => askMentor({ text: rowWhy(label, x.pick), task: task.id, step: s.n })} className="ml-auto inline-flex h-7 items-center gap-1.5 rounded border border-[#C7CBF5] bg-white px-2 text-[12px] font-semibold text-[#4338CA] hover:bg-[#F5F6FF] focus-ring">
                  <Icon name="chat" size={12} /> Ask the mentor why
                </button>
              </li>
            ))}
          </ul>
        )}
      </div>
    );
  }
  if (frozen && tried)
    return (
      <div data-guide="row-tries" className="rounded border border-[#FCA5A5] bg-[#FEF2F2] px-3 py-2.5 text-[13px] text-[#111827]">
        <p className="font-semibold">{wrong.length} of {Object.keys(tried.rows).length} rows {wrong.length === 1 ? "is" : "are"} still wrong. They have used {tried.n} of {ROW_TRIES} tries.</p>
        <FirstPicks rows={tried.rows} />
        <p className="mt-1 text-[12.5px] text-[#3F4757]">The right answers show here once they have finished the table.</p>
      </div>
    );
  if (frozen) return <NotChecked task={task} />;
  if (asked && untouched && !tried)
    return (
      <div data-guide="check-unchanged" role="alert" className="rounded border border-[#FDE68A] bg-[#FFFBEB] px-3 py-2.5 text-[13px] text-[#78350F]">
        <p className="font-semibold">You have not changed anything in the colleague&rsquo;s draft.</p>
        <p className="mt-0.5 text-[12.5px]">Your first try is the one that is scored. If you have read every cell against the source and none differs, check them. Otherwise go back and review.</p>
        <div className="mt-2 flex flex-wrap gap-2">
          <button type="button" onClick={() => setAsked(false)} className="h-9 rounded bg-[#111827] px-4 text-[13px] font-semibold text-white hover:brightness-110 focus-ring">Go back and review</button>
          <button type="button" onClick={check} className="h-9 rounded border border-[#D1D5DB] bg-white px-4 text-[13px] font-semibold text-[#111827] hover:bg-[#F7F8FA] focus-ring">Check as it stands</button>
        </div>
      </div>
    );
  return (
    <div className="grid gap-2.5">
    {tried && (
      <div data-guide="row-tries" role="status" className="rounded border border-[#FCA5A5] bg-[#FEF2F2] px-3 py-2.5 text-[13px] text-[#7F1D1D]">
        <p className="font-semibold">{wrong.length} of {Object.keys(tried.rows).length} rows {wrong.length === 1 ? "is" : "are"} wrong. You have {tried.left} {tried.left === 1 ? "try" : "tries"} left.</p>
        <p className="mt-0.5 text-[12.5px]">
          Wrong: <strong className="font-semibold">{wrong.map(([l]) => l).join(", ")}</strong>. Read the step&apos;s source again for {wrong.length === 1 ? "this row" : "these rows"}, or open a hint, then change {wrong.length === 1 ? "it" : "them"} in the table. The rows that are right are locked.
        </p>
        <MentorNudge id={`${task.id}-${s.n}`} />
      </div>
    )}
    <div className="flex flex-wrap items-center gap-3">
      <button
        type="button"
        data-guide="check-rows"
        disabled={!ready || busy || same}
        onClick={untouched && !tried ? () => setAsked(true) : check}
        className="h-9 rounded bg-[#111827] px-4 text-[13px] font-semibold text-white hover:brightness-110 disabled:cursor-not-allowed disabled:bg-[#E3E6EC] disabled:text-[#6B7280]"
      >
        {busy ? "Checking…" : "Check my answers"}
      </button>
      <span role={failed ? "alert" : undefined} className={`text-[12px] ${failed ? "text-[#B42318]" : "text-[#5B6474]"}`}>{failed ? failed.why : !ready ? "Opens once every row has a value." : same ? "Change a row marked wrong first." : tried ? (tried.left === 1 ? "Your last try. The answers and the reasons then show." : `Try ${tried.n + 1} of ${ROW_TRIES}.`) : `You get ${ROW_TRIES} tries. Your score counts the first.`}</span>
      {failed && failed.n >= 2 && !busy && (
        <button type="button" data-guide="record-unchecked" onClick={recordUnchecked} className="h-9 rounded border border-[#D1D5DB] bg-white px-4 text-[13px] font-semibold text-[#111827] hover:bg-[#F7F8FA] focus-ring">Record without the check</button>
      )}
    </div>
    </div>
  );
}
