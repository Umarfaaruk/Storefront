import { NextResponse } from "next/server";
import { z } from "zod";
import { createServiceClient } from "@/lib/supabase/server";
import { verifyPaymentSignature } from "@/lib/razorpay";

const bodySchema = z.object({
  orderId: z.string().uuid(), // our internal order id
  razorpay_order_id: z.string(),
  razorpay_payment_id: z.string(),
  razorpay_signature: z.string(),
});

export async function POST(req: Request) {
  const parsed = bodySchema.safeParse(await req.json());
  if (!parsed.success) {
    return NextResponse.json({ error: "Invalid request" }, { status: 400 });
  }
  const { orderId, razorpay_order_id, razorpay_payment_id, razorpay_signature } = parsed.data;

  const valid = verifyPaymentSignature({
    orderId: razorpay_order_id,
    paymentId: razorpay_payment_id,
    signature: razorpay_signature,
  });

  const db = createServiceClient();

  if (!valid) {
    await db.from("orders").update({ status: "failed" }).eq("id", orderId);
    return NextResponse.json({ error: "Signature verification failed" }, { status: 400 });
  }

  const { data: order } = await db
    .from("orders")
    .select("id, razorpay_order_id, status")
    .eq("id", orderId)
    .single();

  if (!order || order.razorpay_order_id !== razorpay_order_id) {
    return NextResponse.json({ error: "Order mismatch" }, { status: 400 });
  }

  // Idempotent — a webhook or a page refresh could call this twice.
  if (order.status !== "paid") {
    await db
      .from("orders")
      .update({
        status: "paid",
        razorpay_payment_id,
        razorpay_signature,
        updated_at: new Date().toISOString(),
      })
      .eq("id", orderId);

    const { data: items } = await db
      .from("order_items")
      .select("product_id, quantity")
      .eq("order_id", orderId);

    for (const item of items ?? []) {
      if (!item.product_id) continue;
      await db.rpc("decrement_stock", {
        p_product_id: item.product_id,
        p_quantity: item.quantity,
      });
    }
  }

  return NextResponse.json({ success: true });
}
