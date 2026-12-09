import { Card } from "@/components/ui/primitives";
import { Icon } from "@/components/ui/icon";
import { dueDate, fmtDay } from "@/lib/desk/model";

/**
 * The three one-to-one calls with a human mentor (owner, 9 Dec 2026): 30 minutes on Microsoft Teams, one after every
 * four weeks, by date. Booking, the Teams link, the invitation and the reminders are Microsoft Bookings' job; this
 * card only says which sessions are open and links to the booking page. The link is a public Bookings page, so it
 * is never in this bundle: the server sends it on GET /me (mentorBookingUrl) to an enrolled learner whose first
 * session has opened, and to nobody else.
 * ponytail: nothing is stored, so a session cannot be marked used and the limit of three is not enforced here.
 * Add a table when mentors report repeat bookings. By date for now; the owner may switch to by progress.
 */
export const MENTOR_SESSIONS = { count: 3, everyWeeks: 4, minutes: 30 };

/** The day session n (1 to 3) opens: the day after its fourth week ends. */
export const sessionOpens = (start: Date, n: number) => dueDate(start, n * MENTOR_SESSIONS.everyWeeks * 7);

export function MentorSessions({ start, bookingUrl, now = new Date() }: { start: Date; bookingUrl?: string | null; now?: Date }) {
  return (
    <Card>
      <div className="flex items-center gap-2 mb-1">
        <Icon name="chat" size={15} className="text-indigo-500" />
        <h2 className="text-[14px] font-semibold tracking-tight text-slate-900">One-to-one mentor sessions</h2>
      </div>
      <p className="text-[12.5px] text-slate-500 tracking-tight leading-relaxed mb-3.5 max-w-2xl">
        Three 30-minute calls with a human mentor on Microsoft Teams, one after every four weeks. Bring your doubts and
        questions. The mentor does not grade your work. Book each session once; the invitation with the Teams link comes by email.
      </p>
      <ol className="grid grid-cols-1 sm:grid-cols-3 gap-3">
        {[1, 2, 3].map((n) => {
          const opens = sessionOpens(start, n);
          const open = !!bookingUrl && now >= opens;
          return (
            <li key={n} className="flex flex-col gap-2 rounded-xl p-3.5 ring-1 ring-slate-200 bg-slate-50/60">
              <div className="text-[13px] font-semibold tracking-tight text-slate-900">Session {n} · after week {n * MENTOR_SESSIONS.everyWeeks}</div>
              {open ? (
                <a href={bookingUrl!} target="_blank" rel="noopener noreferrer" className="focus-ring inline-flex items-center justify-center gap-1.5 h-9 px-3 rounded-lg bg-indigo-600 text-white text-[12.5px] font-semibold tracking-tight no-underline hover:bg-indigo-700 transition-colors">
                  <Icon name="calendar" size={13} /> Book session {n}
                </a>
              ) : (
                <span className="inline-flex items-center gap-1.5 text-[12px] text-slate-600 tracking-tight">
                  <Icon name="lock" size={11} /> Opens {fmtDay(opens)}
                </span>
              )}
            </li>
          );
        })}
      </ol>
    </Card>
  );
}
