import type { Metadata } from "next";
import Link from "next/link";
import Notice from "@/components/Notice";
import { isDemoMode } from "@/lib/env";
import { createClient } from "@/lib/supabase/server";

export const metadata: Metadata = { title: "Order placed", robots: { index: false } };

async function isSignedIn() {
  const supabase = await createClient();
  const { data } = await supabase.auth.getUser();
  return Boolean(data.user);
}

export default async function CheckoutSuccessPage({
  searchParams,
}: {
  searchParams: Promise<{ order?: string | string[] }>;
}) {
  const { order } = await searchParams;
  const orderId = typeof order === "string" ? order : null;
  const signedIn = !isDemoMode && (await isSignedIn());

  return (
    <Notice title="Thank you for your order">
      {orderId && (
        <p className="text-ink/70">
          Your order reference is <span className="price-tag">#{orderId.slice(0, 8)}</span>.
          {!isDemoMode && !signedIn && " Please note it down, you'll need it if you contact us."}
        </p>
      )}
      {isDemoMode && (
        <p className="text-ink/70">This was a demo, so nothing was charged and no order was saved.</p>
      )}
      <Link
        href={signedIn && orderId ? `/account/orders/${encodeURIComponent(orderId)}` : "/products"}
        className="font-display text-xl italic hover:text-clay"
      >
        {signedIn && orderId ? "View your order →" : "Continue shopping →"}
      </Link>
    </Notice>
  );
}
