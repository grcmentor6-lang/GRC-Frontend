"use client";

import { useCallback, useEffect, useState } from "react";
import { GuidedTour, markTourSeen, useTourOnce, type TourStep } from "@/components/app/guided-tour";

/** The one on screen: the week panel is hidden below lg, and a hidden target has no hole to cut. */
const shown = (sel: string) => () => {
  const el = document.querySelector<HTMLElement>(sel);
  return el && el.getBoundingClientRect().width > 0 ? el : null;
};

const STEPS: TourStep[] = [
  {
    title: "This is your Working Desk",
    icon: "desk",
    body: "Every piece of GRC 101 is done here: twelve weeks of tasks for the organisations you are placed at. This guide shows you round **once**, so read each card before you click Next.",
    getEl: () => null,
  },
  {
    title: "The twelve weeks",
    icon: "calendar",
    body: "Each week is planned from your start date; the dot marks the week today falls in. You work the tasks in order, and a late task costs no marks. The logos say which organisation the week's work is for. Click a week to read its overview.",
    getEl: shown('nav[aria-label="Weeks"]'),
  },
  {
    title: "This week's tasks",
    icon: "checkSquare",
    body: "The week's tasks, in the order to do them. The ring fills as you complete a task's steps, and the line under it says when it is due. Click a task to open it.",
    getEl: shown('aside[aria-label="This week"]'),
    optional: true,
  },
  {
    title: "Your progress",
    icon: "chart",
    body: "Steps, tasks and weeks completed across the whole programme.",
    getEl: shown('section[aria-labelledby="programme"]'),
    optional: true,
  },
  {
    title: "Where the work happens",
    icon: "layers",
    body: "This pane shows a week's overview or the task you have open. Open a task and its steps appear here, one after the other. Each step has a guide of its own, which runs the first time you open that step.",
    getEl: shown("main"),
  },
  {
    title: "Help on every step",
    icon: "help",
    body: "Each step has a **?** in its row. It gives what to do, why it matters at work, **three hints** (a nudge, where to look, how to reason it out; never the answer) and the references. On a step you will also see a card headed **Read first** or **Sources for this step**: it names where the step's facts and rules are and opens them beside your work.",
    getEl: () => null,
  },
  {
    title: "Ask your mentor",
    icon: "help",
    body: "This button is on every page, bottom right. It opens your **AI mentor** beside your work. It is software, not a person, and it is there when the help on the step is not enough.",
    steps: [
      { lead: "Ask in your own words", text: "About the programme, ISO/IEC 27001 or GRC. Use **New conversation** for a new topic. Your last three conversations are kept." },
      { lead: "Choose Ask about this step", text: "The mentor then reads the step you have open. Before the step is done it explains and points you to the source. It gives the full answer only once the step is done." },
      { lead: "Check where the answer comes from", text: "Each answer lists its sources under **Where this comes from**. Click one to open it beside your work." },
      { lead: "Something broken?", text: "**Report a problem** sends your note with the task and step you have open. **Common questions** has quick answers that use up no question." },
    ],
    tips: [
      { kind: "note", text: "The panel shows how many of your questions are used. The mentor is closed while a knowledge check or an exam is open." },
    ],
    getEl: shown('[data-ask="open"]'),
    optional: true,
  },
  {
    title: "The platform tools",
    icon: "grid",
    body: "Home, Evidence, Risk, Policies, your Inbox and the rest: the screens the organisation runs on.",
    steps: [
      { lead: "A tool unlocks when a step needs it", text: "Until then it does not open." },
      { lead: "Follow the orange dot", text: "It marks each place the step you are on uses. Click the section, then the screen in its menu." },
    ],
    getEl: shown('nav[aria-label="Platform tools"]'),
  },
  {
    title: "Start with this week's first task",
    icon: "play",
    body: "Every task runs the same way:",
    steps: [
      { lead: "Open the task from the week's tasks", text: "Its steps appear one after the other." },
      { lead: "Begin with step 1", text: "Its guide starts by itself. On every other step, **▶ Show me how** runs that step's guide." },
      { lead: "Click Mark step complete", text: "It unlocks once the step's work is done and checked.", mark: "stop" },
    ],
    getEl: () => null,
  },
];

export const INTRO_KEY = "grc101.guide.desk";
const KEY = INTRO_KEY;

/** First visit to the desk, per mentee: a walkthrough with no Skip, since there is no button to bring it back. */
export function DeskIntro({ who, ready, onDone }: { who: string; ready: boolean; onDone?: () => void }) {
  const [at, setAt] = useState(-1);
  const start = useCallback(() => setAt(0), []);
  useTourOnce(KEY, who, ready, start, 700);
  // Week 0's "Start the tour" (first-week.tsx TOUR_EVENT).
  useEffect(() => { window.addEventListener("desk:tour", start); return () => window.removeEventListener("desk:tour", start); }, [start]);
  return (
    <GuidedTour
      required
      steps={STEPS}
      step={at}
      onStep={(i) => {
        // Seen from the first Next on, not only at the last card: a learner who leaves half way (another page, a reload)
        // was shown all of it again on every visit. Week 0's "Start the tour" brings it back.
        if (i > 0) markTourSeen(KEY, who);
        setAt(i);
      }}
      onClose={() => {
        setAt(-1);
        markTourSeen(KEY, who);
        onDone?.();
      }}
    />
  );
}
