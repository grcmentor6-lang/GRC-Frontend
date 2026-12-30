import type { Metadata } from "next";
import Link from "next/link";
import { Fill, LegalPage, LegalTable, type LegalSection } from "@/components/landing/legal-page";
import { CONTACT, LEGAL, PROCESSORS, PRODUCT, SITE } from "@/lib/legal";

export const metadata: Metadata = {
  title: "Privacy Policy — GRC Mentor",
  description: "What personal data GRC Mentor holds, why, who processes it, how long it is kept and how to use your rights.",
};

const mail = (a: string) => <a href={`mailto:${a}`}>{a}</a>;

const sections: LegalSection[] = [
  {
    id: "who",
    title: "Who we are",
    body: (
      <>
        <p>
          {PRODUCT} ({SITE}) is operated and sold by <Fill v={LEGAL.entityName} />, a company incorporated in the State of Delaware, United
          States, registered office <Fill v={LEGAL.registeredOffice} />. It decides
          why and how your personal data is used. The GDPR calls that role the &ldquo;controller&rdquo;; other countries&apos; laws have their
          own names for it.
        </p>
        <p>
          Privacy questions and requests: {mail(CONTACT.privacy)}.
        </p>
      </>
    ),
  },
  {
    id: "data",
    title: "What we hold about you",
    body: (
      <>
        <p>We collect only what the programme needs. Almost all of it comes from you; the rest is created as you use the service.</p>
        <LegalTable
          head={["What", "Includes"]}
          rows={[
            ["Account profile", "Email address, password (stored only as a one-way hash), first and last name, country, city, phone number, university, qualification, and optionally a LinkedIn profile link and a short bio. Your timezone, chosen start date, leave days and reminder preference."],
            ["Desk work and answers", "Everything you enter on the Working Desk: decisions, register rows, written answers, files you save, exam and knowledge-check attempts, and the scores worked out from them."],
            ["AI mentor conversations", "Your questions to the AI mentor and the replies you were shown. Only your latest 3 conversations are kept; older ones are deleted automatically."],
            ["Problem reports", "The note you write, the page and the task step you had open, and a screenshot only if you choose to add one."],
            ["Sign-in sessions", "A record of each signed-in session (a hashed token, when it was created and when it expires) so you stay signed in and can be signed out."],
            ["Certificates", "When you finish the programme: your name, the programme, summary figures from your record, a credential ID, and the issue and expiry dates. See section 8."],
            ["Payments", "When paid plans open: the result, amount and date of each payment from Stripe. We never receive or store your card number."],
            ["Waitlist and applications", "If you join the waitlist or apply to work with us: your name, email, and the details you give on that form, such as your LinkedIn link and institution."],
            ["Security signals", "Your IP address, used to limit abuse of sign-in and other forms, and the device signals Google reCAPTCHA reads on those forms."],
          ]}
        />
        <p>We do not ask for, and ask you not to give us, special-category data (health, religion, ethnicity, sexual life, biometrics) or government identity numbers.</p>
      </>
    ),
  },
  {
    id: "use",
    title: "Why we use it, and our lawful basis",
    body: (
      <>
        <p>Where the GDPR or UK GDPR applies, each use rests on one of these bases. Where another country&apos;s law asks for consent, we rely on the consent you give at sign-up and on the other grounds that law allows, such as performing our contract with you.</p>
        <LegalTable
          head={["Purpose", "Lawful basis (GDPR / UK GDPR)"]}
          rows={[
            ["Create and run your account, give you the programme, save your work, grade it and build your CV, badges and certificate", "Contract (Art. 6(1)(b))"],
            ["Answer your questions through the AI mentor", "Contract (Art. 6(1)(b))"],
            ["Send sign-up codes, password resets and replies to your reports", "Contract (Art. 6(1)(b))"],
            ["Send deadline reminders (you can turn them off in Settings)", "Legitimate interest in helping you finish (Art. 6(1)(f))"],
            ["Keep the service secure: reCAPTCHA, rate limiting, session records", "Legitimate interest in preventing abuse (Art. 6(1)(f))"],
            ["Fix problems you report and improve the programme", "Legitimate interest (Art. 6(1)(f))"],
            ["Take payment and keep tax and accounting records", "Contract, and legal obligation (Art. 6(1)(b) and (c))"],
            ["Publish a certificate's verification page", "Contract: verification is part of what a certificate is (Art. 6(1)(b))"],
          ]}
        />
        <p>We do not sell your personal data, we do not share it for cross-context behavioural advertising, and we do not use it to profile you for marketing.</p>
      </>
    ),
  },
  {
    id: "ai",
    title: "Automated grading and the AI mentor",
    body: (
      <>
        <p>
          <strong>Grading is fully automated.</strong>{" "}Your work is scored by software: most answers are checked against answer keys held on our
          server, and some features use AI models. The mentor who takes your one-to-one sessions can read the work
          you have submitted, to prepare for them. They do not grade it.
        </p>
        <p>
          <strong>The AI mentor is software</strong>, labelled as such wherever it appears. To answer you, your question and the step you have open
          are sent to our AI providers (Groq, and NVIDIA as a fallback). The AI mentor is given your first name and nothing else personal: not your
          email, surname, phone or location. Work that an AI model assesses is sent to the same providers to produce the result.
        </p>
        <p>
          A score affects your record and whether a certificate is issued. If you think a score or an AI answer is wrong, use Report a problem in the
          app or write to {mail(CONTACT.support)}, and we will look into it. You can also object to automated processing or ask us to explain how a
          result was reached (see section 9).
        </p>
      </>
    ),
  },
  {
    id: "processors",
    title: "Who processes it for us",
    body: (
      <>
        <p>These service providers process personal data on our behalf, under contracts that limit them to doing so on our instructions:</p>
        <LegalTable head={["Provider", "Role", "What it handles"]} rows={PROCESSORS.map((p) => [p.name, p.does, p.data])} />
        <p>
          We may also disclose data when the law requires it, to protect our rights or the safety of others, or to a buyer if the business is sold,
          in which case this policy continues to apply to your data.
        </p>
      </>
    ),
  },
  {
    id: "transfers",
    title: "International transfers",
    body: (
      <>
        <p>
          We are a United States company and {PRODUCT} is offered worldwide. Your data is processed in the United States and in the other
          countries where our providers operate, so it will usually be stored or processed outside the country you live in.
        </p>
        <p>
          When data leaves the European Economic Area, the UK or another country with transfer rules, we rely on an adequacy decision where one
          exists and otherwise on the European Commission&apos;s Standard Contractual Clauses (with the UK Addendum) or the provider&apos;s
          equivalent safeguards. Where the law of your country sets its own conditions for sending data abroad, we rely on a basis it allows,
          such as a transfer needed to perform our contract with you, or your consent. We stay responsible for your data wherever it is
          processed and require our providers to protect it by contract. You can ask us for a copy of the safeguards that apply.
        </p>
      </>
    ),
  },
  {
    id: "retention",
    title: "How long we keep it",
    body: (
      <ul>
        <li><strong>Account and desk work:</strong>{" "}for as long as your account exists. Delete your account and they are deleted.</li>
        <li><strong>AI mentor conversations:</strong>{" "}your latest 3; each older one is deleted as soon as you start a fourth.</li>
        <li><strong>Problem reports and screenshots:</strong>{" "}until the problem is dealt with, and no longer than your account.</li>
        <li><strong>Sign-in sessions:</strong>{" "}up to 30 days if you choose to stay signed in, or until you close the browser if you do not; expired records are cleared.</li>
        <li><strong>Certificates:</strong>{" "}valid for 3 years from issue, and kept verifiable after that, marked as expired. On account deletion: <Fill v={LEGAL.certificateOnDeletion} />.</li>
        <li><strong>Payment records:</strong>{" "}for as long as tax and accounting law requires.</li>
        <li><strong>Waitlist entries:</strong>{" "}until we open your place or you ask us to remove you.</li>
      </ul>
    ),
  },
  {
    id: "certificates",
    title: "Certificates are public by design",
    body: (
      <p>
        A certificate has a verification link and QR code so that an employer can check it. Anyone with the link can see the holder&apos;s name, the
        programme, its summary figures, the credential ID and the issue and expiry dates. Nothing else about you is shown. You decide who you give the
        link to. An expired certificate still verifies, clearly marked as expired, because the work really was done.
      </p>
    ),
  },
  {
    id: "rights",
    title: "Your rights, and how to use them",
    body: (
      <>
        <p>
          <strong>In the app:</strong>{" "}you can download your data and delete your account yourself from Settings. You can correct your profile from
          Settings at any time.
        </p>
        <p>
          <strong>By email:</strong>{" "}write to {mail(CONTACT.privacy)} from the address on your account. We may ask you to confirm who you are. We
          answer within one month, and tell you if we need longer and why. Using your rights is free and
          never affects how you are treated.
        </p>
        <p>
          <strong>Wherever you live:</strong>{" "}you can ask what data we hold about you and why, get a copy of it, have it corrected or
          deleted, object to a use of it, withdraw a consent you gave, and ask how an automated result about you was reached. You can also
          complain to the data protection authority of the country you live in. The laws below add to this; they do not limit it.
        </p>
        <p>
          <strong>United States (California and other states with a privacy law):</strong>{" "}section 2 lists the categories of personal
          information we collect (identifiers, contact details, education and professional information, internet activity on our service, and
          your work on it), section 3 our purposes, and section 5 who receives it. We do not sell or share personal information and have not
          done so in the past 12 months. You can ask to know, correct or delete your personal information, and we will not discriminate against
          you for asking.
        </p>
        <p>
          <strong>EU and UK (GDPR, UK GDPR):</strong>{" "}access, rectification, erasure, restriction, data portability, objection (including to
          processing based on legitimate interests), and not to be subject to a decision based solely on automated processing that significantly
          affects you, with the right to human intervention, to express your view and to contest it. Where we rely on consent, you can withdraw
          it at any time. You can complain to your local supervisory authority, or in the UK to the ICO.
        </p>
        <p>
          <strong>Every other country:</strong>{" "}you have the rights your own data protection law gives you, for example India&apos;s Digital
          Personal Data Protection Act, the Philippines Data Privacy Act, Bahrain&apos;s Personal Data Protection Law, Brazil&apos;s LGPD or
          Canada&apos;s PIPEDA. Send any request or grievance to {mail(CONTACT.privacy)} and we will handle it under that law. If we do not
          resolve it, you can take it to your national authority, such as the Data Protection Board of India or the National Privacy
          Commission of the Philippines.
        </p>
      </>
    ),
  },
  {
    id: "children",
    title: "Children",
    body: (
      <p>
        {PRODUCT} is for adults. You must be 18 or over to create an account. We do not knowingly collect data from anyone under 18; if you believe
        a child has given us data, write to {mail(CONTACT.privacy)} and we will delete it.
      </p>
    ),
  },
  {
    id: "security",
    title: "Security",
    body: (
      <p>
        Passwords are stored only as one-way hashes, sign-in tokens are stored hashed, connections are encrypted in transit, and access to
        production data is limited to the staff who need it. No system is perfectly secure; if a breach affects your data we will tell you and the
        regulators the law requires us to tell.
      </p>
    ),
  },
  {
    id: "cookies",
    title: "Cookies and browser storage",
    body: (
      <p>
        We use only what is strictly necessary to sign you in, keep you secure and remember your place. There are no analytics or advertising
        cookies. We count visits to our public pages as a daily total on our own server: the count holds the page, the day and, for the first page you open, the kind of site that sent you (a search engine or
        LinkedIn, for example), and nothing about
        you. The full list is in the <Link href="/cookies">Cookie Policy</Link>.
      </p>
    ),
  },
  {
    id: "changes",
    title: "Changes to this policy",
    body: (
      <p>
        We will update this page when what we do with your data changes, and change the date at the top. If a change is significant we will also
        tell you by email or in the app before it takes effect.
      </p>
    ),
  },
  {
    id: "contact",
    title: "Contact",
    body: (
      <p>
        Privacy requests and questions: {mail(CONTACT.privacy)}. Everything else: {mail(CONTACT.support)}. Partnerships: {mail(CONTACT.partners)}.
      </p>
    ),
  },
];

export default function PrivacyPage() {
  return (
    <LegalPage
      path="/privacy"
      title="Privacy Policy"
      intro={
        <p>
          This policy explains what personal data {PRODUCT} holds, why, who processes it for us, how long we keep it and how you use your rights,
          wherever you live. It applies to {SITE} and the {PRODUCT} app.
        </p>
      }
      sections={sections}
    />
  );
}
