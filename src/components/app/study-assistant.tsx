"use client";

import { useEffect, useRef, useState } from "react";
import { usePathname } from "next/navigation";
import { Icon } from "@/components/ui/icon";
import { ApiError } from "@/lib/api";
import { MachineNote } from "./machine-note";
import { ReportProblem } from "./feedback-widget";
import { useAuth } from "@/components/auth/auth-provider";
import { loadDesk, type Desk } from "@/lib/desk/model";
import { stepKey, useProgress } from "@/lib/desk/progress";
import { mentorAsk, mentorNudge, sheetFocus, studyFocus, useDeskOpener, useOpenLab, useWhere } from "@/lib/desk/where";
import { sourceTarget } from "@/lib/desk/mentor-help";
import { nextTask } from "@/lib/desk-plan";
import { FAQ } from "@/lib/mentor-faq";
import { askTutor, chatTitle, deleteChat, FOLLOW_UPS, getChat, listChats, readingFor, saveChat, starters, tutorUsage, type ChatMsg, type ChatSummary, type TutorUsage } from "@/lib/tutor";

/**
 * The AI mentor: the one corner button on every signed-in page, opening a panel beside the work with two tabs —
 * "Ask mentor" (the chat) and "Common questions" (lib/mentor-faq.ts) — and Report a problem inside it.
 *
 * It is software, and says so: every answer wears the machine-note tag and the avatar is drawn, not a face. What it
 * may say about a step is decided on the server (teach before the step is done, the full answer after; closed while a
 * knowledge check or exam is open). A step is only read once the learner chooses "Ask about this step" (owner,
 * 27 Nov 2026: start simple, offer the step, never attach it unasked).
 *
 * On a desktop it docks on the right and the page makes room for it (`--ask-w`, read by AppShell and the desk's step
 * window), so it never covers a step's controls; on a phone it is a full-screen sheet.
 * Conversations are kept on the server, the latest three per learner (api/tutor_chats.py; owner, 30 Nov 2026): the
 * panel opens on that list with "New conversation" on top, so nobody is kept in one endless chat. No streaming: the
 * model answers in a few seconds, shown with a typing indicator.
 */
type Msg = ChatMsg;
type View = "chats" | "ask" | "faq" | "report";
const MIN_W = 360, MAX_W = 640;
const newId = (): string => crypto.randomUUID();
const when = (iso: string) => {
  const d = new Date(iso), now = new Date();
  const t = d.toLocaleTimeString("en-GB", { hour: "2-digit", minute: "2-digit" });
  if (d.toDateString() === now.toDateString()) return `Today ${t}`;
  if (d.toDateString() === new Date(now.getTime() - 86_400_000).toDateString()) return `Yesterday ${t}`;
  return `${d.toLocaleDateString("en-GB", { day: "2-digit", month: "short" })} ${t}`;
};

// Places already nudged this visit: one nudge each, however many more wrong tries follow.
const nudged = new Set<string>();

export function StudyAssistant({ placement = "bottom-5 right-5" }: { placement?: string }) {
  const [open, setOpen] = useState(false);
  // The desk says where the learner looks stuck (lib/desk/where.ts MentorNudge). Spent when the panel opens or the
  // place clears. The button is never opened for them.
  const stuck = mentorNudge.use();
  const nudge = !!stuck && !nudged.has(stuck);
  useEffect(() => () => { if (stuck) nudged.add(stuck); }, [stuck]);
  useEffect(() => { if (open && stuck) nudged.add(stuck); }, [open, stuck]);
  // "Ask the mentor why" beside a check missed twice (lib/desk/where.ts askMentor): opens the panel, which takes the ask.
  useEffect(() => mentorAsk.sub(() => { if (mentorAsk.get()) setOpen(true); }), []);
  return (
    <>
      {!open && (
        <div className={`fixed ${placement} z-[72] print:hidden`}>
          <button
            onClick={() => setOpen(true)}
            aria-label={nudge ? "Stuck on this one? Ask your AI mentor" : "Ask your AI mentor, or report a problem"}
            title={nudge ? "Stuck on this one? Ask your AI mentor" : "Ask your AI mentor, or report a problem"}
            data-ask="open"
            data-nudge={nudge || undefined}
            className="focus-ring relative flex h-12 items-center gap-2 rounded-full bg-white pl-2 pr-4 text-[13.5px] font-semibold tracking-tight text-slate-900 shadow-[0_10px_30px_-10px_rgba(15,23,42,0.45)] ring-1 ring-slate-300 transition-[background-color,transform] hover:bg-slate-50 active:scale-[0.97]"
          >
            <MentorAvatar size={32} ring={false} />
            <span>Ask your mentor</span>
            {nudge && (
              <>
                <span aria-hidden className="pointer-events-none absolute inset-0 rounded-full ring-2 ring-violet-500 opacity-0 motion-safe:animate-[mentorNudge_1.2s_cubic-bezier(0.23,1,0.32,1)_3]" />
                {/* On a phone the desk tucks half the button off the right edge (app-shell.tsx), so the dot sits on the left there. */}
                <span aria-hidden className="absolute -right-0.5 -top-0.5 h-3 w-3 rounded-full bg-violet-600 ring-2 ring-white max-sm:-left-0.5 max-sm:right-auto" />
              </>
            )}
          </button>
        </div>
      )}
      {open && <Panel onClose={() => setOpen(false)} />}
    </>
  );
}

