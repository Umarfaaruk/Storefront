import type { Metadata } from "next";
import Link from "next/link";
import Notice from "@/components/Notice";
import { createClient } from "@/lib/supabase/server";

export const metadata: Metadata = { title: "Order placed", robots: { index: false } };

export default async function CheckoutSuccessPage({
  searchParams,
}: {
  searchParams: Promise<{ order?: string | string[] }>;
}) {
  const { order } = await searchParams;
  const orderId = typeof order === "string" ? order : null;
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  return (
    <Notice title="Thank you for your order">
      {orderId && (
        <p className="text-ink/70">
          Your order reference is <span className="price-tag">#{orderId.slice(0, 8)}</span>.
          {!user && " Please note it down, you'll need it if you contact us."}
        </p>
      )}
      <Link
        href={user && orderId ? `/account/orders/${encodeURIComponent(orderId)}` : "/products"}
        className="font-display text-xl italic hover:text-clay"
      >
        {user && orderId ? "View your order →" : "Continue shopping →"}
      </Link>
    </Notice>
  );
}
