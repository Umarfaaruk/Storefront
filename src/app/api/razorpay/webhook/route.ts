import { NextResponse } from "next/server";
import { createServiceClient } from "@/lib/supabase/server";
import { verifyWebhookSignature } from "@/lib/razorpay";

// Configure this exact URL in Razorpay Dashboard > Settings > Webhooks,
// subscribed to at least the "payment.captured" and "payment.failed" events.
// This is a safety net in case a user closes the tab after paying but before
// the client-side /api/razorpay/verify call completes.
export async function POST(req: Request) {
  const rawBody = await req.text();
  const signature = req.headers.get("x-razorpay-signature");

  if (!signature || !verifyWebhookSignature(rawBody, signature)) {
    return NextResponse.json({ error: "Invalid signature" }, { status: 400 });
  }

  const event = JSON.parse(rawBody);
  const db = createServiceClient();

  if (event.event === "payment.captured") {
    const payment = event.payload.payment.entity;
    const razorpayOrderId = payment.order_id as string;

    const { data: order } = await db
      .from("orders")
      .select("id, status")
      .eq("razorpay_order_id", razorpayOrderId)
      .single();

    if (order && order.status !== "paid") {
      await db
        .from("orders")
        .update({
          status: "paid",
          razorpay_payment_id: payment.id,
          updated_at: new Date().toISOString(),
        })
        .eq("id", order.id);

      const { data: items } = await db
        .from("order_items")
        .select("product_id, quantity")
        .eq("order_id", order.id);

      for (const item of items ?? []) {
        if (!item.product_id) continue;
        await db.rpc("decrement_stock", {
          p_product_id: item.product_id,
          p_quantity: item.quantity,
        });
      }
    }
  }

  if (event.event === "payment.failed") {
    const payment = event.payload.payment.entity;
    await db
      .from("orders")
      .update({ status: "failed" })
      .eq("razorpay_order_id", payment.order_id)
      .neq("status", "paid"); // never downgrade an already-paid order
  }

  return NextResponse.json({ received: true });
}
