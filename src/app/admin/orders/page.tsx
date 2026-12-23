import Link from "next/link";
import { demoOrders } from "@/lib/demo";
import { isDemoMode } from "@/lib/env";
import { createClient } from "@/lib/supabase/server";
import { formatDate, formatPaise, type Order } from "@/lib/types";
import OrderStatusSelect from "./OrderStatusSelect";

async function getOrders(): Promise<Order[]> {
  if (isDemoMode) return demoOrders;

  const supabase = await createClient();
  const { data, error } = await supabase
    .from("orders")
    .select("*")
    .order("created_at", { ascending: false })
    .overrideTypes<Order[], { merge: false }>();
  if (error) throw new Error(`Loading orders failed: ${error.message}`);
  return data;
}

export default async function AdminOrdersPage() {
  const orders = await getOrders();

  return (
    <div>
      <h1 className="mb-6 border-b hairline pb-3 font-display text-2xl italic">Orders</h1>

      <table className="w-full text-left text-sm">
        <thead>
          <tr className="label-caps border-b hairline">
            <th className="py-2">Order</th>
            <th className="py-2">Customer</th>
            <th className="py-2">Date</th>
            <th className="py-2">Total</th>
            <th className="py-2">Status</th>
          </tr>
        </thead>
        <tbody>
          {orders.map((o) => (
            <tr key={o.id} className="border-b hairline">
              <td className="py-3">
                <Link href={`/account/orders/${o.id}`} className="underline hover:text-clay">
                  #{o.id.slice(0, 8)}
                </Link>
              </td>
              <td className="py-3">{o.shipping_address?.full_name}</td>
              <td className="py-3">{formatDate(o.created_at)}</td>
              <td className="price-tag py-3">{formatPaise(o.total_paise)}</td>
              <td className="py-3">
                <OrderStatusSelect orderId={o.id} status={o.status} readOnly={isDemoMode} />
              </td>
            </tr>
          ))}
        </tbody>
      </table>
      {orders.length === 0 && (
        <p className="label-caps py-12 text-center">No orders yet.</p>
      )}
    </div>
  );
}
