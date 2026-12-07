/**
 * The desk's saved work, one store per signed-in person, shared by every useProgress on the page.
 *
 * The server's copy is the only copy (GET and PATCH /me/desk/progress). `update` changes memory and notes which
 * keys moved: nothing here serialises the document or waits for the network. Saves go one at a time, as deltas.
 * See the note at the top of progress.ts.
 */
import { api, ApiError } from "@/lib/api";
import { readOldNames } from "./old-names";
import type { Progress } from "./progress";
import { resetOldWork, SAVE_VERSION } from "./li-reset";

const PATH = "/me/desk/progress";
/** Pause after the last change before saving, and the longest a change waits while the learner keeps typing. */
const SAVE_AFTER_MS = 1000;
const SAVE_WITHIN_MS = 5000;
const RETRY_FROM_MS = 2000;
const RETRY_UP_TO_MS = 30000;
/** Below the server's MAX_DELTA_CHARS. */
const CHUNK_CHARS = 800_000;
/** A keepalive request's body must stay under 64 KB. */
const KEEPALIVE_BYTES = 60_000;

export const EMPTY: Progress = { done: {}, picks: {}, answers: {}, submitted: {}, msgs: {}, acks: {}, grids: {}, logs: {}, decisions: {} };

const OBJECT_SECTIONS = ["done", "picks", "answers", "submitted", "msgs", "acks", "grids", "logs", "decisions", "rowChecks", "labs", "hints", "guides"] as const;

export type LoadStatus = "loading" | "failed" | "ready";
export type SaveState = "saved" | "saving" | "unsaved";

/** "section\0key" → the value to set, or DROP. labCaptures, a list, is one entry with no key. */
const DROP = Symbol("drop");
const SEP = "\0";

/** The keys `next` changed from `prev`, by reference: an update touches one or two keys, and sections are copied on write. */
function changes(prev: Progress, next: Progress, into: Map<string, unknown>) {
  for (const s of OBJECT_SECTIONS) {
    const a = (prev[s] ?? {}) as Record<string, unknown>;
    const b = (next[s] ?? {}) as Record<string, unknown>;
    if (a === b) continue;
    for (const k in b) if (a[k] !== b[k]) into.set(s + SEP + k, b[k]);
    for (const k in a) if (!(k in b)) into.set(s + SEP + k, DROP);
  }
  if (prev.labCaptures !== next.labCaptures) into.set("labCaptures" + SEP, next.labCaptures ?? []);
}

/** The pending entries that fit in `limit` characters. `atLeastOne`: a single larger entry still goes, alone. */
function take(pending: Map<string, unknown>, limit: number, atLeastOne: boolean) {
  const out = new Map<string, unknown>();
  let chars = 0;
  for (const [id, v] of pending) {
    const n = id.length + (v === DROP ? 0 : JSON.stringify(v).length) + 8;
    if (chars + n > limit && !(atLeastOne && !out.size)) continue;
    out.set(id, v);
    chars += n;
  }
  return out;
}

/** What the server refuses for good, whatever is retried: a malformed or too large save (api/desk.py parse_delta). */
const PERMANENT = new Set([400, 413, 422]);

/** A NUL or a lone surrogate (pasted from a PDF or a terminal): the database cannot hold either, and it once got the whole save refused. */
const UNSAVABLE = /\u0000|[\uD800-\uDBFF](?![\uDC00-\uDFFF])|(?<![\uD800-\uDBFF])[\uDC00-\uDFFF]/g;
export function clean<T>(v: T): T {
  if (typeof v === "string") return v.replace(UNSAVABLE, "") as T;
  if (Array.isArray(v)) return v.map(clean) as T;
  if (v && typeof v === "object") return Object.fromEntries(Object.entries(v).map(([k, x]) => [k.replace(UNSAVABLE, ""), clean(x)])) as T;
  return v;
}