function Panel({ onClose }: { onClose: () => void }) {
  const { user } = useAuth();
  const pathname = usePathname();
  const where = useWhere();
  // The Tech Lab whose console is open, so "question 2" is read against that lab (backend tutor.py).
  const openLab = useOpenLab();
  const { progress } = useProgress(user?.email ?? "");
  const [desk, setDesk] = useState<Desk | null>(null);
  useEffect(() => { loadDesk().then(setDesk, () => setDesk(null)); }, []);

  // Opens on the learner's conversations (latest three) with "New conversation" on top; straight to a new one when
  // there are none yet.
  const [view, setView] = useState<View>("chats");
  const [chats, setChats] = useState<ChatSummary[] | null>(null);
  const [chatId, setChatId] = useState<string | null>(null);
  const [msgs, setMsgs] = useState<Msg[]>([]);
  const [text, setText] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [usage, setUsage] = useState<TutorUsage | null>(null);
  const [copied, setCopied] = useState(-1);
  // The step the learner chose to ask about. Nothing is read until they choose; opening another step un-chooses it.
  const [pinned, setPinned] = useState<string | null>(null);
  // A step pinned by "Ask the mentor why": held until Clear, whatever the desk has open.
  const [fixedAt, setFixedAt] = useState<{ task: string; step: number } | null>(null);
  const opener = useDeskOpener();
  const [width, setWidth] = useState(420);
  const box = useRef<HTMLTextAreaElement>(null);
  const end = useRef<HTMLDivElement>(null);

  // The step on offer: the one open on the desk, else the first step not yet done of the next task.
  const next = (() => {
    const id = desk ? nextTask(desk, progress) : null;
    const n = id ? desk!.tasks[id].steps.find((s) => !progress.done[stepKey(id, s.n)])?.n : undefined;
    return id && n ? { task: id, step: n } : null;
  })();
  const isOpenStep = !!where?.step;
  const at = isOpenStep ? where : next;
  const key = at ? stepKey(at.task, at.step) : "";
  const step = fixedAt ?? (at && pinned === key ? at : null);
  const done = !!step && (!!progress.done[stepKey(step.task, step.step)] || !!progress.submitted[step.task]);

  useEffect(() => { tutorUsage().then(setUsage, () => {}); }, []);
  useEffect(() => {
    const none = () => setView((v) => (v === "chats" ? "ask" : v));
    listChats().then((c) => { setChats(c); if (!c.length) none(); }, () => { setChats([]); none(); });
  }, []);
  useEffect(() => { if (view === "ask") box.current?.focus(); }, [view]);
  useEffect(() => { end.current?.scrollIntoView({ block: "end" }); }, [msgs, busy]);
  useEffect(() => {
    // Escape closes the reference sheet first when a source opened one over the desk (viewer.tsx), not the panel too.
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && !document.querySelector("[data-ref-sheet]") && onClose();
    document.addEventListener("keydown", onKey);
    return () => document.removeEventListener("keydown", onKey);
  }, [onClose]);
  // The page makes room on a desktop (AppShell, the desk's step window); a phone gets the full-screen sheet.
  useEffect(() => {
    const root = document.documentElement;
    const set = () => (window.innerWidth >= 1024 ? root.style.setProperty("--ask-w", `${width}px`) : root.style.removeProperty("--ask-w"));
    set();
    window.addEventListener("resize", set);
    return () => { window.removeEventListener("resize", set); root.style.removeProperty("--ask-w"); };
  }, [width]);

  const send = async (q: string) => {
    q = q.trim();
    if (!q || busy) return;
    setView("ask");
    const history = msgs.slice(-6).map((m) => ({ role: m.role, text: m.text.slice(0, 3500) }));
    const mine: Msg[] = [...msgs, { role: "learner", text: q }];
    setMsgs(mine);
    setText("");
    setError("");
    setBusy(true);
    try {
      // What the desk shows for the pinned step and the server does not hold: the finding question on screen and the
      // register's names (lib/desk/where.ts). Never sent for a step that is not pinned.
      const sf = step ? studyFocus.get() : null;
      const sh = step ? sheetFocus.get() : null;
      const stuck = sf && sf.task === step?.task && sf.step === step.step ? { promptId: sf.prompt.id, prompt: sf.prompt.ask.slice(0, 400), hint: sf.prompt.hint.slice(0, 400), cell: sf.cell?.slice(0, 200) } : undefined;
      const sheet = sh && sh.task === step?.task && sh.step === step.step ? { code: sh.code, cols: sh.cols, rows: sh.rows } : undefined;
      const r = await askTutor({ question: q.slice(0, 600), task: step?.task, step: step?.step, page: pathname, lab: openLab ?? undefined, history, stuck, sheet });
      const all: Msg[] = [...mine, { role: "assistant", text: r.answer, sources: r.sources, mode: r.mode, reason: r.reason, steps: r.steps, ...(r.labs?.length ? { labs: r.labs } : {}) }];
      setMsgs(all);
      const id = chatId ?? newId();
      setChatId(id);
      // Kept on the server; the list holds the latest three, as the server does.
      saveChat(id, chatTitle(all), all).then((c) => setChats((l) => [c, ...(l ?? []).filter((x) => x.id !== c.id)].slice(0, 3)), () => {});
      setUsage(r.usage);
    } catch (e) {
      setMsgs(msgs);
      setText(q);
      setError(e instanceof ApiError && e.status === 429 ? "You have asked a lot in the last hour. Take a short break, then ask again." : e instanceof Error && e.message ? e.message : "The AI mentor did not answer. Please try again.");
    } finally {
      setBusy(false);
      box.current?.focus();
    }
  };

  const drag = (e: React.PointerEvent) => {
    const el = e.currentTarget as HTMLElement;
    const zoom = el.getBoundingClientRect().height / el.offsetHeight || 1; // the app is scaled with CSS zoom
    const x0 = e.clientX, w0 = width;
    const move = (ev: PointerEvent) => setWidth(Math.max(MIN_W, Math.min(MAX_W, w0 + (x0 - ev.clientX) / zoom)));
    const up = () => { window.removeEventListener("pointermove", move); window.removeEventListener("pointerup", up); };
    window.addEventListener("pointermove", move);
    window.addEventListener("pointerup", up);
  };

  const last = msgs.length - 1;
  const left = usage ? usage.allowance - usage.used : null;
  const newChat = () => { setChatId(null); setMsgs([]); setError(""); setView("ask"); setTimeout(() => box.current?.focus(), 0); };
  // "Ask the mentor why": a new conversation, the step pinned, the question filled in for the learner to send.
  // Taken from the store when it changes, and once on opening (the ask that opened the panel).
  useEffect(() => {
    const take = () => {
      const ask = mentorAsk.get();
      if (!ask) return;
      mentorAsk.set(null);
      setChatId(null);
      setMsgs([]);
      setError("");
      setView("ask");
      setFixedAt(ask.task && ask.step ? { task: ask.task, step: ask.step } : null);
      if (!ask.task) setPinned(null);
      setText(ask.text);
      setTimeout(() => box.current?.focus(), 0);
    };
    queueMicrotask(take);
    return mentorAsk.sub(take);
  }, []);
  const openChat = (id: string) => {
    setError("");
    getChat(id).then((c) => { setChatId(c.id); setMsgs(c.messages); setView("ask"); }, () => setError("That conversation could not be opened. Please try again."));
  };
  const removeChat = (id: string) => {
    setChats((l) => (l ?? []).filter((x) => x.id !== id));
    if (id === chatId) { setChatId(null); setMsgs([]); }
    deleteChat(id).catch(() => {});
  };
  const label = at ? `${at.task} step ${at.step}` : "";

  return (
    <aside
      role="complementary"
      aria-label="AI mentor"
      data-ask="panel"
      style={{ ["--w" as string]: `${width}px` }}
      className="fixed inset-0 z-[80] flex flex-col overflow-hidden bg-[#ECEEFB] print:hidden lg:inset-y-0 lg:left-auto lg:right-0 lg:z-[62] lg:w-[var(--w)] lg:border-l lg:border-[#1E1B4B]/30 lg:shadow-[-20px_0_48px_-28px_rgba(30,27,75,0.55)]"
    >
      <div onPointerDown={drag} role="separator" aria-orientation="vertical" aria-label="Resize the AI mentor" className="absolute inset-y-0 left-0 z-10 hidden w-1.5 cursor-col-resize transition-colors hover:bg-violet-400/60 lg:block" />

      {/* Header: who you are talking to, and the two tabs */}
      <header className="shrink-0 bg-[radial-gradient(120%_140%_at_0%_0%,#3B3486_0%,#1E1B4B_55%,#17153B_100%)] text-white">
        <div className="flex items-center gap-3 px-4 pb-3 pt-3.5">
          <MentorAvatar size={42} />
          <div className="min-w-0 flex-1">
            <h2 className="flex items-center gap-1.5 text-[15.5px] font-semibold tracking-tight text-white">
              AI mentor
              <span className="rounded-full bg-white/10 px-1.5 py-px text-[10px] font-semibold uppercase tracking-[0.08em] text-[#C7D2FE] ring-1 ring-white/20">AI</span>
            </h2>
            <p className="truncate text-[12px] text-[#C7D2FE]">Help with the programme, ISO 27001 and GRC</p>
          </div>
          {view === "ask" && !!chats?.length && (
            <button onClick={() => setView("chats")} data-ask="chats-open" aria-label="Your conversations" title="Your conversations" className="focus-ring flex h-8 w-8 items-center justify-center rounded-lg bg-white/10 text-white ring-1 ring-white/20 transition-colors hover:bg-white/20">
              <Icon name="history" size={15} />
            </button>
          )}
          {view === "ask" && msgs.length > 0 && (
            <button onClick={newChat} data-ask="new" aria-label="New conversation" title="New conversation" className="focus-ring flex h-8 w-8 items-center justify-center rounded-lg bg-white/10 text-white ring-1 ring-white/20 transition-colors hover:bg-white/20">
              <Icon name="plus" size={15} />
            </button>
          )}
          <button onClick={onClose} aria-label="Close the AI mentor" className="focus-ring flex h-8 w-8 shrink-0 items-center justify-center rounded-lg text-[#C7D2FE] transition-colors hover:bg-white/10 hover:text-white">
            <Icon name="x" size={16} />
          </button>
        </div>
        {view !== "report" ? (
          <div role="tablist" aria-label="AI mentor" className="mx-4 mb-3.5 grid grid-cols-2 gap-1 rounded-xl bg-black/20 p-1 ring-1 ring-white/10">
            {([["ask", "Ask mentor", "chat"], ["faq", "Common questions", "help"]] as const).map(([v, t, ic]) => (
              <button
                key={v}
                role="tab"
                aria-selected={view === v || (v === "ask" && view === "chats")}
                onClick={() => setView(v === "ask" && chatId === null && msgs.length === 0 && !!chats?.length ? "chats" : v)}
                className={`focus-ring flex h-8 items-center justify-center gap-1.5 rounded-lg text-[12.5px] font-semibold transition-colors ${view === v || (v === "ask" && view === "chats") ? "bg-white text-[#1E1B4B] shadow-[0_2px_8px_rgba(0,0,0,0.25)]" : "text-[#C7D2FE] hover:bg-white/10 hover:text-white"}`}
              >
                <Icon name={ic} size={14} />
                {t}
              </button>
            ))}
          </div>
        ) : (
          <div className="mx-4 mb-3.5 flex items-center gap-2">
            <button onClick={() => setView("ask")} className="focus-ring flex h-8 items-center gap-1 rounded-lg px-2 text-[12.5px] font-medium text-[#C7D2FE] hover:bg-white/10 hover:text-white">
              <Icon name="arrowLeft" size={14} /> Back
            </button>
            <span className="text-[13px] font-semibold text-white">Report a problem</span>
          </div>
        )}
      </header>

      {view === "report" && (
        <div className="min-h-0 flex-1 overflow-y-auto px-4 py-4">
          <div className="rounded-2xl bg-white p-4 ring-1 ring-slate-200">
            <p className="mb-3 text-[12.5px] leading-snug text-slate-600">For something broken or missing on the desk, or when you cannot go on. Questions about the work are quicker to ask the mentor.</p>
            <ReportProblem />
          </div>
        </div>
      )}

      {/* Nothing until the list has loaded: with no conversations the panel goes straight to a new one, without
          flashing the list page first. */}
      {view === "chats" && chats !== null && (
        <div role="tabpanel" aria-label="Your conversations" data-ask="chats" className="min-h-0 flex-1 overflow-y-auto px-4 py-4">
          <button onClick={newChat} data-ask="chats-new" className="focus-ring flex w-full items-center gap-3 rounded-2xl bg-[#1E1B4B] px-4 py-3.5 text-left text-white shadow-[0_10px_24px_-14px_rgba(30,27,75,0.8)] transition-transform hover:brightness-110 active:scale-[0.99]">
            <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-white/10 ring-1 ring-white/20"><Icon name="plus" size={16} /></span>
            <span className="min-w-0 flex-1">
              <span className="block text-[14px] font-semibold">New conversation</span>
              <span className="block text-[12px] text-[#C7D2FE]">Start fresh on a new question</span>
            </span>
          </button>
          <p className="mb-2 mt-5 text-[10.5px] font-semibold uppercase tracking-[0.1em] text-[#4B4F7A]">Recent conversations</p>
          {chats === null ? (
            <p className="px-1 text-[13px] text-slate-500">Loading…</p>
          ) : (
            <ul className="overflow-hidden rounded-2xl bg-white ring-1 ring-slate-200">
              {chats.map((c, i) => (
                <li key={c.id} data-ask="chat" className={`flex items-center ${i ? "border-t border-slate-100" : ""}`}>
                  <button onClick={() => openChat(c.id)} className="focus-ring flex min-w-0 flex-1 items-center gap-3 px-4 py-3 text-left hover:bg-slate-50">
                    <Icon name="chat" size={15} className="shrink-0 text-slate-400" />
                    <span className="min-w-0 flex-1">
                      <span className="block truncate text-[13.5px] font-medium text-slate-900" title={c.title}>{c.title}</span>
                      <span className="block text-[12px] text-slate-500">{when(c.updatedAt)} · {c.count} {c.count === 1 ? "message" : "messages"}</span>
                    </span>
                    <Icon name="chevronRight" size={15} className="shrink-0 text-slate-400" />
                  </button>
                  <button onClick={() => removeChat(c.id)} aria-label={`Delete the conversation: ${c.title}`} title="Delete" className="focus-ring mr-2 flex h-8 w-8 shrink-0 items-center justify-center rounded-lg text-slate-400 hover:bg-slate-100 hover:text-slate-700">
                    <Icon name="trash" size={14} />
                  </button>
                </li>
              ))}
            </ul>
          )}
          <p className="mt-3 flex items-start gap-1.5 px-1 text-[11.5px] leading-snug text-slate-500">
            <Icon name="info" size={13} className="mt-px shrink-0" />
            Your three most recent conversations are kept. Starting a fourth removes the oldest.
          </p>
          {error && <p role="alert" className="mt-3 px-1 text-[12.5px] text-red-700">{error}</p>}
        </div>
      )}

      {view === "faq" && (
        <div role="tabpanel" aria-label="Common questions" className="min-h-0 flex-1 overflow-y-auto px-4 py-4">
          <ul data-ask="faq" className="overflow-hidden rounded-2xl bg-white ring-1 ring-slate-200">
            {FAQ.map((f, i) => (
              <li key={f.q} className={i ? "border-t border-slate-100" : ""}>
                <details className="group">
                  <summary className="focus-ring flex cursor-pointer list-none items-center gap-3 px-4 py-3 text-[13.5px] font-medium text-slate-900 hover:bg-slate-50 [&::-webkit-details-marker]:hidden">
                    <span className="flex-1">{f.q}</span>
                    <Icon name="chevronDown" size={15} className="shrink-0 text-slate-400 transition-transform group-open:rotate-180" />
                  </summary>
                  <p className="px-4 pb-3.5 text-[13px] leading-relaxed text-slate-600">{f.a}</p>
                </details>
              </li>
            ))}
          </ul>
          <div className="mt-4 rounded-2xl bg-white p-4 ring-1 ring-slate-200">
            <p className="text-[13px] font-semibold text-slate-900">Not here?</p>
            <p className="mt-0.5 text-[12.5px] text-slate-600">Ask the mentor anything about the work, or tell the programme office something is wrong.</p>
            <div className="mt-3 flex flex-wrap gap-2">
              <button onClick={() => setView("ask")} className="focus-ring inline-flex h-9 items-center gap-1.5 rounded-lg bg-slate-900 px-3 text-[12.5px] font-semibold text-white hover:bg-slate-700">
                <Icon name="chat" size={14} /> Ask mentor
              </button>
              <button onClick={() => setView("report")} className="focus-ring inline-flex h-9 items-center gap-1.5 rounded-lg bg-white px-3 text-[12.5px] font-semibold text-slate-700 ring-1 ring-slate-300 hover:bg-slate-50">
                <Icon name="flag" size={14} /> Report a problem
              </button>
            </div>
          </div>
        </div>
      )}

      {view === "ask" && (
        <>
          {/* Shown only after the learner chose a step: what is read, and what the mentor may say about it */}
          {step && (
            <section data-ask="context" aria-label="The step the mentor is reading" className="mx-4 mt-3 flex items-center gap-3 rounded-xl bg-white px-3 py-2.5 ring-1 ring-[#1E1B4B]/10">
              <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-slate-50 text-slate-600 ring-1 ring-slate-200">
                <Icon name={done ? "checkCircle" : "lightbulb"} size={15} />
              </span>
              <div className="min-w-0 flex-1">
                <p className="text-[10.5px] font-semibold uppercase tracking-[0.1em] text-slate-500">Reading with you · {done ? "Explaining" : "Teaching"}</p>
                <p className="truncate text-[13px] font-medium text-slate-900" title={readingFor(step.task, step.step, done)}>
                  {step.task} · step {step.step}
                  <span className="font-normal text-slate-500"> · {done ? "done, so you get the full answer" : progress.rowChecks?.[stepKey(step.task, step.step)] ? "your checked rows explained, hints for the rest" : "hints and reasoning, no answers yet"}</span>
                </p>
              </div>
              <button onClick={() => { setPinned(null); setFixedAt(null); }} className="focus-ring shrink-0 rounded-md px-2 py-1 text-[12px] font-medium text-slate-500 hover:bg-slate-100 hover:text-slate-900" aria-label={`Stop reading ${step.task} step ${step.step}`}>
                Clear
              </button>
            </section>
          )}

          <div role="tabpanel" aria-live="polite" aria-label="Conversation" className="min-h-0 flex-1 overflow-y-auto px-4 py-5">
            {msgs.length === 0 && !busy ? (
              <div data-ask="empty" className="mx-auto max-w-[440px]">
                <div className="flex flex-col items-center text-center">
                  <MentorAvatar size={64} />
                  <p className="mt-3 text-[17px] font-semibold tracking-tight text-slate-900">Hi{user?.firstName ? `, ${user.firstName}` : ""}. How can I help?</p>
                  <p className="mt-1 max-w-[320px] text-[13px] leading-snug text-slate-500">Ask about ISO/IEC 27001, GRC work or the programme. No question is too small.</p>
                </div>
                <p className="mb-2 mt-6 text-[10.5px] font-semibold uppercase tracking-[0.1em] text-[#4B4F7A]">{step ? "About this step" : "Try asking"}</p>
                <ul className="grid gap-2">
                  {starters(!!step).map((q) => (
                    <li key={q}>
                      <button onClick={() => send(q)} className="focus-ring group flex w-full items-center gap-3 rounded-xl bg-white px-3.5 py-2.5 text-left text-[13.5px] text-slate-800 ring-1 ring-[#1E1B4B]/10 transition-[box-shadow,transform] hover:shadow-[0_4px_14px_-8px_rgba(15,23,42,0.25)] hover:ring-slate-300 active:scale-[0.99]">
                        <span className="flex-1">{q}</span>
                        <Icon name="arrowRight" size={14} className="text-slate-400 transition-transform group-hover:translate-x-0.5 group-hover:text-slate-700" />
                      </button>
                    </li>
                  ))}
                </ul>
                <p className="mt-5 flex items-start gap-1.5 text-[11.5px] leading-snug text-slate-500">
                  <Icon name="info" size={13} className="mt-px shrink-0" />
                  Software, not a person. Before a step is done it shows where to look and how to reason; once it is done it explains the full answer. Closed during a knowledge check or an exam.
                </p>
              </div>
            ) : (
              <ol className="grid gap-5">
                {msgs.map((m, i) =>
                  m.role === "learner" ? (
                    <li key={i} className="ml-10 justify-self-end rounded-2xl rounded-br-md bg-[#1E1B4B] px-3.5 py-2.5 text-[13.5px] leading-relaxed text-white shadow-[0_6px_16px_-10px_rgba(30,27,75,0.7)]">
                      <span className="sr-only">You asked: </span>
                      <span className="whitespace-pre-wrap break-words">{m.text}</span>
                    </li>
                  ) : (
                    <li key={i} data-ask="answer" data-mode={m.mode} className="flex gap-2.5">
                      <MentorAvatar size={30} className="mt-0.5" />
                      <div className="min-w-0 flex-1">
                        <MachineNote label="Generated · AI mentor · not a person" className="!bg-white !p-0 [&>div:first-child]:!mb-2 [&>div:first-child]:px-3.5 [&>div:first-child]:pt-3">
                          <div className="px-3.5 pb-3">
                            {m.steps && m.steps.length > 0 && (
                              <div className="mb-2.5 flex flex-wrap gap-1.5">
                                {m.steps.map((s) => (
                                  <span key={`${s.task}-${s.step}`} className="inline-flex items-center gap-1 rounded-md bg-slate-50 px-1.5 py-0.5 text-[11px] font-medium text-slate-600 ring-1 ring-slate-200">
                                    <Icon name={s.mode === "teach" ? "lightbulb" : "checkCircle"} size={11} />
                                    {s.task} step {s.step} · {s.mode === "teach" ? "teaching" : "explaining"}
                                  </span>
                                ))}
                              </div>
                            )}
                            <div className="whitespace-pre-wrap break-words text-[13.5px] leading-[1.65] text-slate-800">{m.text}</div>
                          </div>
                          {m.sources && m.sources.length > 0 && (
                            <div className="border-t border-dotted border-violet-200 px-3.5 py-2.5">
                              <p className="mb-1.5 text-[10.5px] font-semibold uppercase tracking-[0.1em] text-slate-500">Where this comes from</p>
                              <ul className="flex flex-wrap gap-1.5">
                                {m.sources.map((s) => {
                                  // A place the desk holds opens there; general knowledge, and anything off the desk, stays text.
                                  const t = desk ? sourceTarget(s, desk) : null;
                                  const link = t && (t.kind === "href" || opener);
                                  const chip = "inline-flex max-w-full items-center gap-1 rounded-md px-2 py-1 text-[11.5px] leading-snug ring-1";
                                  const body = <><Icon name={link ? "arrowUpRight" : "file"} size={11} className={`shrink-0 ${link ? "text-violet-600" : "text-slate-400"}`} /><span className="break-words">{s}</span></>;
                                  return (
                                    <li key={s} className="max-w-full">
                                      {!link || !t ? (
                                        <span className={`${chip} bg-slate-50 text-slate-700 ring-slate-200`}>{body}</span>
                                      ) : t.kind === "href" ? (
                                        <a href={t.href} data-ask="source" className={`${chip} focus-ring bg-white text-violet-800 underline decoration-violet-300 underline-offset-2 ring-violet-200 hover:bg-violet-50`}>{body}</a>
                                      ) : (
                                        <button type="button" data-ask="source" onClick={() => opener?.(t)} title={`Open ${s}`} className={`${chip} focus-ring bg-white text-left text-violet-800 underline decoration-violet-300 underline-offset-2 ring-violet-200 hover:bg-violet-50`}>{body}</button>
                                      )}
                                    </li>
                                  );
                                })}
                              </ul>
                            </div>
                          )}
                          <div className="flex justify-end border-t border-dotted border-violet-200 px-2 py-1">
                            <button
                              onClick={() => { void navigator.clipboard?.writeText(m.text).then(() => { setCopied(i); setTimeout(() => setCopied(-1), 1500); }, () => {}); }}
                              className="focus-ring inline-flex items-center gap-1 rounded-md px-2 py-1 text-[12px] font-medium text-slate-500 hover:bg-slate-100 hover:text-slate-900"
                            >
                              <Icon name={copied === i ? "check" : "clipboard"} size={12} />
                              {copied === i ? "Copied" : "Copy"}
                            </button>
                          </div>
                        </MachineNote>
                        {i === last && !busy && m.mode === "refused" && m.reason === "busy" && (
                          <button onClick={() => setView("report")} className="focus-ring mt-2 inline-flex items-center gap-1.5 text-[12.5px] font-medium text-slate-600 underline decoration-dotted underline-offset-2 hover:text-slate-900">
                            <Icon name="flag" size={13} /> Stuck and cannot wait? Report a problem
                          </button>
                        )}
                        {i === last && !busy && m.mode !== "refused" && (
                          <div data-ask="follow-ups" className="mt-2.5 flex flex-wrap gap-1.5">
                            {FOLLOW_UPS.map((q) => (
                              <button key={q} onClick={() => send(q)} className="focus-ring rounded-full bg-white px-3 py-1.5 text-[12.5px] font-medium text-slate-700 ring-1 ring-slate-200 transition-colors hover:bg-slate-50 hover:text-slate-900 hover:ring-slate-300 active:scale-[0.97]">
                                {q}
                              </button>
                            ))}
                          </div>
                        )}
                      </div>
                    </li>
                  ),
                )}
                {busy && (
                  <li data-ask="typing" className="flex items-center gap-2.5">
                    <MentorAvatar size={30} />
                    <span className="flex items-center gap-2 rounded-xl border-2 border-dotted border-violet-300 bg-white px-3 py-2 text-[12.5px] text-slate-500">
                      <span className="sr-only">The AI mentor is writing</span>
                      <span aria-hidden className="flex gap-1">
                        {[0, 1, 2].map((d) => <span key={d} className="h-1.5 w-1.5 animate-bounce rounded-full bg-violet-400 motion-reduce:animate-none" style={{ animationDelay: `${d * 120}ms` }} />)}
                      </span>
                      <span aria-hidden>Reading the material…</span>
                    </span>
                  </li>
                )}
              </ol>
            )}
            <div ref={end} />
          </div>

          <footer className="shrink-0 border-t border-[#1E1B4B]/10 bg-white px-4 pb-[max(12px,env(safe-area-inset-bottom))] pt-3">
            {/* The step is offered, never attached unasked */}
            {at && !step && (
              <button
                data-ask="offer-step"
                onClick={() => { setPinned(key); setFixedAt(null); box.current?.focus(); }}
                className="focus-ring mb-2.5 flex w-full items-center gap-2.5 rounded-xl bg-violet-50/60 px-3 py-2 text-left ring-1 ring-violet-200 transition-colors hover:bg-violet-50"
              >
                <Icon name="target" size={15} className="shrink-0 text-violet-700" />
                <span className="min-w-0 flex-1 text-[12.5px] leading-snug text-slate-700">
                  <strong className="font-semibold text-slate-900">Ask about {label}</strong>
                  <span className="text-slate-500"> · {isOpenStep ? "the step you have open" : "your next step"}</span>
                </span>
                <Icon name="plus" size={14} className="shrink-0 text-violet-700" />
              </button>
            )}
            {error && <p role="alert" className="mb-2 rounded-lg bg-rose-50 px-3 py-2 text-[12.5px] text-rose-700 ring-1 ring-rose-200">{error}</p>}
            <form
              onSubmit={(e) => { e.preventDefault(); void send(text); }}
              className="flex items-end gap-2 rounded-2xl bg-white p-1.5 pl-3 ring-1 ring-slate-300 transition-shadow focus-within:ring-2 focus-within:ring-violet-500/60"
            >
              <label htmlFor="ask-box" className="sr-only">Your question</label>
              <textarea
                id="ask-box"
                ref={box}
                value={text}
                onChange={(e) => setText(e.target.value)}
                onKeyDown={(e) => { if (e.key === "Enter" && !e.shiftKey && !e.nativeEvent.isComposing) { e.preventDefault(); void send(text); } }}
                rows={2}
                maxLength={600}
                placeholder={step ? `Ask about ${step.task} step ${step.step}…` : "Ask your AI mentor…"}
                className="min-h-[44px] flex-1 resize-none bg-transparent py-1.5 text-[14px] leading-snug text-slate-900 placeholder:text-slate-400 focus:outline-none"
              />
              <button type="submit" disabled={busy || !text.trim() || left === 0} aria-label="Send" className="focus-ring flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-[#1E1B4B] text-white transition-[background-color,transform] hover:bg-[#2E2A6B] active:scale-[0.96] disabled:cursor-not-allowed disabled:opacity-35">
                <Icon name="send" size={16} />
              </button>
            </form>
            <div data-ask="usage" className="mt-2.5 flex items-center gap-2.5 text-[11.5px] text-slate-500">
              {usage && (
                <>
                  <span aria-hidden className="h-1 w-12 overflow-hidden rounded-full bg-slate-200">
                    <span className="block h-full rounded-full bg-slate-500" style={{ width: `${Math.min(100, (usage.used / Math.max(1, usage.allowance)) * 100)}%` }} />
                  </span>
                  <span className="whitespace-nowrap">{usage.used} of {usage.allowance} questions used</span>
                </>
              )}
              <button onClick={() => setView("report")} data-ask="report" className="focus-ring ml-auto inline-flex items-center gap-1 whitespace-nowrap rounded-md px-1.5 py-0.5 font-medium text-slate-500 hover:bg-slate-100 hover:text-slate-900">
                <Icon name="flag" size={12} /> Report a problem
              </button>
            </div>
          </footer>
        </>
      )}
    </aside>
  );
}

