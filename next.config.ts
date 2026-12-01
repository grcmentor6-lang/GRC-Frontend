import type { NextConfig } from "next";

// NEXT_PUBLIC_* values are baked into the bundle at build time, so a production build with a test shortcut or a
// development address cannot be fixed by a restart: refuse to build it at all (the backend refuses to start the same
// way). Every problem is listed at once. See .env.production.example.
function productionProblems(env: NodeJS.ProcessEnv): string[] {
  if (env.NEXT_PUBLIC_APP_ENV !== "production") return [];
  const out: string[] = [];
  const api = env.NEXT_PUBLIC_API_BASE_URL ?? "";
  if (!api.startsWith("https://") || /localhost|127\.0\.0\.1|onrender\.com/.test(api)) {
    out.push(`NEXT_PUBLIC_API_BASE_URL must be the production https API origin; got "${api}".`);
  }
  if (!env.NEXT_PUBLIC_RECAPTCHA_SITE_KEY) out.push("NEXT_PUBLIC_RECAPTCHA_SITE_KEY is missing.");
  if (env.NEXT_PUBLIC_ALL_WEEKS_OPEN === "1") out.push("NEXT_PUBLIC_ALL_WEEKS_OPEN=1 is a testing shortcut.");
  if (env.NEXT_PUBLIC_KC_ALL_OPEN === "1") out.push("NEXT_PUBLIC_KC_ALL_OPEN=1 is a testing shortcut.");
  return out;
}

const problems = productionProblems(process.env);
if (problems.length) {
  throw new Error(`NEXT_PUBLIC_APP_ENV=production refused to build:\n  - ${problems.join("\n  - ")}`);
}

const nextConfig: NextConfig = {
  // The new desk was briefly served at /desk; it is the Working Desk now. The #T5.1 fragment survives the redirect.
  async redirects() {
    return [
      { source: "/desk", destination: "/app/desk", permanent: false },
      // My Learnings gave way to My Submissions in the menu (2026-10-15).
      { source: "/app/learnings", destination: "/app/submissions", permanent: false },
    ];
  },
};

export default nextConfig;
