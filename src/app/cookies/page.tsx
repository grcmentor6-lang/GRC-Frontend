import type { Metadata } from "next";
import Link from "next/link";
import { LegalPage, LegalTable, type LegalSection } from "@/components/landing/legal-page";
import { CONTACT, COOKIE_NOTICE_KEY, PRODUCT } from "@/lib/legal";

export const metadata: Metadata = {
  title: "Cookie Policy — GRC Mentor",
  description: "Every cookie and browser-storage item GRC Mentor uses. All are strictly necessary; there are no analytics or advertising cookies.",
};

const code = (s: string) => <code className="font-mono text-[12.5px] text-slate-800 break-all">{s}</code>;

const sections: LegalSection[] = [
  {
    id: "summary",
    title: "In short",
    body: (
      <p>
        {PRODUCT} uses only cookies and browser storage that are <strong>strictly necessary</strong>: to sign you in, keep the service secure and
        remember where you are. There are <strong>no analytics, advertising or tracking cookies</strong>, and nothing is shared with advertisers.
        Because everything here is strictly necessary, we show a notice rather than ask for consent. If we ever add anything optional, we will ask
        first.
      </p>
    ),
  },
  {
    id: "cookies",
    title: "Cookies",
    body: (
      <LegalTable
        head={["Name", "Set by", "What it does", "How long"]}
        rows={[
          [code("grc_refresh_token"), "GRC Mentor", "Keeps you signed in. HttpOnly (page scripts cannot read it), sent only to our sign-in endpoint.", "30 days if you choose to stay signed in; otherwise until you close the browser"],
          [code("li_state"), "GRC Mentor", "Protects LinkedIn verification on the waitlist form against forged requests. Only set if you verify with LinkedIn.", "10 minutes"],
          [<>{code("_GRECAPTCHA")} and other Google cookies</>, "Google reCAPTCHA", "Tells people from bots on the sign-up, sign-in, password reset, waitlist and application forms. Loaded only when you use one of those forms.", "Set by Google; see Google's policy"],
        ]}
      />
    ),
  },
  {
    id: "storage",
    title: "Browser storage",
    body: (
      <>
        <p>
          The app also keeps small items in your browser&apos;s local storage (kept until you sign out or clear it) and session storage (cleared when
          you close the tab). They never leave your device except as part of using the service.
        </p>
        <LegalTable
          head={["Key", "What it does"]}
          rows={[
            [code("grc_access_token"), "Your short-lived sign-in token. In local storage if you chose to stay signed in, otherwise in session storage."],
            [code("grc_mentor_token"), "The same, for the staff console."],
            [<>{code("grc_signup_step")}, {code("grc_signup_email")}</>, "Lets you return to the step of sign-up you were on (session storage)."],
            [<>{code("grcu:…")}, {code("grcb:…")} and page caches</>, "A copy of your profile and the pages you opened, so the app does not flash empty when you come back to a tab (session storage)."],
            [code("grc101.desk.v7.…"), "A copy of your Working Desk progress on this device, kept in step with your account on our server."],
            [<>{code("grc.tour.seen")}, {code("grc.desk.tour.seen")}, {code("grc101.guide.desk")}, {code("grc101.week0")}</>, "Which welcome tours and introductions you have already seen."],
            [<>{code("grcmentor:upnext-seen:…")}, {code("desk-catchup-later:…")}, {code("grc101.kc.live")}</>, "Which notifications you have read, whether you postponed a catch-up offer, and a knowledge check in progress."],
            [code("grcmentor:saved-jobs:…"), "Jobs you saved on the Jobs page."],
            [code(COOKIE_NOTICE_KEY), "That you have seen the cookie notice, so it is not shown again."],
          ]}
        />
      </>
    ),
  },
  {
    id: "control",
    title: "Your choices",
    body: (
      <p>
        You can block or delete cookies and site data in your browser settings. If you block {code("grc_refresh_token")} or browser storage you will
        not be able to stay signed in, and the forms protected by reCAPTCHA may not submit. More on how we handle your data is in the{" "}
        <Link href="/privacy">Privacy Policy</Link>. Questions: <a href={`mailto:${CONTACT.privacy}`}>{CONTACT.privacy}</a>.
      </p>
    ),
  },
];

export default function CookiesPage() {
  return (
    <LegalPage
      path="/cookies"
      title="Cookie Policy"
      intro={<p>Every cookie and browser-storage item {PRODUCT} sets, what each one is for and how long it lasts.</p>}
      sections={sections}
    />
  );
}
