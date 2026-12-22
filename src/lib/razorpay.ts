import "server-only";
import crypto from "node:crypto";
import Razorpay from "razorpay";

function requireEnv(name: string): string {
  const value = process.env[name];
  if (!value) throw new Error(`${name} is not set`);
  return value;
}

export function getRazorpayInstance() {
  return new Razorpay({
    key_id: requireEnv("RAZORPAY_KEY_ID"),
    key_secret: requireEnv("RAZORPAY_KEY_SECRET"),
  });
}

function matchesHmac(body: string, secret: string, signature: string): boolean {
  const expected = Buffer.from(crypto.createHmac("sha256", secret).update(body).digest("hex"));
  const received = Buffer.from(signature);
  return expected.length === received.length && crypto.timingSafeEqual(expected, received);
}

// Verifies the signature Razorpay returns after a successful checkout
// (order_id|payment_id, HMAC-SHA256 signed with your key secret).
export function verifyPaymentSignature(params: {
  orderId: string;
  paymentId: string;
  signature: string;
}): boolean {
  return matchesHmac(
    `${params.orderId}|${params.paymentId}`,
    requireEnv("RAZORPAY_KEY_SECRET"),
    params.signature
  );
}

// Verifies webhook events sent to /api/razorpay/webhook, signed with your
// webhook secret (which is separate from the key secret).
export function verifyWebhookSignature(rawBody: string, signature: string): boolean {
  return matchesHmac(rawBody, requireEnv("RAZORPAY_WEBHOOK_SECRET"), signature);
}
