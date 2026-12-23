import { notFound, redirect } from "next/navigation";
import { demoOrders } from "@/lib/demo";
import { isDemoMode } from "@/lib/env";
import { createClient } from "@/lib/supabase/server";
import { formatDate, formatPaise, type Order, type OrderItem } from "@/lib/types";

async function getOrder(id: string): Promise<(Order & { items: OrderItem[] }) | null> {
  if (isDemoMode) return demoOrders.find((o) => o.id === id) ?? null;

  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) redirect(`/login?next=/account/orders/${id}`);

  const { data: order } = await supabase
    .from("orders")
    .select("*")
    .eq("id", id)
    .maybeSingle<Order>();
  if (!order) return null;

  const { data: items } = await supabase
    .from("order_items")
    .select("*")
    .eq("order_id", order.id)
    .overrideTypes<OrderItem[], { merge: false }>();
  return { ...order, items: items ?? [] };
}

export default async function OrderDetailPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  const order = await getOrder(id);
  if (!order) notFound();

  const address = order.shipping_address;

  return (
    <div className="mx-auto max-w-wrap px-6 py-12">
      <p className="label-caps mb-2">Order</p>
      <h1 className="mb-1 font-display text-3xl italic">#{order.id.slice(0, 8)}</h1>
      <p className="label-caps mb-8 text-moss">
        {order.status} · {formatDate(order.created_at)}
      </p>

      <div className="grid gap-10 md:grid-cols-2">
        <div>
          <p className="label-caps mb-3">Items</p>
          <div className="flex flex-col gap-3 border-b hairline pb-4">
            {order.items.map((item) => (
              <div key={item.id} className="flex justify-between text-sm">
                <span>{item.product_name} × {item.quantity}</span>
                <span className="price-tag">
                  {formatPaise(item.unit_price_paise * item.quantity)}
                </span>
              </div>
            ))}
          </div>
          <div className="mt-4 flex flex-col gap-2 price-tag">
            <div className="flex justify-between"><span>Subtotal</span><span>{formatPaise(order.subtotal_paise)}</span></div>
            <div className="flex justify-between"><span>Shipping</span><span>{formatPaise(order.shipping_paise)}</span></div>
            <div className="flex justify-between text-lg"><span>Total</span><span>{formatPaise(order.total_paise)}</span></div>
          </div>
        </div>

        {address && (
          <div>
            <p className="label-caps mb-3">Shipping to</p>
            <p className="text-sm leading-relaxed">
              {address.full_name}<br />
              {address.line1}{address.line2 ? <>, {address.line2}</> : null}<br />
              {address.city}, {address.state} {address.postal_code}<br />
              {address.phone}
            </p>
          </div>
        )}
      </div>
    </div>
  );
}
