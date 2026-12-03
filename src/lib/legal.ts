/**
 * Every fact the legal pages (/privacy, /terms, /cookies, /refunds), the cookie notice and the footer
 * company line depend on. Change it here and every page follows.
 *
 * TODO(owner): the values set to `null` below are not known yet. They render as "[to be confirmed]" on
 * the public pages until filled. Do not guess them: they come from the company's registration papers
 * and the owner's lawyer.
 */

export const TBC = "[to be confirmed]";

/** A value, or the visible placeholder when it has not been filled. */
export const filled = (v: string | null): string => v ?? TBC;

export const LEGAL = {
  /** Owner, 3 Dec 2026: the seller is the Delaware company, replacing the Bahrain office named on 1 Dec. */
  entityName: "Secureitabservices Inc" as string | null,
  /** Owner, 3 Dec 2026. */
  registeredOffice: "131 Continental Dr, Suite 305, City of Newark, County of New Castle, Delaware 19713, United States" as string | null,
  /** TODO(owner): its Delaware file number (Division of Corporations). */
  registrationNumber: null as string | null,
  /** Owner, 3 Dec 2026: Delaware, following the seller. It was Bahrain while the Bahrain office was the seller. */
  governingLaw: "the laws of the State of Delaware, United States" as string | null,
  /** Owner, 3 Dec 2026. */
  jurisdiction: "the state and federal courts located in the State of Delaware" as string | null,
  /** TODO(owner): Data Protection Officer's name or role. The Philippines DPA 2012 requires one registered with the NPC. */
  dataProtectionOfficer: null as string | null,
  /** TODO(owner): EU representative under GDPR Art. 27, if the lawyer says one is needed. */
  euRepresentative: null as string | null,
  /** TODO(owner): UK representative under UK GDPR Art. 27, if the lawyer says one is needed. */
  ukRepresentative: null as string | null,
  /** Owner, 1 Dec 2026: deleting the account removes the certificate, so its public link stops verifying. */
  certificateOnDeletion: "the certificate is deleted with the account, and its public verification link stops working" as string | null,
} as const;

export const PRODUCT = "GRC Mentor";
export const SITE = "grcmentor.ai";
export const OPERATOR = "SecureITLab";
export const OPERATOR_ABOUT = "a remote first cybersecurity, data privacy consulting & solutions firm serving the industry since 2008";

export const OFFICES: { country: string; address: string }[] = [
  { country: "United States", address: "131 Continental Dr, Suite 305, Newark, Delaware 19713, United States" },
  { country: "Bahrain", address: "Unit 23, Building 1413, Road 3624, Area 536, Al Diraz, Kingdom of Bahrain" },
  { country: "Philippines", address: "Unit 21F, Park Triangle Corporate Plaza North Tower, 11th Avenue BGC Fort Bonifacio, Taguig City, Philippines" },
  { country: "India", address: "Block 23, Ambad Road, Jalna, Maharashtra, India" },
];

export const CONTACT = { support: "info@grcmentor.ai", privacy: "info@grcmentor.ai", partners: "partner@grcmentor.ai" } as const;

/** Shown on every legal page. Change it whenever a page's substance changes. */
export const LAST_UPDATED = "3 December 2026";


/** Services that process personal data for us. Hosting is on the company's own server, so no host is listed. */
export const PROCESSORS: { name: string; does: string; data: string }[] = [
  { name: "Supabase", does: "Database", data: "Your account, your work and everything else listed in section 2 is stored in it." },
  { name: "SendGrid (Twilio)", does: "Email delivery", data: "Your email address, your name and the message: sign-up codes, password resets, reminders and replies to reports." },
  { name: "Groq", does: "AI models", data: "Your questions to the AI mentor, the step you have open and your first name; work that an AI model assesses." },
  { name: "NVIDIA", does: "AI models", data: "The same as Groq, when Groq is unavailable or busy." },
  { name: "Google reCAPTCHA", does: "Bot protection", data: "Device and browser signals and your IP address, on the sign-up, sign-in and password forms." },
  { name: "Stripe", does: "Payments", data: "Your card details go straight to Stripe and never reach our servers. We receive the payment result, amount and date." },
];

export const LEGAL_LINKS: [string, string][] = [
  ["Privacy", "/privacy"],
  ["Terms", "/terms"],
  ["Cookies", "/cookies"],
  ["Refunds", "/refunds"],
];

/** The footer's one-line operator statement. */
export const companyLine = () =>
  `${PRODUCT} is operated by ${OPERATOR}${LEGAL.entityName ? ` (${LEGAL.entityName})` : ` (legal entity ${TBC})`}.`;

/** localStorage key remembering that the cookie notice was acknowledged (components/legal/cookie-notice.tsx). */
export const COOKIE_NOTICE_KEY = "grc.cookie-notice.ok";

/** What a certificate is not. Printed on the certificate sheet and the public verify page; the Terms say it in full. */
export const CERT_DISCLAIMER =
  "A GRC Mentor training credential for completing the programme. It is not an ISO/IEC 27001 certification of a person or organisation, and is not issued or endorsed by ISO, IEC or any accreditation or certification body.";
export const CERT_LI_NOTE = "“Lead Implementer” refers to the programme’s syllabus, not to an accredited Lead Implementer certificate.";
