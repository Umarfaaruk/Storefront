import crypto from "node:crypto";
import { beforeEach, expect, it, vi } from "vitest";
import { verifyPaymentSignature, verifyWebhookSignature } from "@/lib/razorpay";

vi.mock("server-only", () => ({}));

const sign = (body: string, secret: string) =>
  crypto.createHmac("sha256", secret).update(body).digest("hex");

beforeEach(() => {
  vi.stubEnv("RAZORPAY_KEY_SECRET", "key-secret");
  vi.stubEnv("RAZORPAY_WEBHOOK_SECRET", "webhook-secret");
});

it("accepts a genuine payment signature and rejects others", () => {
  const signature = sign("order_1|pay_1", "key-secret");
  expect(verifyPaymentSignature({ orderId: "order_1", paymentId: "pay_1", signature })).toBe(true);
  expect(verifyPaymentSignature({ orderId: "order_2", paymentId: "pay_1", signature })).toBe(false);
  expect(verifyPaymentSignature({ orderId: "order_1", paymentId: "pay_1", signature: "x" })).toBe(false);
});

it("checks webhooks with the webhook secret, not the key secret", () => {
  expect(verifyWebhookSignature("{}", sign("{}", "webhook-secret"))).toBe(true);
  expect(verifyWebhookSignature("{}", sign("{}", "key-secret"))).toBe(false);
});

it("fails loudly when the secret is missing", () => {
  vi.stubEnv("RAZORPAY_WEBHOOK_SECRET", "");
  expect(() => verifyWebhookSignature("{}", "x")).toThrow("RAZORPAY_WEBHOOK_SECRET");
});
