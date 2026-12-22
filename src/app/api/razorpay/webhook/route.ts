import { NextResponse } from "next/server";
import { markOrderPaid } from "@/lib/orders";
import { verifyWebhookSignature } from "@/lib/razorpay";
import { createServiceClient } from "@/lib/supabase/server";

// Configure this exact URL in Razorpay Dashboard > Settings > Webhooks,
// subscribed to at least "payment.captured" and "payment.failed".
// This is a safety net in case a customer closes the tab after paying but
// before the browser calls /api/razorpay/verify.
export async function POST(req: Request) {
  const rawBody = await req.text();
  const signature = req.headers.get("x-razorpay-signature");

  try {
    if (!signature || !verifyWebhookSignature(rawBody, signature)) {
      return NextResponse.json({ error: "Invalid signature" }, { status: 400 });
    }

    const event = JSON.parse(rawBody);
    const payment = event.payload?.payment?.entity;

    // Payments made outside this store (e.g. payment links) have no order_id.
    if (payment?.order_id) {
      const db = createServiceClient();

      if (event.event === "payment.captured") {
        await markOrderPaid(db, { razorpayOrderId: payment.order_id, paymentId: payment.id });
      }

      if (event.event === "payment.failed") {
        // Only a pending order can fail. Events can arrive late or out of
        // order, and must not undo a paid or shipped one.
        const { error } = await db
          .from("orders")
          .update({ status: "failed" })
          .eq("razorpay_order_id", payment.order_id)
          .eq("status", "pending");
        if (error) throw new Error(`Marking order failed: ${error.message}`);
      }
    }

    return NextResponse.json({ received: true });
  } catch (err) {
    // A non-2xx response makes Razorpay retry the event later.
    console.error("webhook failed", err);
    return NextResponse.json({ error: "Webhook processing failed" }, { status: 500 });
  }
}
