"use client";

import { BandFact, Block, Leaf, PageBand } from "@/components/app/page-band";

import { useEffect, useState } from "react";
import Link from "next/link";
import { useAuth } from "@/components/auth/auth-provider";
import { authApi, passwordRules, type MePatchRequest } from "@/lib/auth";
import { ApiError } from "@/lib/api";
import { accountApi, canConfirmDelete, exportFilename } from "@/lib/account";
import { Icon, type IconName } from "@/components/ui/icon";
import { Field, TextInput, Select, PrimaryBtn } from "@/components/ui/forms";
import { UniversitySelect } from "@/components/ui/university-select";
import { COUNTRIES, DIAL_CODES, findCountry } from "@/lib/countries";
import { billingApi, formatMoney, type BillingState } from "@/lib/checkout";
import { CURRENT_PLAN, UPCOMING_PLANS } from "@/lib/billing";
import { formatAccessDate } from "@/components/app/access-chip";
import { ACCESS_WEEKS, COUNTS, SHARE_BONUS_WEEKS } from "@/lib/programme";

const TABS: { id: string; label: string; icon: IconName; desc: string }[] = [
  { id: "profile", label: "My Profile", icon: "user", desc: "Name, contact & public details" },
  { id: "password", label: "Change Password", icon: "lock", desc: "Password & security" },
  { id: "billing", label: "Billing", icon: "creditCard", desc: "Plan, payment & invoices" },
  { id: "data", label: "Your data", icon: "download", desc: "Download or delete your account" },
];

function SettingsCard({
  title,
  desc,
  children,
  footer,
}: {
  title?: string;
  desc?: string;
  children: React.ReactNode;
  footer?: React.ReactNode;
}) {
  return (
    <div className="bg-white rounded-2xl ring-1 ring-slate-200 shadow-[0_1px_2px_rgba(15,23,42,0.04),0_8px_24px_-12px_rgba(15,23,42,0.10)] overflow-hidden">
      {(title || desc) && (
        <div className="px-6 pt-5 pb-4 border-b border-slate-100">
          {title && <h3 className="text-[15px] font-semibold tracking-tight text-slate-900">{title}</h3>}
          {desc && <p className="text-[12.5px] text-slate-500 mt-0.5">{desc}</p>}
        </div>
      )}
      <div className="px-6 py-5">{children}</div>
      {footer && (
        <div className="px-6 py-3.5 bg-slate-50/60 border-t border-slate-100 flex items-center justify-end gap-2">
          {footer}
        </div>
      )}
    </div>
  );
}

function Banner({ kind, text }: { kind: "ok" | "err"; text: string }) {
  return (
    <div
      className={`text-[12.5px] rounded-lg px-3 py-2 ring-1 ${
        kind === "ok" ? "text-emerald-700 bg-emerald-50 ring-emerald-100" : "text-rose-700 bg-rose-50 ring-rose-100"
      }`}
    >
      {text}
    </div>
  );
}

