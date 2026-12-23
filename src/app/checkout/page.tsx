"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import Script from "next/script";
import { useRouter } from "next/navigation";
import Notice from "@/components/Notice";
import { useCart } from "@/context/CartContext";
import { FLAT_SHIPPING_PAISE } from "@/lib/constants";
import { demoAddress } from "@/lib/demo";
import { isDemoMode } from "@/lib/env";
import { formatPaise, type ShippingAddress } from "@/lib/types";
import DemoPaymentDialog from "./DemoPaymentDialog";

const EMPTY_ADDRESS: Required<ShippingAddress> = {
  full_name: "",
  line1: "",
  line2: "",
  city: "",
  state: "",
  postal_code: "",
  phone: "",
};

export default function CheckoutPage() {
  const { lines, ready, refresh, subtotalPaise, clear } = useCart();
  const router = useRouter();
  const [form, setForm] = useState(isDemoMode ? demoAddress : EMPTY_ADDRESS);
  const [status, setStatus] = useState<"idle" | "paying" | "done">("idle");
  const [error, setError] = useState<string | null>(null);

  const total = subtotalPaise + FLAT_SHIPPING_PAISE;

  useEffect(() => {
    void refresh();
  }, [refresh]);

  function field(
    name: keyof typeof form,
    label: string,
    autoComplete: string,
    { optional = false, type = "text" } = {}
  ) {
    return (
      <label className="label-caps flex flex-col gap-1">
        {label}
        <input
          name={name}
          type={type}
          required={!optional}
          maxLength={200}
          autoComplete={autoComplete}
          value={form[name]}
          onChange={(e) => setForm((prev) => ({ ...prev, [name]: e.target.value }))}
          className="w-full border hairline bg-transparent px-3 py-2 font-body text-base normal-case tracking-normal text-ink"
        />
      </label>
    );
  }

  async function confirmPayment(orderId: string, payment: RazorpaySuccess) {
    const res = await fetch("/api/razorpay/verify", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(payment),
    }).catch(() => null);

    if (!res?.ok) {
      setError(
        "We received your payment but could not confirm the order yet. Please don't pay again. " +
          `Contact us with payment ID ${payment.razorpay_payment_id}.`
      );
      return; // stays on "paying" so the button can't charge twice
    }
    finish(orderId);
  }

  function finish(orderId: string) {
    setStatus("done");
    clear();
    router.push(`/checkout/success?order=${orderId}`);
  }

  async function handlePay() {
    setError(null);
    if (isDemoMode) {
      setStatus("paying"); // opens DemoPaymentDialog
      return;
    }
    if (!window.Razorpay) {
      setError("The payment window hasn't loaded. Check your connection or ad blocker, then try again.");
      return;
    }
    setStatus("paying");

    try {
      const res = await fetch("/api/razorpay/create-order", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          lines: lines.map((l) => ({ product_id: l.product_id, quantity: l.quantity })),
          expected_total_paise: total,
          shipping_address: form,
        }),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) {
        if (res.status === 409) await refresh();
        throw new Error(data.error ?? "Could not start checkout. Please try again.");
      }

      let paid = false;
      const checkout = new window.Razorpay({
        key: data.keyId,
        amount: data.amount,
        currency: data.currency,
        name: "Storefront",
        description: "Order payment",
        order_id: data.razorpayOrderId,
        prefill: { name: form.full_name, contact: form.phone },
        theme: { color: "#3F4B3C" },
        handler: (payment) => {
          paid = true;
          setError(null);
          void confirmPayment(data.orderId, payment);
        },
        modal: {
          ondismiss: () => {
            if (!paid) setStatus("idle");
          },
        },
      });

      // The Razorpay window stays open after a failure so the customer can
      // retry there. The button is re-enabled when they close it.
      checkout.on("payment.failed", () => setError("Payment failed. Please try again."));
      checkout.open();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Something went wrong");
      setStatus("idle");
    }
  }

  if (!ready) return null;

  if (status === "done") return <Notice title="Payment received" />;

  if (lines.length === 0) {
    return (
      <Notice title="Nothing to check out">
        <Link href="/products" className="font-display text-xl italic hover:text-clay">
          Browse the catalog →
        </Link>
      </Notice>
    );
  }

  return (
    <div className="mx-auto max-w-wrap px-6 py-12">
      {isDemoMode ? (
        status === "paying" && (
          <DemoPaymentDialog
            amountPaise={total}
            onPaid={() => finish(crypto.randomUUID())}
            onFailed={() => {
              setError("Payment failed. Please try again.");
              setStatus("idle");
            }}
            onClose={() => setStatus("idle")}
          />
        )
      ) : (
        <Script src="https://checkout.razorpay.com/v1/checkout.js" strategy="afterInteractive" />
      )}
      <h1 className="mb-8 border-b hairline pb-4 font-display text-3xl italic">Checkout</h1>

      <div className="grid gap-12 md:grid-cols-2">
        <form
          onSubmit={(e) => {
            e.preventDefault();
            void handlePay();
          }}
          className="flex flex-col gap-4"
        >
          <h2 className="font-display text-xl">Shipping address</h2>
          {field("full_name", "Full name", "name")}
          {field("line1", "Address line 1", "address-line1")}
          {field("line2", "Address line 2 (optional)", "address-line2", { optional: true })}
          <div className="grid grid-cols-2 gap-4">
            {field("city", "City", "address-level2")}
            {field("state", "State", "address-level1")}
          </div>
          <div className="grid grid-cols-2 gap-4">
            {field("postal_code", "PIN code", "postal-code")}
            {field("phone", "Phone", "tel", { type: "tel" })}
          </div>

          {error && <p role="alert" className="text-sm text-clay">{error}</p>}

          <button
            type="submit"
            disabled={status === "paying"}
            className="label-caps mt-4 bg-ink px-6 py-4 text-paper hover:bg-moss disabled:opacity-50"
          >
            {status === "paying" ? "Waiting for payment…" : `Pay ${formatPaise(total)} with Razorpay`}
          </button>
        </form>

        <div className="self-start border hairline p-6">
          <h2 className="mb-4 font-display text-xl">Order summary</h2>
          <div className="flex flex-col gap-3">
            {lines.map((l) => (
              <div key={l.product_id} className="flex justify-between gap-4 text-sm">
                <span>{l.name} × {l.quantity}</span>
                <span className="price-tag">{formatPaise(l.price_paise * l.quantity)}</span>
              </div>
            ))}
          </div>
          <div className="mt-6 flex flex-col gap-2 border-t hairline pt-4 price-tag">
            <div className="flex justify-between"><span>Subtotal</span><span>{formatPaise(subtotalPaise)}</span></div>
            <div className="flex justify-between"><span>Shipping</span><span>{formatPaise(FLAT_SHIPPING_PAISE)}</span></div>
            <div className="flex justify-between text-lg"><span>Total</span><span>{formatPaise(total)}</span></div>
          </div>
        </div>
      </div>
    </div>
  );
}