export function encode(entries: Map<string, unknown>, savedAt: number | undefined) {
  const set: Record<string, unknown> = {};
  const del: Record<string, string[]> = {};
  for (const [id, v] of entries) {
    const at = id.indexOf(SEP);
    const s = id.slice(0, at);
    const k = id.slice(at + 1);
    if (s === "labCaptures") set[s] = v;
    else if (v === DROP) (del[s] ??= []).push(k);
    else ((set[s] ??= {}) as Record<string, unknown>)[k] = v;
  }
  // v: the rebuilt desk's version; the server drops rebuilt-task keys from a save without it (li-reset.ts).
  const out = JSON.stringify({ set, del, savedAt, v: SAVE_VERSION });
  // JSON.stringify writes both as escapes, so a clean save is known from its text and only a dirty one is walked.
  return /\\u0000|\\ud[89a-f]/i.test(out) ? JSON.stringify({ set: clean(set), del: clean(del), savedAt, v: SAVE_VERSION }) : out;
}

/**
 * F1.2 step 3 was checked against a key with two unscorable rows until 2026-10-28, when they got
 * answers. A check saved before then still carries a "not scored" row, so that step is reopened
 * empty: its check, completion and the rows it fills (column D, rows 2 onward; row 1 is step 2's).
 * ponytail: one hard-coded step; remove once testers have reloaded.
 */
function resetStaleRowChecks(p: Progress): Progress {
  const id = "F1.2-3";
  const chk = p.rowChecks?.[id];
  if (!chk || !Object.values(chk.rows).some((r) => r.correct === null)) return p;
  const rowChecks = { ...p.rowChecks };
  const done = { ...p.done };
  const logs = { ...p.logs };
  delete rowChecks[id];
  delete done[id];
  delete logs[id];
  const grids = Object.fromEntries(
    Object.entries(p.grids).map(([k, cells]) => [
      k,
      k.startsWith("F1.2|") ? Object.fromEntries(Object.entries(cells).filter(([c]) => !/^[1-9]\d*,3$/.test(c))) : cells,
    ]),
  );
  return { ...p, rowChecks, done, logs, grids };
}

/** After the access end the desk is read-only (the server refuses writes with a 403): edits are ignored here instead of failing on each save. Set by components/app/access-banner.tsx. */
export const access = { readOnly: false };

const localKey = (who: string) => `grc101.desk.v7.${who}`;

/**
 * What the server itself recorded complete (GET /me/record, built on its step_results rows, never on this document).
 * `stepsCompleted` (steps_completed) lists the step ids the server recorded and decides which steps are done. An older
 * backend without it: a task's steps are its first `stepsDone` steps this document marks done, which is the server's set
 * wherever its step order held.
 */
export interface ServerRecord {
  tasks: { taskId: string; submittedAt: string | null; stepsDone: number }[];
  labs?: { id: string; complete: boolean; doneAt: string | null }[];
  stepsCompleted?: string[];
}

const stepNo = (k: string) => Number(k.slice(k.lastIndexOf("-") + 1));

/** The document with what grants anything (steps done, tasks submitted, Tech Labs complete) taken from the server's record. */
export function withServerRecord(p: Progress, r: ServerRecord): Progress {
  // ponytail: a body that is not a record (a mocked backend's catch-all) leaves the document as it is. Display only: what
  // grants anything (certificate, CV, released scores) is built on the server from its own rows, whatever this shows.
  if (!Array.isArray(r?.tasks)) return p;
  let done: Record<string, boolean> = {};
  if (r.stepsCompleted) done = Object.fromEntries(r.stepsCompleted.map((k) => [k, true]));
  else {
    // ponytail: count fallback for a backend from before steps_completed; delete once every deploy sends it.
    const left = new Map(r.tasks.map((t) => [t.taskId, t.stepsDone]));
    for (const k of Object.keys(p.done).filter((k) => p.done[k]).sort((a, b) => stepNo(a) - stepNo(b))) {
      const t = k.slice(0, k.lastIndexOf("-"));
      const n = left.get(t) ?? 0;
      if (n <= 0) continue;
      done[k] = true;
      left.set(t, n - 1);
    }
  }
  const submitted = Object.fromEntries(r.tasks.filter((t) => t.submittedAt).map((t) => [t.taskId, t.submittedAt!]));
  const labs = { ...p.labs };
  for (const l of r.labs ?? []) {
    const at = l.complete ? (l.doneAt ?? new Date(0).toISOString()) : undefined;
    if (labs[l.id] || at) labs[l.id] = { ...(labs[l.id] ?? { parts: {} }), done: at };
  }
  return { ...p, done, submitted, labs };
}

