"use client";

import { useState } from "react";
import Script from "next/script";
import { useRouter } from "next/navigation";
import { useCart } from "@/context/CartContext";
import { formatPaise } from "@/lib/types";

const FLAT_SHIPPING_PAISE = 9900;

declare global {
  interface Window {
    Razorpay: any;
  }
}

export default function CheckoutPage() {
  const { lines, subtotalPaise, clear } = useCart();
  const router = useRouter();
  const [form, setForm] = useState({
    full_name: "",
    line1: "",
    line2: "",
    city: "",
    state: "",
    postal_code: "",
    phone: "",
  });
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const total = subtotalPaise + FLAT_SHIPPING_PAISE;

  function update(field: keyof typeof form) {
    return (e: React.ChangeEvent<HTMLInputElement>) =>
      setForm((prev) => ({ ...prev, [field]: e.target.value }));
  }

  async function handlePay() {
    setError(null);
    if (lines.length === 0) return;
    setLoading(true);

    try {
      const res = await fetch("/api/razorpay/create-order", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          lines: lines.map((l) => ({ product_id: l.product_id, quantity: l.quantity })),
          shipping_address: form,
        }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error ?? "Could not start checkout");

      const rzp = new window.Razorpay({
        key: data.keyId,
        amount: data.amount,
        currency: data.currency,
        name: "Storefront",
        description: "Order payment",
        order_id: data.razorpayOrderId,
        prefill: {
          name: form.full_name,
          contact: form.phone,
        },
        theme: { color: "#3F4B3C" },
        handler: async (response: any) => {
          const verifyRes = await fetch("/api/razorpay/verify", {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({
              orderId: data.orderId,
              razorpay_order_id: response.razorpay_order_id,
              razorpay_payment_id: response.razorpay_payment_id,
              razorpay_signature: response.razorpay_signature,
            }),
          });
          if (verifyRes.ok) {
            clear();
            router.push(`/account/orders/${data.orderId}`);
          } else {
            setError("Payment succeeded but verification failed. Contact support with your payment ID.");
          }
        },
        modal: {
          ondismiss: () => setLoading(false),
        },
      });

      rzp.on("payment.failed", () => {
        setError("Payment failed. Please try again.");
        setLoading(false);
      });

      rzp.open();
    } catch (err: any) {
      setError(err.message ?? "Something went wrong");
      setLoading(false);
    }
  }

  if (lines.length === 0) {
    return (
      <div className="mx-auto max-w-wrap px-6 py-24 text-center">
        <p className="label-caps">Your cart is empty — nothing to check out.</p>
      </div>
    );
  }

  return (
    <div className="mx-auto max-w-wrap px-6 py-12">
      <Script src="https://checkout.razorpay.com/v1/checkout.js" strategy="afterInteractive" />
      <h1 className="mb-8 border-b hairline pb-4 font-display text-3xl italic">Checkout</h1>

      <div className="grid gap-12 md:grid-cols-2">
        <form
          onSubmit={(e) => {
            e.preventDefault();
            handlePay();
          }}
          className="flex flex-col gap-4"
        >
          <p className="label-caps">Shipping address</p>
          <input required placeholder="Full name" value={form.full_name} onChange={update("full_name")} className="border hairline bg-transparent px-3 py-2" />
          <input required placeholder="Address line 1" value={form.line1} onChange={update("line1")} className="border hairline bg-transparent px-3 py-2" />
          <input placeholder="Address line 2 (optional)" value={form.line2} onChange={update("line2")} className="border hairline bg-transparent px-3 py-2" />
          <div className="grid grid-cols-2 gap-4">
            <input required placeholder="City" value={form.city} onChange={update("city")} className="border hairline bg-transparent px-3 py-2" />
            <input required placeholder="State" value={form.state} onChange={update("state")} className="border hairline bg-transparent px-3 py-2" />
          </div>
          <div className="grid grid-cols-2 gap-4">
            <input required placeholder="Postal code" value={form.postal_code} onChange={update("postal_code")} className="border hairline bg-transparent px-3 py-2" />
            <input required placeholder="Phone" value={form.phone} onChange={update("phone")} className="border hairline bg-transparent px-3 py-2" />
          </div>

          {error && <p className="text-sm text-clay">{error}</p>}

          <button
            type="submit"
            disabled={loading}
            className="label-caps mt-4 bg-ink px-6 py-4 text-paper hover:bg-moss disabled:opacity-50"
          >
            {loading ? "Opening Razorpay…" : `Pay ${formatPaise(total)} with Razorpay`}
          </button>
        </form>

        <div className="border hairline p-6">
          <p className="label-caps mb-4">Order summary</p>
          <div className="flex flex-col gap-3">
            {lines.map((l) => (
              <div key={l.product_id} className="flex justify-between text-sm">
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
