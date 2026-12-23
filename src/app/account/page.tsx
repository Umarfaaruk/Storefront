import Link from "next/link";
import { redirect } from "next/navigation";
import AccountsOff from "@/components/AccountsOff";
import { isDemoMode } from "@/lib/env";
import { createClient } from "@/lib/supabase/server";
import { formatDate, formatPaise, type Order, type OrderStatus } from "@/lib/types";
import SignOutButton from "./SignOutButton";

const STATUS_STYLE: Record<OrderStatus, string> = {
  pending: "text-ink/50",
  paid: "text-moss",
  shipped: "text-moss",
  delivered: "text-moss",
  failed: "text-clay",
  cancelled: "text-clay",
};

export default async function AccountPage() {
  if (isDemoMode) return <AccountsOff />;

  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) redirect("/login?next=/account");

  const [{ data: profile }, { data: orders, error }] = await Promise.all([
    supabase.from("profiles").select("role").eq("id", user.id).single(),
    supabase
      .from("orders")
      .select("*")
      .eq("user_id", user.id)
      .order("created_at", { ascending: false })
      .overrideTypes<Order[], { merge: false }>(),
  ]);
  if (error) throw new Error(`Loading orders failed: ${error.message}`);

  return (
    <div className="mx-auto max-w-wrap px-6 py-12">
      <h1 className="mb-2 font-display text-3xl italic">Your account</h1>
      <p className="label-caps mb-4 normal-case">{user.email}</p>
      <div className="mb-8 flex gap-6 label-caps">
        {profile?.role === "admin" && (
          <Link href="/admin" className="hover:text-clay">Admin dashboard</Link>
        )}
        <SignOutButton />
      </div>

      <div className="border-b hairline pb-3">
        <h2 className="label-caps">Order history</h2>
      </div>

      {orders && orders.length > 0 ? (
        <div className="flex flex-col">
          {orders.map((o) => (
            <Link
              key={o.id}
              href={`/account/orders/${o.id}`}
              className="flex items-center justify-between border-b hairline py-4 hover:bg-line/30"
            >
              <div>
                <p className="font-display">
                  {formatDate(o.created_at)}
                </p>
                <p className={`label-caps ${STATUS_STYLE[o.status]}`}>{o.status}</p>
              </div>
              <p className="price-tag">{formatPaise(o.total_paise)}</p>
            </Link>
          ))}
        </div>
      ) : (
        <p className="label-caps py-16 text-center">No orders yet.</p>
      )}
    </div>
  );
}