function ProfilePanel() {
  const { user, setUser } = useAuth();
  const [form, setForm] = useState<MePatchRequest>({
    firstName: user?.firstName ?? "",
    lastName: user?.lastName ?? "",
    phoneCountryCode: user?.phoneCountryCode ?? "",
    phoneNumber: user?.phoneNumber ?? "",
    // Normalised so a legacy free-text value ("india", "IN") still preselects.
    country: findCountry(user?.country)?.name ?? "",
    city: user?.city ?? "",
    linkedin: user?.linkedin ?? "",
    university: user?.university ?? "",
    qualification: user?.qualification ?? "",
    emailReminders: user?.emailReminders ?? true,
  });
  const [busy, setBusy] = useState(false);
  const [msg, setMsg] = useState<{ kind: "ok" | "err"; text: string } | null>(null);

  const set =
    (k: keyof MePatchRequest) =>
    (e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement>) =>
      setForm((f) => ({ ...f, [k]: e.target.value }));

  const pickCountry = (e: React.ChangeEvent<HTMLSelectElement>) => {
    const c = findCountry(e.target.value);
    setForm((f) => ({
      ...f,
      country: c?.name ?? "",
      phoneCountryCode: c?.dial ?? f.phoneCountryCode,
    }));
  };

  const save = async (e: React.FormEvent) => {
    e.preventDefault();
    setBusy(true);
    setMsg(null);
    try {
      const updated = await authApi.updateMe(form);
      setUser(updated);
      setMsg({ kind: "ok", text: "Profile saved." });
    } catch (err) {
      setMsg({ kind: "err", text: err instanceof ApiError ? err.message : "Could not save." });
    } finally {
      setBusy(false);
    }
  };

  return (
    <form onSubmit={save} className="space-y-5">
      {msg && <Banner kind={msg.kind} text={msg.text} />}
      <SettingsCard
        title="Personal information"
        desc="Your name and how mentors and recruiters reach you."
        footer={<PrimaryBtn type="submit" disabled={busy}>{busy ? "Saving…" : "Save changes"}</PrimaryBtn>}
      >
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <Field label="First name"><TextInput value={form.firstName ?? ""} onChange={set("firstName")} /></Field>
          <Field label="Last name"><TextInput value={form.lastName ?? ""} onChange={set("lastName")} /></Field>
          <Field label="Email address" hint="Verified">
            <div className="relative">
              <TextInput icon="mail" value={user?.email ?? ""} disabled />
              <span className="absolute right-3 top-1/2 -translate-y-1/2 text-emerald-500"><Icon name="check" size={16} /></span>
            </div>
          </Field>
          <Field label="LinkedIn"><TextInput icon="linkedin" value={form.linkedin ?? ""} onChange={set("linkedin")} /></Field>
          <Field label="Phone code">
            <Select value={form.phoneCountryCode ?? ""} onChange={set("phoneCountryCode")}>
              <option value="">Select a code</option>
              {DIAL_CODES.map((d) => <option key={d.dial} value={d.dial}>{d.label}</option>)}
            </Select>
          </Field>
          <Field label="Phone number"><TextInput icon="phone" value={form.phoneNumber ?? ""} onChange={set("phoneNumber")} /></Field>
          <Field label="Country">
            <Select icon="globe" value={form.country ?? ""} onChange={pickCountry}>
              <option value="">Select a country</option>
              {COUNTRIES.map((c) => <option key={c.iso} value={c.name}>{c.name}</option>)}
            </Select>
          </Field>
          <Field label="City"><TextInput icon="mapPin" value={form.city ?? ""} onChange={set("city")} /></Field>
          <Field label="University"><UniversitySelect value={form.university ?? ""} onChange={set("university")} /></Field>
          <Field label="Qualification"><TextInput value={form.qualification ?? ""} onChange={set("qualification")} /></Field>
        </div>
      </SettingsCard>
      <SettingsCard title="Reminder emails" desc="Your week's plan on its first day, what is left on its last day, a nudge after a quiet week, and warnings before your access ends.">
        <label className="flex items-center gap-2 text-[13px] text-slate-700">
          <input
            type="checkbox"
            checked={form.emailReminders ?? true}
            onChange={(e) => setForm((f) => ({ ...f, emailReminders: e.target.checked }))}
          />
          Send me reminder emails (saved with Save changes above)
        </label>
      </SettingsCard>
    </form>
  );
}

