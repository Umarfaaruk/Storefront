import { NextResponse } from "next/server";
import { z } from "zod";
import { markOrderPaid } from "@/lib/orders";
import { verifyPaymentSignature } from "@/lib/razorpay";
import { createServiceClient } from "@/lib/supabase/server";

const bodySchema = z.object({
  razorpay_order_id: z.string().min(1),
  razorpay_payment_id: z.string().min(1),
  razorpay_signature: z.string().min(1),
});

// Called by the browser right after payment. The signature proves the request
// comes from a real Razorpay payment, so nothing is written before it passes.
export async function POST(req: Request) {
  const parsed = bodySchema.safeParse(await req.json().catch(() => null));
  if (!parsed.success) {
    return NextResponse.json({ error: "Invalid request" }, { status: 400 });
  }
  const { razorpay_order_id, razorpay_payment_id, razorpay_signature } = parsed.data;

  try {
    const valid = verifyPaymentSignature({
      orderId: razorpay_order_id,
      paymentId: razorpay_payment_id,
      signature: razorpay_signature,
    });
    if (!valid) {
      return NextResponse.json({ error: "Signature verification failed" }, { status: 400 });
    }

    await markOrderPaid(createServiceClient(), {
      razorpayOrderId: razorpay_order_id,
      paymentId: razorpay_payment_id,
      signature: razorpay_signature,
    });
    return NextResponse.json({ success: true });
  } catch (err) {
    console.error("verify failed", err);
    return NextResponse.json({ error: "Could not confirm the payment" }, { status: 500 });
  }
}
