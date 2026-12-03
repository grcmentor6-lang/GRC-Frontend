import type { Metadata } from "next";
import Link from "next/link";
import { Fill, LegalPage, type LegalSection } from "@/components/landing/legal-page";
import { CONTACT, LEGAL, OPERATOR, PRODUCT, SITE } from "@/lib/legal";
import { ACCESS_WEEKS, PROGRAMME_WEEKS, SHARE_BONUS_WEEKS } from "@/lib/access";

export const metadata: Metadata = {
  title: "Terms of Service — GRC Mentor",
  description: "The terms that apply when you use GRC Mentor: your account, payment and access, automated grading, certificates, and our responsibilities.",
};

const mail = (a: string) => <a href={`mailto:${a}`}>{a}</a>;

const sections: LegalSection[] = [
  {
    id: "about",
    title: "About these terms",
    body: (
      <>
        <p>
          These terms are an agreement between you and <Fill v={LEGAL.entityName} />, trading as {OPERATOR}{" "}(&ldquo;we&rdquo;, &ldquo;us&rdquo;), for
          your use of {PRODUCT} at {SITE} and in its app. By creating an account you accept them. Our <Link href="/privacy">Privacy Policy</Link>,{" "}
          <Link href="/cookies">Cookie Policy</Link> and <Link href="/refunds">Refund policy</Link> form part of them.
        </p>
        <p>If you live in a country whose consumer law gives you rights these terms cannot remove, nothing here takes those rights away.</p>
      </>
    ),
  },
  {
    id: "service",
    title: "What the service is",
    body: (
      <>
        <p>
          {PRODUCT} is a hands-on governance, risk and compliance (GRC) training platform. You do the work of a GRC team on simulated engagements at
          fictional organisations. The organisations, people, records and messages in the programme are invented for training; any resemblance to a
          real organisation or person is coincidental.
        </p>
        <p>
          It is training, not advice. Nothing in the programme, its grades, the AI mentor or the certificate is professional, legal, audit or
          compliance advice, and it does not promise you a job.
        </p>
      </>
    ),
  },
  {
    id: "account",
    title: "Your account",
    body: (
      <ul>
        <li>You must be 18 or over and able to enter a binding contract.</li>
        <li>Give accurate details and keep them up to date. Your name appears on your certificate as you enter it.</li>
        <li>An account is for one person. Keep your password and any access code to yourself; you are responsible for what happens under your account.</li>
        <li>Tell us at {mail(CONTACT.support)} straight away if you think someone else has used your account.</li>
      </ul>
    ),
  },
  {
    id: "payment",
    title: "Payment and your access window",
    body: (
      <>
        <p>
          GRC 101 is sold as a <strong>one-time payment for access</strong>, not a subscription: nothing renews and you are not charged again. The price
          and currency are shown at checkout, and tax is added where applicable. Payments are processed by Stripe; we never see your card number.
          During a free beta, access may be given without payment, on these same terms.
        </p>
        <p>
          The programme is {PROGRAMME_WEEKS} weeks of work. You choose your start date within your first week after joining; if you do not, the last
          day of that week is chosen for you. Your access lasts <strong>{ACCESS_WEEKS} weeks from your start date</strong>: the programme plus 2
          weeks of grace. You can extend it once by {SHARE_BONUS_WEEKS} weeks by sharing your progress on LinkedIn, as offered in the app.
        </p>
        <p>
          When access ends you can no longer save or submit work. Your record, CV and any certificate you earned stay available.
        </p>
        <p>
          <strong>Access starts immediately on purchase, and all sales are final</strong>{" "}except as the <Link href="/refunds">Refund policy</Link>{" "}
          sets out (a duplicate or mistaken charge, access never delivered, or where the law requires a refund).
        </p>
      </>
    ),
  },
  {
    id: "grading",
    title: "Automated grading and the AI mentor",
    body: (
      <>
        <p>
          <strong>Grading is fully automated and no human mentor reviews your work.</strong>{" "}Your answers are checked by software, mostly against
          answer keys, and some features use AI models. Scores are worked out mechanically from what you submit. They can be wrong, and a score is
          a measure of this programme&apos;s exercises, not of your professional competence.
        </p>
        <p>
          <strong>The AI mentor is software, not a person.</strong>{" "}It can be mistaken, incomplete or out of date. Check what it tells you against the
          programme&apos;s references and the standards themselves before relying on it.
        </p>
        <p>
          If you think a score is wrong, use Report a problem in the app or write to {mail(CONTACT.support)}. We may correct a score that was
          worked out in error. How scoring works is explained in the app&apos;s User Guide.
        </p>
      </>
    ),
  },
  {
    id: "certificate",
    title: "Certificates",
    body: (
      <>
        <p>
          A certificate is issued only when you complete 100% of the programme. It is a <strong>training credential from {PRODUCT}</strong>{" "}stating
          that you completed the programme.
        </p>
        <p>
          It is <strong>not</strong>{" "}an ISO/IEC 27001 certification of you or of any organisation, and it is not issued or endorsed by ISO, IEC or any
          accreditation or certification body. &ldquo;Lead Implementer&rdquo; refers to the programme&apos;s syllabus, not to an accredited Lead
          Implementer certificate. You must not describe it as either.
        </p>
        <p>
          Each certificate has a public verification link and is valid for 3 years from issue. After that it still verifies, marked as expired. We
          may revoke a certificate, and say so on its verification page, if it was obtained by copying, sharing answers, letting someone else do
          the work, or any other breach of these terms.
        </p>
      </>
    ),
  },
  {
    id: "use",
    title: "Acceptable use",
    body: (
      <>
        <p>You agree not to:</p>
        <ul>
          <li>submit work that is not your own, share answers, or publish the programme&apos;s answer keys, exams or worked answers;</li>
          <li>share, resell or lend your account or access;</li>
          <li>copy, scrape or redistribute the programme&apos;s content, or use it to build a competing product or to train AI models;</li>
          <li>probe, overload or work around the security of the service, its rate limits or its bot protection;</li>
          <li>try to make the AI mentor produce harmful, unlawful or abusive content, or use the service to harass anyone;</li>
          <li>upload anything unlawful, malicious, or containing real personal or confidential data about other people.</li>
        </ul>
      </>
    ),
  },
  {
    id: "ip",
    title: "Intellectual property",
    body: (
      <>
        <p>
          <strong>Our content is ours.</strong>{" "}The programme, its scenarios, tasks, answer keys, guides, software and design belong to us or our
          licensors. We give you a personal, non-transferable licence to use them for your own training while your access lasts.
        </p>
        <p>
          <strong>The standards belong to their owners.</strong>{" "}ISO/IEC 27001 and the other ISO and IEC standards belong to ISO and IEC; the NIST
          Cybersecurity Framework to NIST; SOC 2 criteria to the AICPA; the CIS Controls to the Center for Internet Security; the GDPR is EU law. Our
          summaries of clauses and controls are written in our own words and are not quotations. Read the standard itself before citing it. We are
          not affiliated with, or endorsed by, any of these bodies.
        </p>
        <p>
          <strong>Your work is yours.</strong>{" "}You keep the rights in what you write. You give us a licence to store, process, grade and display it
          to run the service for you, including in your CV, badges and certificate, and to use it in anonymised form to improve the programme.
        </p>
      </>
    ),
  },
  {
    id: "availability",
    title: "Availability and changes to the service",
    body: (
      <p>
        We work to keep {PRODUCT} available but do not promise it will be uninterrupted or error-free. We may change, add or remove features and
        content to improve the programme or keep it accurate. We will not take away the substance of a programme you have paid for during your access
        window.
      </p>
    ),
  },
  {
    id: "termination",
    title: "Suspension and termination",
    body: (
      <>
        <p>
          You can stop using {PRODUCT} at any time and delete your account from Settings. Deleting it deletes your work as the Privacy Policy
          describes and cannot be undone.
        </p>
        <p>
          We may suspend or close an account that breaches these terms, after warning you where that is reasonable. If we close your account
          without a breach on your part, we will refund the unused part of what you paid.
        </p>
      </>
    ),
  },
  {
    id: "liability",
    title: "Our liability",
    body: (
      <>
        <p>
          The service is provided &ldquo;as is&rdquo;. To the extent the law allows, we are not liable for indirect or consequential loss, lost
          opportunities or earnings, or decisions you or others make based on the programme, its scores, the AI mentor or a certificate. Our total
          liability to you is limited to what you paid us in the 12 months before the claim.
        </p>
        <p>
          Nothing in these terms limits liability for death or personal injury caused by negligence, for fraud, or for anything else the law does
          not allow to be limited.
        </p>
      </>
    ),
  },
  {
    id: "changes",
    title: "Changes to these terms",
    body: (
      <p>
        We may update these terms and will change the date at the top. If a change materially affects you, we will tell you by email or in the app at
        least 14 days before it takes effect. If you do not accept it, you can close your account before then.
      </p>
    ),
  },
  {
    id: "law",
    title: "Governing law and disputes",
    body: (
      <p>
        These terms are governed by <Fill v={LEGAL.governingLaw} />, and disputes go to <Fill v={LEGAL.jurisdiction} />. Nothing in these terms
        removes a right you have as a consumer under the law of your own country: if that law lets you bring a claim in your local courts, or
        gives you protection these terms cannot exclude, you keep it. Please
        write to {mail(CONTACT.support)} first: most problems can be settled without a dispute.
      </p>
    ),
  },
  {
    id: "contact",
    title: "Contact",
    body: (
      <p>
        {PRODUCT} is sold by <Fill v={LEGAL.entityName} />, a Delaware corporation trading as {OPERATOR}, registered office <Fill v={LEGAL.registeredOffice} />, Delaware file number{" "}
        <Fill v={LEGAL.registrationNumber} />. Support: {mail(CONTACT.support)}. Partnerships: {mail(CONTACT.partners)}.
      </p>
    ),
  },
];

export default function TermsPage() {
  return (
    <LegalPage
      path="/terms"
      title="Terms of Service"
      intro={<p>The rules for using {PRODUCT}: your account, payment and access, how grading works and its limits, what a certificate is, and what each of us is responsible for.</p>}
      sections={sections}
    />
  );
}