/**
 * The AI mentor's face. It is software, so it wears the machine signal (violet, dotted ring) and is drawn, never a
 * photo or a human name: an avatar that looked like a person would promise a human review the programme does not have.
 */
export function MentorAvatar({ size = 32, className = "", ring = true }: { size?: number; className?: string; ring?: boolean }) {
  return (
    <span
      aria-hidden
      style={{ width: size, height: size }}
      className={`relative inline-flex shrink-0 items-center justify-center rounded-full bg-gradient-to-br from-violet-100 to-white text-violet-700 ring-1 ring-violet-200 ${ring ? "outline-dotted outline-2 outline-offset-2 outline-violet-300" : ""} ${className}`}
    >
      <svg viewBox="0 0 32 32" width={size * 0.66} height={size * 0.66} fill="none">
        {/* a mortarboard over a friendly robot face: a tutor, plainly not a person */}
        <path d="M16 4 4 9.5l12 5.5 12-5.5L16 4Z" fill="currentColor" />
        <path d="M26 10.5v5" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" />
        <rect x="8.5" y="14.5" width="15" height="12" rx="5" fill="white" stroke="currentColor" strokeWidth="1.6" />
        <circle cx="13" cy="20" r="1.6" fill="currentColor" />
        <circle cx="19" cy="20" r="1.6" fill="currentColor" />
        <path d="M13.5 23.4c1.4.9 3.6.9 5 0" stroke="currentColor" strokeWidth="1.3" strokeLinecap="round" />
      </svg>
    </span>
  );
}