type Claim = "step" | "task" | "lab";
/** A claim set (`on`) or taken back in the document's own terms. */
function claim(p: Progress, kind: Claim, key: string, on: boolean, at: string): Progress {
  const put = <T,>(o: Record<string, T>, v: T) => {
    const c = { ...o };
    if (on) c[key] = v;
    else delete c[key];
    return c;
  };
  if (kind === "step") return { ...p, done: put(p.done, true) };
  if (kind === "task") return { ...p, submitted: put(p.submitted, at) };
  return { ...p, labs: { ...p.labs, [key]: { ...(p.labs?.[key] ?? { parts: {} }), done: on ? at : undefined } } };
}

export class ProgressStore {
  progress: Progress = EMPTY;
  status: LoadStatus = "loading";
  saveState: SaveState = "saved";
  /** Keys the server refused for good and the queue gave up on ("section\0key"), told to the learner once (useDroppedSaves). */
  dropped: string[] = [];
  /** Why the server last refused a completion (POST /me/desk/complete 409), told to the learner once (useRefusal). */
  refusal: string | null = null;

  private loading = false;
  private listeners = new Set<() => void>();
  private pending = new Map<string, unknown>();
  private sending = false;
  private failures = 0;
  private timer: ReturnType<typeof setTimeout> | null = null;
  private firstQueued = 0;

  constructor(private who: string) {}

  subscribe = (cb: () => void) => {
    this.listeners.add(cb);
    if (this.status !== "ready") void this.load();
    return () => void this.listeners.delete(cb);
  };

  private emit() {
    for (const l of [...this.listeners]) l();
  }

  private setSaveState(s: SaveState) {
    if (s === this.saveState) return;
    this.saveState = s;
    this.emit();
  }

  /** Opening: /app/desk?reset=1 empties this person's desk; otherwise the server's copy, after any one-time move up. */
  load = async () => {
    if (this.loading || this.status === "ready" || !this.who) return;
    this.loading = true;
    this.status = "loading";
    this.emit();
    try {
      const url = new URL(location.href);
      if (url.pathname.endsWith("/app/desk") && url.searchParams.has("reset")) {
        // Dated now, and sent whole: it replaces what the server holds. The address is cleaned so a reload cannot wipe again.
        const empty = { ...EMPTY, savedAt: Date.now() };
        await api.put(PATH, { data: JSON.stringify(empty) });
        this.forgetLocal();
        url.searchParams.delete("reset");
        history.replaceState(null, "", url);
        this.progress = empty;
      } else {
        const r = await api.get<{ data?: string | null }>(PATH, { init: { signal: AbortSignal.timeout(30_000) } }); // a stall = "did not load, try again"
        // Work saved under the group's old name is read as the new one, here and nowhere else (old-names.ts).
        const server = r?.data ? ({ ...EMPTY, ...readOldNames(JSON.parse(r.data)) } as Progress) : null;
        this.progress = await this.moveUp(server);
      }
      // Done, submitted and complete are the server's word, not this document's (it is the draft of the inputs only).
      this.progress = withServerRecord(this.progress, await api.get<ServerRecord>("/me/record"));
      this.status = "ready";
      // Work saved on the old content of F1.2 … T12.2 is put aside, and the work is marked as the rebuilt programme's
      // (li-reset.ts); the change goes up as an ordinary save.
      const fixed = resetOldWork(resetStaleRowChecks(this.progress));
      if (fixed !== this.progress) this.update(() => fixed);
    } catch {
      this.status = "failed"; // the desk shows Try again: nothing is ever saved over a copy we could not read
    }
    this.loading = false;
    this.emit();
  };

