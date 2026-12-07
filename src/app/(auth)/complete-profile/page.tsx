"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useAuth } from "@/components/auth/auth-provider";
import { ProfileForm } from "@/components/auth/profile-form";
import { TERMS_VERSION } from "@/lib/legal";
import { SkeletonForm } from "@/components/ui/skeleton";

/**
 * Profile-completion gate. Reached when a signed-in user hasn't finished their profile.
 * Unauthenticated → /signin; already-complete → /app.
 */
export default function CompleteProfilePage() {
  const { user, loading, signOut } = useAuth();
  const router = useRouter();
  const [agreed, setAgreed] = useState(false);

  useEffect(() => {
    if (loading) return;
    if (!user) router.replace("/signin");
    else if (user.isProfileComplete) router.replace("/app");
  }, [loading, user, router]);

  if (loading || !user || user.isProfileComplete) {
    return <SkeletonForm fields={3} />;
  }

  return (
    <div className="bg-white rounded-2xl ring-1 ring-slate-200/70 shadow-[0_1px_2px_rgba(15,23,42,0.04),0_18px_50px_-24px_rgba(15,23,42,0.18)] p-7">
      <div className="mb-4 text-[12px] text-slate-500 bg-slate-50 ring-1 ring-slate-200/70 rounded-lg px-3 py-2">
        Finish setting up your profile to continue to your dashboard.
      </div>
      {/* Someone who left signup before this step never ticked the agreement there, so it is asked here. */}
      <ProfileForm disabled={!agreed} termsVersion={TERMS_VERSION} footer={
        <label className="flex items-start gap-2 text-[12.5px] text-slate-600 leading-snug">
          <input
            type="checkbox"
            checked={agreed}
            onChange={(e) => setAgreed(e.target.checked)}
            className="mt-0.5 h-4 w-4 rounded border-slate-300 text-indigo-600 focus:ring-indigo-500/60 cursor-pointer"
          />
          <span>
            I agree to the{" "}
            <Link href="/terms" target="_blank" className="font-medium text-indigo-600 hover:text-indigo-700">Terms of Service</Link>
            {" "}and have read the{" "}
            <Link href="/privacy" target="_blank" className="font-medium text-indigo-600 hover:text-indigo-700">Privacy Policy</Link>.
          </span>
        </label>
      } />
      <button
        onClick={() => signOut("/signin")}
        className="mt-5 w-full text-center text-[12.5px] text-slate-400 hover:text-slate-600"
      >
        Sign out
      </button>
    </div>
  );
}
