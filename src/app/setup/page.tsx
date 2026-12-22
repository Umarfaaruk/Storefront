import type { Metadata } from "next";
import { notFound } from "next/navigation";
import Notice from "@/components/Notice";
import { isSupabaseConfigured } from "@/lib/env";

export const metadata: Metadata = { title: "Setup needed", robots: { index: false } };

// proxy.ts shows this for every page until the Supabase keys are set.
export default function SetupPage() {
  if (isSupabaseConfigured) notFound();
  return (
    <Notice title="Almost there">
      <p className="text-ink/70">
        This store isn&apos;t connected to its database yet. Add the environment variables listed in{" "}
        <code className="font-mono text-sm">.env.example</code>, then rebuild. The steps are in{" "}
        <code className="font-mono text-sm">SETUP.md</code>.
      </p>
    </Notice>
  );
}
