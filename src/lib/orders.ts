import type { SupabaseClient } from "@supabase/supabase-js";

// Marks an order paid and reduces stock in one database transaction. Safe to
// call twice: /verify and the webhook both report the same payment, and only
// the first call changes anything.
export async function markOrderPaid(
  db: SupabaseClient,
  payment: { razorpayOrderId: string; paymentId: string; signature?: string }
): Promise<void> {
  const { data: changed, error } = await db.rpc("mark_order_paid", {
    p_razorpay_order_id: payment.razorpayOrderId,
    p_payment_id: payment.paymentId,
    p_signature: payment.signature ?? null,
  });
  if (error) throw new Error(`Marking order paid failed: ${error.message}`);
  if (!changed) {
    console.info(`Payment ${payment.paymentId}: order already processed, cancelled or unknown`);
  }
}