function PasswordPanel() {
  const [current, setCurrent] = useState("");
  const [next, setNext] = useState("");
  const [confirm, setConfirm] = useState("");
  const [show, setShow] = useState(false);
  const [busy, setBusy] = useState(false);
  const [msg, setMsg] = useState<{ kind: "ok" | "err"; text: string } | null>(null);

  const rules = passwordRules(next);
  const passOk = rules.every((r) => r.ok);
  const match = next.length > 0 && next === confirm;

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!passOk || !match) return;
    setBusy(true);
    setMsg(null);
    try {
      await authApi.changePassword({ currentPassword: current, newPassword: next });
      setMsg({ kind: "ok", text: "Password updated." });
      setCurrent("");
      setNext("");
      setConfirm("");
    } catch (err) {
      setMsg({ kind: "err", text: err instanceof ApiError ? err.message : "Could not update password." });
    } finally {
      setBusy(false);
    }
  };

  return (
    <form onSubmit={submit} className="space-y-5">
      {msg && <Banner kind={msg.kind} text={msg.text} />}
      <SettingsCard
        title="Change password"
        desc="Use a strong, unique password you don't use elsewhere."
        footer={<PrimaryBtn type="submit" disabled={busy || !passOk || !match}>{busy ? "Updating…" : "Update password"}</PrimaryBtn>}
      >
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <Field label="Current password" className="sm:col-span-2 max-w-[420px]">
            <TextInput icon="lock" type={show ? "text" : "password"} name="current-password" id="settings-current-password" autoComplete="current-password" value={current} onChange={(e) => setCurrent(e.target.value)} placeholder="••••••••••" />
          </Field>
          <Field label="New password">
            <div className="relative">
              <TextInput icon="lock" type={show ? "text" : "password"} name="new-password" id="settings-new-password" autoComplete="new-password" value={next} onChange={(e) => setNext(e.target.value)} placeholder="Enter new password" />
              <button type="button" onClick={() => setShow(!show)} className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600">
                <Icon name="eye" size={16} />
              </button>
            </div>
          </Field>
          <Field label="Confirm new password">
            <TextInput icon="lock" type={show ? "text" : "password"} name="confirm-new-password" id="settings-confirm-password" autoComplete="new-password" value={confirm} onChange={(e) => setConfirm(e.target.value)} placeholder="Re-enter new password" />
          </Field>
        </div>
        <ul className="mt-5 grid grid-cols-1 sm:grid-cols-2 gap-1.5">
          {rules.map((r) => (
            <li key={r.label} className="flex items-center gap-2 text-[12px]">
              <span className={`w-4 h-4 rounded-full flex items-center justify-center ${r.ok ? "bg-emerald-100 text-emerald-600" : "bg-slate-100 text-slate-300"}`}>
                <Icon name="check" size={11} strokeWidth={2.5} />
              </span>
              <span className={r.ok ? "text-slate-600" : "text-slate-500"}>{r.label}</span>
            </li>
          ))}
          {confirm.length > 0 && !match && (
            <li className="text-[12px] text-rose-600">Passwords don&apos;t match</li>
          )}
        </ul>
      </SettingsCard>
    </form>
  );
}

/** Settings → Your data: download what we hold, and the danger zone (typed email + password, then gone for good). */
function DataPanel() {
  const { user, signOut } = useAuth();
  const [downloading, setDownloading] = useState(false);
  const [dlErr, setDlErr] = useState<string | null>(null);
  const [typed, setTyped] = useState("");
  const [password, setPassword] = useState("");
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState<string | null>(null);
  const ready = canConfirmDelete(typed, user?.email, password);

  const download = async () => {
    setDownloading(true);
    setDlErr(null);
    try {
      const url = URL.createObjectURL(await accountApi.exportData());
      const a = Object.assign(document.createElement("a"), { href: url, download: exportFilename() });
      document.body.appendChild(a);
      a.click();
      a.remove();
      setTimeout(() => URL.revokeObjectURL(url), 1000);
    } catch (e) {
      setDlErr(e instanceof ApiError ? e.message : "The download failed. Please try again.");
    } finally {
      setDownloading(false);
    }
  };

  const remove = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!ready || !user) return;
    setBusy(true);
    setErr(null);
    try {
      await accountApi.deleteAccount(typed.trim(), password);
    } catch (e2) {
      setErr(e2 instanceof ApiError ? e2.message : "Your account could not be deleted. Nothing was removed.");
      setBusy(false);
      return;
    }
    await signOut("/");
  };

  return (
    <div className="space-y-5">
      <SettingsCard
        title="Download my data"
        desc="A JSON file of everything we hold about you."
        footer={<PrimaryBtn type="button" onClick={download} disabled={downloading}>{downloading ? "Preparing…" : "Download my data"}</PrimaryBtn>}
      >
        <p className="text-[13px] text-slate-600 leading-relaxed">
          Your profile, your work on the Working Desk, your submissions and the feedback on them, your study-assistant
          conversations, the problems you reported and your certificate. Answer keys are not included.
        </p>
        {dlErr && <div className="mt-3"><Banner kind="err" text={dlErr} /></div>}
      </SettingsCard>

      <form onSubmit={remove} aria-labelledby="delete-account-title" className="bg-white rounded-2xl ring-1 ring-rose-200 overflow-hidden">
        <div className="px-6 pt-5 pb-4 border-b border-rose-100 bg-rose-50/50">
          <h3 id="delete-account-title" className="text-[15px] font-semibold tracking-tight text-rose-800">Delete account</h3>
          <p className="text-[12.5px] text-rose-700/80 mt-0.5">Permanent. This cannot be undone.</p>
        </div>
        <div className="px-6 py-5 space-y-4">
          <p className="text-[13px] text-slate-600 leading-relaxed">
            Deleting your account removes your profile, all your work on the desk, submissions and feedback,
            study-assistant conversations, problem reports and any certificate, straight away. A certificate&apos;s
            verification link will say the credential is no longer available. You will be signed out on every device
            and we will email you to confirm. Download your data first if you want a copy.
          </p>
          {err && <Banner kind="err" text={err} />}
          <Field label={`Type your email (${user?.email ?? ""}) to confirm`} className="max-w-[420px]">
            <TextInput icon="mail" type="email" name="confirm-email" id="delete-confirm-email" autoComplete="off" value={typed} onChange={(e) => setTyped(e.target.value)} placeholder={user?.email ?? ""} />
          </Field>
          <Field label="Your password" className="max-w-[420px]">
            <TextInput icon="lock" type="password" name="delete-password" id="delete-password" autoComplete="current-password" value={password} onChange={(e) => setPassword(e.target.value)} placeholder="••••••••••" />
          </Field>
          <p className="text-[12px] text-slate-500">Forgotten your password? Sign out and reset it first, then come back here.</p>
        </div>
        <div className="px-6 py-3.5 bg-rose-50/40 border-t border-rose-100 flex items-center justify-end">
          <button type="submit" disabled={!ready || busy} className="h-10 px-4 rounded-lg bg-rose-600 hover:bg-rose-700 disabled:opacity-50 disabled:cursor-not-allowed text-white text-[13px] font-medium tracking-tight transition-colors shadow-sm">
            {busy ? "Deleting…" : "Delete my account permanently"}
          </button>
        </div>
      </form>
    </div>
  );
}

