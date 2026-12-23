"use client";

import { Suspense, useState } from "react";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import AccountsOff from "@/components/AccountsOff";
import { isDemoMode } from "@/lib/env";
import { safeRedirectPath } from "@/lib/safe-redirect";
import { createClient } from "@/lib/supabase/client";

function LoginForm() {
  const router = useRouter();
  const params = useSearchParams();
  const next = params.get("next");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState<string | null>(
    params.get("error") === "confirm"
      ? "That confirmation link didn't work. If you already confirmed, just sign in."
      : null
  );
  const [loading, setLoading] = useState(false);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setLoading(true);
    setError(null);
    const { error } = await createClient().auth.signInWithPassword({ email, password });
    setLoading(false);
    if (error) return setError(error.message);
    router.push(safeRedirectPath(next));
    router.refresh();
  }

  return (
    <div className="mx-auto max-w-sm px-6 py-24">
      <h1 className="mb-8 font-display text-3xl italic">Sign in</h1>
      <form onSubmit={handleSubmit} className="flex flex-col gap-4">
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
            autoComplete="current-password"
            required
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
          {loading ? "Signing in…" : "Sign in"}
        </button>
      </form>
      <p className="label-caps mt-6">
        No account?{" "}
        <Link href={next ? `/signup?next=${encodeURIComponent(next)}` : "/signup"} className="text-clay">
          Create one
        </Link>
      </p>
    </div>
  );
}

export default function LoginPage() {
  if (isDemoMode) return <AccountsOff />;
  return (
    <Suspense fallback={null}>
      <LoginForm />
    </Suspense>
  );
}
