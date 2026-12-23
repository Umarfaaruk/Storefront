"use client";

import { Suspense, useState } from "react";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import AccountsOff from "@/components/AccountsOff";
import { isDemoMode } from "@/lib/env";
import { safeRedirectPath } from "@/lib/safe-redirect";
import { createClient } from "@/lib/supabase/client";

function SignupForm() {
  const router = useRouter();
  const next = useSearchParams().get("next");
  const [fullName, setFullName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [done, setDone] = useState(false);
  const [loading, setLoading] = useState(false);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setLoading(true);
    setError(null);
    const destination = safeRedirectPath(next);
    const { data, error } = await createClient().auth.signUp({
      email,
      password,
      options: {
        data: { full_name: fullName },
        emailRedirectTo: `${window.location.origin}/auth/callback?next=${encodeURIComponent(destination)}`,
      },
    });
    setLoading(false);
    if (error) return setError(error.message);
    if (data.session) {
      // Email confirmation is switched off in Supabase, so they're signed in already.
      router.push(destination);
      router.refresh();
      return;
    }
    setDone(true);
  }

  const loginHref = next ? `/login?next=${encodeURIComponent(next)}` : "/login";

  if (done) {
    return (
      <div className="mx-auto max-w-sm px-6 py-24 text-center">
        <p className="label-caps">
          Check your email to confirm your account, then{" "}
          <Link href={loginHref} className="text-clay">sign in</Link>.
        </p>
      </div>
    );
  }

  return (
    <div className="mx-auto max-w-sm px-6 py-24">
      <h1 className="mb-8 font-display text-3xl italic">Create an account</h1>
      <form onSubmit={handleSubmit} className="flex flex-col gap-4">
        <label className="label-caps flex flex-col gap-1">
          Full name
          <input
            required
            autoComplete="name"
            value={fullName}
            onChange={(e) => setFullName(e.target.value)}
            className="border hairline bg-transparent px-3 py-2 normal-case"
          />
        </label>
        <label className="label-caps flex flex-col gap-1">
          Email
          <input
            type="email"
            autoComplete="email"
            required
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            className="border hairline bg-transparent px-3 py-2 normal-case"
          />
        </label>
        <label className="label-caps flex flex-col gap-1">
          Password
          <input
            type="password"
            autoComplete="new-password"
            required
            minLength={6}
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            className="border hairline bg-transparent px-3 py-2 normal-case"
          />
        </label>
        {error && <p role="alert" className="text-sm text-clay">{error}</p>}
        <button
          disabled={loading}
          className="label-caps mt-2 bg-ink px-6 py-3 text-paper hover:bg-moss disabled:opacity-50"
        >
          {loading ? "Creating…" : "Create account"}
        </button>
      </form>
      <p className="label-caps mt-6">
        Already have an account?{" "}
        <Link href={loginHref} className="text-clay">Sign in</Link>
      </p>
    </div>
  );
}

export default function SignupPage() {
  if (isDemoMode) return <AccountsOff />;
  return (
    <Suspense fallback={null}>
      <SignupForm />
    </Suspense>
  );
}
