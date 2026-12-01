import { api } from "./api";

/**
 * The study assistant's two calls (backend api/tutor.py). The server works out which steps a question touches and
 * what it may say about each (teach before a step is done, explain after), so the client sends only where the
 * learner is. Names travel as the learner sees them: the server swaps to and from the canonical ones itself.
 */
export type TutorMode = "teach" | "explain" | "general" | "refused";
export interface TutorUsage { used: number; allowance: number }
export interface TutorStep { task: string; step: number; mode: "teach" | "explain" }
/** The Tech Lab question a reply read for ("TL-…", its number), and teach or explain. */
export interface TutorLab { lab: string; part: number; mode: "teach" | "explain" }
export interface TutorReply {
  answer: string;
  sources: string[];
  mode: TutorMode;
  /** refused: "exam" | "allowance" | "off_topic" | "busy"; teach: "fallback" when the step's hints stood in. */
  reason: string | null;
  steps: TutorStep[];
  labs?: TutorLab[];
  usage: TutorUsage;
}
export interface TutorTurn { role: "learner" | "assistant"; text: string }

export interface TutorStuck { promptId: string; prompt: string; hint: string; cell?: string }
export interface TutorSheet { code: string; cols: string[]; rows: string[] }
/** `lab`: the Tech Lab whose console is open (lib/desk/where.ts useOpenLab), so "question 2" is read against it.
 *  `stuck` and `sheet` (lib/desk/where.ts studyFocus, sheetFocus) only with the step they belong to: what the server does
 *  not hold. The miss count and every value the learner entered are read from the saved progress there. */
export const askTutor = (body: { question: string; task?: string; step?: number; page?: string; lab?: string; history?: TutorTurn[]; stuck?: TutorStuck; sheet?: TutorSheet }) =>
  api.post<TutorReply>("/me/tutor/ask", body);
export const tutorUsage = () => api.get<TutorUsage>("/me/tutor/usage");

/** A saved conversation (backend api/tutor_chats.py): the server keeps the learner's latest three. */
export interface ChatMsg { role: "learner" | "assistant"; text: string; sources?: string[]; mode?: TutorMode; reason?: string | null; steps?: TutorStep[]; labs?: TutorLab[] }
export interface ChatSummary { id: string; title: string; updatedAt: string; count: number }
export const listChats = () => api.get<ChatSummary[]>("/me/tutor/chats");
export const getChat = (id: string) => api.get<ChatSummary & { messages: ChatMsg[] }>(`/me/tutor/chats/${id}`);
export const saveChat = (id: string, title: string, messages: ChatMsg[]) => api.put<ChatSummary>(`/me/tutor/chats/${id}`, { title, messages });
export const deleteChat = (id: string) => api.delete<void>(`/me/tutor/chats/${id}`);
/** A conversation's title: its first question, shortened. */
export const chatTitle = (messages: ChatMsg[]) => {
  const q = (messages.find((m) => m.role === "learner")?.text ?? "Conversation").replace(/\s+/g, " ").trim();
  return q.length > 60 ? `${q.slice(0, 57)}…` : q;
};

/** Under every answer: each is sent as the next question, so the same teach / explain rule governs it. */
export const FOLLOW_UPS = ["Explain it another way", "Give me another example", "Simpler, please", "Quiz me"];

/** The empty panel's starters, by whether a step is in hand. */
export const starters = (hasStep: boolean): string[] =>
  hasStep
    ? ["Where do I find the rule for this step?", "Explain this step in simple terms", "Show me how to reason, with an example", "Quiz me on what I have done so far"]
    : ["What's due this week?", "How do the exams work?", "What is a Statement of Applicability?", "Quiz me on ISO/IEC 27001 basics"];

/** "F1.2 step 3 · teaching mode": what the panel's header says it is reading for. */
export const readingFor = (task: string, step: number, done: boolean) =>
  `${task} step ${step} · ${done ? "explaining: this step is done" : "teaching mode: no answers until this step is done"}`;
