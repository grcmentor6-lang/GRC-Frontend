import { MentorWeeks } from "./mentor-weeks";
import s from "./site.module.css";

// The three calls with a human mentor (owner, 9 Dec 2026): the one place a person is part of GRC 101. They are for
// doubts; nothing here may say the mentor grades or reviews work (lib/no-mentor-review.test.ts).
const MENTOR_SESSIONS: [string, string, string][] = [
  ["Week 4", "Your first month", "Bring what did not click in the early tasks and get it explained by someone who does this work."],
  ["Week 8", "The hard calls", "Talk through the decisions you found difficult and how a practitioner would reason about them."],
  ["Week 12", "The finish", "Questions on your whole engagement, and where to take it next in your career."],
];

export function MentorBand() {
  return (
    <section id="mentor" className={s.sec}>
      <div className={s.wrap}>
        <h2 data-decode className={`${s.h2} max-w-[760px]`}>Three one-to-one sessions with a human mentor</h2>
        <p className={s.lead} style={{ maxWidth: 780 }}>
          The work is checked automatically, but you are not left alone with it. Every four weeks you sit down with a GRC mentor, face to face on a 30-minute Microsoft Teams call, to clear your doubts and deepen your understanding. You pick the time, and the invitation and link arrive by email.
        </p>
        <MentorWeeks sessions={MENTOR_SESSIONS} />
      </div>
    </section>
  );
}