function BillingPanel() {
  const { user } = useAuth();
  const [billing, setBilling] = useState<BillingState | null>(null);
  useEffect(() => {
    let off = false;
    billingApi.get().then((b) => { if (!off) setBilling(b); }, () => { /* panel falls back to the plain plan card */ });
    return () => { off = true; };
  }, []);
  const purchase = billing?.purchase ?? null;
  const free = !billing || !billing.paymentsRequired || billing.enrollment?.source === "free_beta";
  const plan = CURRENT_PLAN;
  const accessLabel = formatAccessDate(user?.accessExpiresOn ?? null);
  const accessExpired = !!user?.accessExpiresOn && new Date(user.accessExpiresOn) < new Date();
  return (
    <div className="space-y-5">
      {/* Current plan — gradient hero */}
      <div className="rounded-2xl overflow-hidden ring-1 ring-indigo-200/60 shadow-[0_8px_30px_-12px_rgba(79,70,229,0.4)]">
        <div className="bg-gradient-to-br from-indigo-600 to-violet-600 px-6 py-5 text-white">
          <div className="flex items-start justify-between gap-4">
            <div>
              <div className="flex items-center gap-2">
                <span className="text-[13px] font-medium text-indigo-200">Current plan</span>
                <span className="px-1.5 h-[18px] rounded text-[10px] font-semibold bg-emerald-400/90 text-emerald-950 flex items-center">Active</span>
              </div>
              <h3 className="text-[22px] font-semibold tracking-tight mt-1">{plan.name}</h3>
              <p className="text-[12.5px] text-indigo-100 mt-0.5">{plan.blurb}</p>
            </div>
            <div className="text-right shrink-0">
              <div className="text-[20px] font-semibold tracking-tight">{free ? "Free beta" : purchase ? formatMoney(purchase.amount, purchase.currency) : "Enrolled"}</div>
              <div className="text-[11.5px] text-indigo-200">{ACCESS_WEEKS} weeks&apos; access from your start date{accessLabel ? ` · until ${accessLabel}` : ""}</div>
            </div>
          </div>
          <div className="flex flex-wrap gap-x-5 gap-y-1.5 mt-4">
            {plan.features.map((f) => (
              <span key={f} className="inline-flex items-center gap-1.5 text-[12px] text-indigo-50">
                <Icon name="check" size={13} strokeWidth={2.5} className="text-emerald-300" />
                {f}
              </span>
            ))}
          </div>
        </div>
        <div className="bg-white px-6 py-3.5 space-y-2">
          <div className="flex items-center gap-2 text-[12px] text-slate-500">
            <Icon name="check" size={14} className="text-emerald-500 shrink-0" strokeWidth={2.5} />
            {free ? "Foundations course unlocked free for the beta" : "Foundations course unlocked"}, your certificate and completed work
            stay yours after your access ends.
          </div>
          {accessLabel && (
            <div className="flex items-start gap-2 text-[12px] text-slate-500">
              <Icon name="calendar" size={14} className="text-indigo-500 shrink-0 mt-px" />
              <span>
                {accessExpired ? "Active program access ended on " : "Active program access runs until "}
                <span className="font-medium text-slate-700">{accessLabel}</span> — {ACCESS_WEEKS} weeks from the start date you first chose, to work through the {COUNTS.weeks}-week programme, with 2 weeks of grace if something urgent comes up. Moving your due dates later does not move this date.{" "}
                <Link href="/app/badges" className="text-indigo-600 no-underline hover:underline">Share a badge or certificate on LinkedIn</Link> to add {SHARE_BONUS_WEEKS} weeks.
              </span>
            </div>
          )}
        </div>
      </div>

      {purchase && (
        <SettingsCard title="Your purchase" desc="GRC 101, one-time payment.">
          <dl className="grid grid-cols-2 gap-x-4 gap-y-2 text-[12.5px]">
            <dt className="text-slate-500">Date</dt>
            <dd className="text-slate-800">{new Date(purchase.purchasedAt).toLocaleDateString("en-GB", { day: "numeric", month: "short", year: "numeric" })}</dd>
            <dt className="text-slate-500">Amount</dt>
            <dd className="text-slate-800">{formatMoney(purchase.amount, purchase.currency)}{purchase.amountTax > 0 ? ` (includes ${formatMoney(purchase.amountTax, purchase.currency)} tax)` : ""}</dd>
            <dt className="text-slate-500">Status</dt>
            <dd className="text-slate-800 capitalize">{purchase.status}{purchase.refundedAt ? " (refunded)" : ""}</dd>
            {purchase.receiptUrl && (<>
              <dt className="text-slate-500">Receipt</dt>
              <dd><a href={purchase.receiptUrl} target="_blank" rel="noopener noreferrer" className="text-indigo-600 no-underline hover:underline">View receipt</a></dd>
            </>)}
          </dl>
        </SettingsCard>
      )}

      {/* Upgrade preview */}
      <SettingsCard title="Plans & upgrades" desc="Higher tracks unlock as you progress. Pricing is announced before launch.">
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          {UPCOMING_PLANS.map((p) => (
            <div key={p.id} className="rounded-xl ring-1 ring-slate-200 p-4 flex flex-col">
              <div className="flex items-center gap-2.5">
                <span className="w-9 h-9 rounded-lg bg-slate-100 text-slate-500 flex items-center justify-center shrink-0">
                  <Icon name={p.icon} size={17} />
                </span>
                <div className="min-w-0">
                  <div className="text-[13.5px] font-semibold tracking-tight text-slate-900 flex items-center gap-1.5">
                    {p.programCode}
                    <span className="font-normal text-slate-500">· {p.name}</span>
                  </div>
                  <div className="text-[11.5px] text-slate-500">{p.cycle}</div>
                </div>
              </div>
              <p className="text-[12px] text-slate-500 mt-2.5 leading-snug">{p.blurb}</p>
              <ul className="mt-3 space-y-1.5 flex-1">
                {p.features.map((f) => (
                  <li key={f} className="flex items-center gap-2 text-[12px] text-slate-600">
                    <Icon name="check" size={12} strokeWidth={2.5} className="text-slate-300 shrink-0" />
                    {f}
                  </li>
                ))}
              </ul>
              <button
                disabled
                className="mt-4 h-9 rounded-lg ring-1 ring-slate-200 bg-slate-50 text-slate-400 text-[12.5px] font-medium tracking-tight inline-flex items-center justify-center gap-1.5 cursor-not-allowed"
              >
                <Icon name="lock" size={13} />
                {p.price}
              </button>
            </div>
          ))}
        </div>
      </SettingsCard>

      {/* Payment methods — empty (free plan) */}
      <SettingsCard title="Payment methods" desc="Cards on file for paid tracks.">
        <div className="flex items-center gap-3 p-4 rounded-xl ring-1 ring-dashed ring-slate-200 bg-slate-50/40">
          <span className="w-10 h-10 rounded-lg bg-white ring-1 ring-slate-200 text-slate-400 flex items-center justify-center shrink-0">
            <Icon name="creditCard" size={18} />
          </span>
          <div className="min-w-0">
            <div className="text-[13px] font-medium text-slate-700">No saved card</div>
            <p className="text-[12px] text-slate-500 mt-0.5">Card details aren&apos;t stored in this preview. They&apos;ll be saved here for future tracks.</p>
          </div>
        </div>
      </SettingsCard>
    </div>
  );
}