  /**
   * One time only: a browser that still holds a copy from before the move to the database, newer than the
   * server's, sends it up whole. A failed send keeps the copy for the next try.
   */
  private async moveUp(server: Progress | null): Promise<Progress> {
    let local: Progress | null = null;
    try {
      const raw = localStorage.getItem(localKey(this.who));
      if (raw) local = { ...EMPTY, ...readOldNames(JSON.parse(raw)) } as Progress;
    } catch {
      /* blocked storage or a broken copy: nothing to move */
    }
    if (local && (!server || (local.savedAt ?? 0) > (server.savedAt ?? 0))) {
      await api.put(PATH, { data: JSON.stringify(local) });
      this.forgetLocal();
      return local;
    }
    this.forgetLocal();
    return server ?? EMPTY;
  }

  private forgetLocal() {
    try {
      for (const v of ["", "v2.", "v3.", "v4.", "v5.", "v6.", "v7."]) localStorage.removeItem(`grc101.desk.${v}${this.who}`);
    } catch {
      /* blocked storage: nothing was there to read either */
    }
  }

  /** ponytail: dropped before the load. Only the desk writes, and it mounts once the load is done. */
  update = (fn: (p: Progress) => Progress) => {
    if (this.status !== "ready" || access.readOnly) return;
    const prev = this.progress;
    const next = fn(prev);
    if (next === prev) return;
    const before = this.pending.size;
    changes(prev, next, this.pending);
    this.progress = { ...next, savedAt: Date.now() };
    if (!this.pending.size && !before) return this.emit();
    if (!this.firstQueued) this.firstQueued = this.progress.savedAt!;
    if (!this.failures) this.schedule(Math.min(SAVE_AFTER_MS, Math.max(0, this.firstQueued + SAVE_WITHIN_MS - Date.now())));
    if (this.saveState === "saved") this.saveState = "saving";
    this.emit();
  };

  private schedule(ms: number) {
    if (this.timer) clearTimeout(this.timer);
    this.timer = setTimeout(() => {
      this.timer = null;
      void this.send(false);
    }, ms);
  }

  /** One request at a time; what queues behind it goes next, together. A delta is repeatable, so a retry is safe. */
  private async send(closing: boolean) {
    if ((this.sending && !closing) || !this.pending.size) return;
    const entries = closing ? take(this.pending, KEEPALIVE_BYTES - 10_000, false) : take(this.pending, CHUNK_CHARS, true);
    if (!entries.size) return;
    for (const id of entries.keys()) this.pending.delete(id);
    const data = encode(entries, this.progress.savedAt);
    // keepalive on every small save, so one in the air when the tab closes still lands.
    const keepalive = data.length < KEEPALIVE_BYTES && new TextEncoder().encode(JSON.stringify({ data })).length < KEEPALIVE_BYTES;
    if (!closing) this.sending = true;
    this.firstQueued = 0;
    try {
      await api.patch(PATH, { data }, { init: { keepalive } });
      this.failures = 0;
    } catch (e) {
      // A refusal no retry can change would be sent again for ever, with every later save bundled behind it: find the keys
      // it is about and set those aside, and the rest go on. Anything else (offline, 5xx, 429) is retried as before.
      const transient = e instanceof ApiError && PERMANENT.has(e.status) ? await this.isolate(entries) : true;
      if (transient) {
        for (const [id, v] of entries) if (!this.pending.has(id)) this.pending.set(id, v); // a newer value stays
        this.failures++;
        this.setSaveState("unsaved");
      } else this.failures = 0;
    }
    if (!closing) this.sending = false;
    if (!this.pending.size) {
      if (!this.sending) this.setSaveState("saved");
    } else if (this.failures) {
      this.schedule(Math.min(RETRY_FROM_MS * 2 ** (this.failures - 1), RETRY_UP_TO_MS));
    } else if (!closing) {
      this.schedule(SAVE_AFTER_MS);
    }
  }

