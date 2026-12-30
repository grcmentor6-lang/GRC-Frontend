"use client";

import { useState, type FormEvent } from "react";
import { useRouter } from "next/navigation";
import { Ground } from "@/components/landing/ground";
import { Field, PrimaryBtn, TextInput } from "@/components/ui/forms";
import { Logo } from "@/components/ui/primitives";
import { mentorApi, setMentorToken } from "@/lib/mentor";

/** Two steps on one card: the address, then the code sent to it. No password to set, forget or share. */
export default function MentorLogin() {
  const router = useRouter();
  const [email, setEmail] = useState("");
  const [code, setCode] = useState("");
  const [sent, setSent] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");

  const run = async (fn: () => Promise<void>) => {
    setBusy(true); setError("");
    try { await fn(); } catch (e) { setError(e instanceof Error ? e.message : "Something went wrong. Try again."); setBusy(false); }
  };
  const send = () => run(async () => { await mentorApi.requestCode(email); setSent(true); setCode(""); setBusy(false); });
  const submit = (e: FormEvent) => {
    e.preventDefault();
    if (!sent) return void send();
    void run(async () => { setMentorToken((await mentorApi.login(email, code)).accessToken); router.replace("/mentor"); });
  };
  const link = "focus-ring rounded font-medium text-indigo-600 hover:text-indigo-700 disabled:opacity-50";

  return (
    <Ground>
      <main className="flex flex-col items-center px-4 py-12 sm:px-6">
        <div className="w-full max-w-[460px]">
          <div className="mb-8 flex justify-center"><Logo large /></div>
          <div className="rounded-2xl bg-white p-7 shadow-[0_1px_2px_rgba(15,23,42,0.04),0_18px_50px_-24px_rgba(15,23,42,0.18)] ring-1 ring-slate-200/70">
            <h1 className="text-[20px] font-semibold tracking-tight text-slate-900">Mentor portal</h1>
            <p className="mt-1 text-[16px] text-slate-500">
              {sent ? <>If <strong className="font-medium text-slate-700">{email}</strong> belongs to a mentor, a code is on its way. It can take a minute.</> : "Sign in with the email address you use for Microsoft Bookings. We will send you a code."}
            </p>
            {error && <div role="alert" className="mt-4 rounded-lg bg-rose-50 px-3 py-2 text-[15px] text-rose-700 ring-1 ring-rose-100">{error}</div>}
            <form onSubmit={submit} className="mt-5 space-y-4">
              {sent ? (
                <Field key="code" label="Code from the email">
                  <TextInput icon="lock" inputMode="numeric" autoComplete="one-time-code" autoFocus required value={code} onChange={(e) => setCode(e.target.value)} placeholder="6-digit code" />
                </Field>
              ) : (
                <Field key="email" label="Email address">
                  <TextInput icon="mail" type="email" autoComplete="email" required value={email} onChange={(e) => setEmail(e.target.value)} placeholder="you@example.com" />
                </Field>
              )}
              <PrimaryBtn type="submit" disabled={busy} className="w-full">{sent ? (busy ? "Signing in…" : "Sign in") : busy ? "Sending…" : "Send me a code"}</PrimaryBtn>
            </form>
            {sent && (
              <p className="mt-5 flex justify-center gap-5 text-[15px]">
                <button type="button" disabled={busy} onClick={send} className={link}>Send a new code</button>
                <button type="button" disabled={busy} onClick={() => { setSent(false); setError(""); }} className={link}>Change the address</button>
              </p>
            )}
          </div>
        </div>
      </main>
    </Ground>
  );
}