export default function SettingsPage() {
  const [tab, setTab] = useState("profile");
  const { user } = useAuth();
  const name = [user?.firstName, user?.lastName].filter(Boolean).join(" ");
  const initials = [user?.firstName, user?.lastName].map((x) => x?.[0] ?? "").join("").toUpperCase();

  return (
    <div className="page-shell">
      <PageBand
        title="Account settings"
        facts={<>
          <BandFact label="signed in as" value={<span className="block max-w-[38ch] truncate font-sans text-[17px] tracking-normal">{name || "Your account"}</span>} />
          {user?.accessExpiresOn && <BandFact label="access ends" value={<span className="text-[17px]">{formatAccessDate(user.accessExpiresOn)}</span>} />}
        </>}
        object={
          // The learner's own pass: their initials and name on it, on its lanyard clip. Blank until the account has loaded.
          <>
            <Block x={110} z={0} y={168} w={44} h={12} d={10} tone="blank" />
            <Leaf x={52} z={0} y={6} w={160} h={166} lean={-5} turn={-10} tone={user ? "light" : "blank"}>
              <span className="flex h-full flex-col items-center gap-2 p-3.5 text-center">
                <span className="grid h-14 w-14 place-items-center rounded-md bg-indigo-600 font-mono text-[18px] font-semibold text-white">{initials}</span>
                <span className="line-clamp-2 w-full break-words text-[12.5px] font-semibold leading-tight">{name}</span>
                <span className="mt-auto font-mono text-[11px] opacity-60">{user ? "GRC 101" : ""}</span>
              </span>
            </Leaf>
          </>
        }
        data-settings-band
      >
        <p>Manage your profile, security, billing and your data in one place.</p>
      </PageBand>

      <div className="mt-6" />
      <div className="grid grid-cols-1 lg:grid-cols-[232px_1fr] gap-7 items-start">
        <nav className="flex flex-col gap-1">
          {TABS.map((t) => {
            const on = t.id === tab;
            return (
              <button
                key={t.id}
                onClick={() => setTab(t.id)}
                className={`group text-left w-full px-3 py-2.5 rounded-xl flex items-start gap-3 transition-colors ${
                  on ? "bg-white ring-1 ring-slate-200 shadow-[0_2px_8px_-4px_rgba(15,23,42,0.12)]" : "hover:bg-white/60"
                }`}
              >
                <span className={`mt-0.5 w-8 h-8 rounded-lg flex items-center justify-center shrink-0 transition-colors ${on ? "bg-indigo-600 text-white" : "bg-slate-100 text-slate-500 group-hover:text-slate-700"}`}>
                  <Icon name={t.icon} size={16} />
                </span>
                <span className="min-w-0">
                  <span className={`block text-[13.5px] tracking-tight ${on ? "font-semibold text-slate-900" : "font-medium text-slate-700"}`}>{t.label}</span>
                  <span className="block text-[11.5px] text-slate-500 mt-0.5 leading-snug">{t.desc}</span>
                </span>
              </button>
            );
          })}
        </nav>

        <div className="min-w-0">
          {tab === "profile" && <ProfilePanel />}
          {tab === "password" && <PasswordPanel />}
          {tab === "billing" && <BillingPanel />}
          {tab === "data" && <DataPanel />}
        </div>
      </div>
    </div>
  );
}
