import type { Metadata } from "next";
import { LegalPage, type LegalSection } from "@/components/landing/legal-page";
import { CONTACT, PRODUCT } from "@/lib/legal";

export const metadata: Metadata = {
  title: "Refund policy — GRC Mentor",
  description: "All sales of GRC Mentor are final, except where the law requires a refund.",
};

const mail = <a href={`mailto:${CONTACT.support}`}>{CONTACT.support}</a>;

const sections: LegalSection[] = [
  {
    id: "final",
    title: "All sales are final",
    body: (
      <p>
        {PRODUCT} is sold as a one-time payment for access to the programme, and access starts as soon as you pay. <strong>All sales are final and we
        do not give refunds</strong>, except in the cases below.
      </p>
    ),
  },
  {
    id: "exceptions",
    title: "When we do refund",
    body: (
      <ul>
        <li><strong>A duplicate or mistaken charge:</strong>{" "}if you were charged twice, or charged an amount you did not agree to.</li>
        <li><strong>Access never delivered:</strong>{" "}if you paid and we did not give you access to the programme.</li>
        <li><strong>Where the law requires it:</strong>{" "}nothing in this policy removes a right you have under the mandatory consumer law of the country where you live.</li>
      </ul>
    ),
  },
  {
    id: "how",
    title: "How to ask",
    body: (
      <p>
        Write to {mail} from the email address on your account, with the date of the payment and what went wrong. Refunds go back to the card you paid
        with.
      </p>
    ),
  },
  {
    id: "after",
    title: "What a refund or a card dispute does",
    body: (
      <p>
        A full refund ends your access to the programme, and so does a dispute you raise with your card issuer. If the dispute is
        decided in our favour, your access comes back. A certificate already issued stays valid.
      </p>
    ),
  },
];

export default function RefundsPage() {
  return <LegalPage path="/refunds" title="Refund policy" intro={<p>The short version: all sales are final, except where the law says otherwise.</p>} sections={sections} />;
}