  /** Each key of a refused save on its own: a key refused again is dropped and named, the rest are saved. True if one failed for another reason (it is put back). */
  private async isolate(entries: Map<string, unknown>) {
    let transient = false;
    for (const [id, v] of entries) {
      try {
        if (entries.size === 1) throw new ApiError(422, "refused");
        await api.patch(PATH, { data: encode(new Map([[id, v]]), this.progress.savedAt) });
      } catch (e) {
        if (e instanceof ApiError && PERMANENT.has(e.status)) {
          if (!this.dropped.includes(id)) this.dropped = [...this.dropped, id];
          this.emit();
        } else {
          transient = true;
          if (!this.pending.has(id)) this.pending.set(id, v);
        }
      }
    }
    return transient;
  }

  /**
   * The learner marks a step complete, hands a task in or finishes a Tech Lab: shown at once, then asked of the server
   * (POST /me/desk/complete), which records it only where its own records allow. A refusal takes the mark back and says
   * why. It leaves in order with the desk's checks (lib/api.ts inDeskOrder): after the check the learner just made, and
   * before the next step's, which the server would otherwise refuse as out of order. A
   * failure that is not a refusal (offline, 5xx, a backend without the endpoint) keeps the mark: the save carries the
   * claim, and the server records it from there under the same rules (step_results.reconcile), or the next load drops it.
   */
  complete = (kind: Claim, key: string) => {
    if (this.status !== "ready" || access.readOnly) return;
    const at = new Date().toISOString();
    this.update((p) => claim(p, kind, key, true, at));
    void api.post("/me/desk/complete", { kind, key }).catch((e) => {
      if (!(e instanceof ApiError) || (e.status !== 409 && e.status !== 422)) return;
      this.update((p) => claim(p, kind, key, false, at));
      this.refusal = `${kind === "task" ? `${key} was not handed in` : kind === "lab" ? "The Tech Lab was not marked complete" : `Step ${stepNo(key)} of ${key.slice(0, key.lastIndexOf("-"))} was not marked complete`}: ${e.message.replace(/\.?$/, ".")}`;
      this.emit();
    });
  };

  dismissRefusal = () => {
    this.refusal = null;
    this.emit();
  };

  dismissDropped = () => {
    this.dropped = [];
    this.emit();
  };

  /** The tab is hiding or closing, the connection is back, or the learner is signing out: send now. */
  flush(closing: boolean) {
    if (this.timer) clearTimeout(this.timer);
    this.timer = null;
    void this.send(closing);
    // ponytail: what does not fit one keepalive body waits here; if the tab really closes, that part is lost.
    if (this.pending.size) this.schedule(this.failures ? RETRY_FROM_MS : SAVE_AFTER_MS);
  }

  get unsaved() {
    return this.pending.size > 0 || this.sending;
  }
}

const stores = new Map<string, ProgressStore>();

export function storeFor(who: string): ProgressStore {
  let s = stores.get(who);
  if (!s) stores.set(who, (s = new ProgressStore(who)));
  if (stores.size === 1 && typeof window !== "undefined") listen();
  return s;
}

/** Before the token goes (sign-out) or the page does. */
export const flushProgress = (closing = true) => stores.forEach((s) => s.flush(closing));

function listen() {
  addEventListener("pagehide", () => flushProgress());
  document.addEventListener("visibilitychange", () => {
    if (document.visibilityState === "hidden") flushProgress();
  });
  addEventListener("online", () => flushProgress(false));
  // There is no copy in the browser any more, so unsaved work that cannot leave would die with the tab.
  addEventListener("beforeunload", (e) => {
    if ([...stores.values()].some((s) => s.saveState === "unsaved")) e.preventDefault();
  });
}
