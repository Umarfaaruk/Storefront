"use client";

import { useEffect } from "react";
import Image from "next/image";
import Link from "next/link";
import Notice from "@/components/Notice";
import { useCart } from "@/context/CartContext";
import { formatPaise } from "@/lib/types";

export default function CartPage() {
  const { lines, ready, refresh, removeItem, setQuantity, subtotalPaise } = useCart();

  useEffect(() => {
    void refresh();
  }, [refresh]);

  if (!ready) return null;

  if (lines.length === 0) {
    return (
      <Notice title="Your cart is empty">
        <Link href="/products" className="font-display text-xl italic hover:text-clay">
          Browse the catalog →
        </Link>
      </Notice>
    );
  }

  const hasProblem = lines.some((l) => l.stock !== undefined && l.quantity > l.stock);

  return (
    <div className="mx-auto max-w-wrap px-6 py-12">
      <h1 className="mb-8 border-b hairline pb-4 font-display text-3xl italic">Your cart</h1>

      <div className="flex flex-col gap-6">
        {lines.map((line) => (
          <div key={line.product_id} className="flex items-center gap-4 border-b hairline pb-6">
            <div className="relative h-24 w-20 flex-shrink-0 overflow-hidden bg-line">
              {line.image && (
                <Image src={line.image} alt={line.name} fill sizes="80px" className="object-cover" />
              )}
            </div>
            <div className="flex-1">
              <Link href={`/products/${line.slug}`} className="font-display hover:text-clay">
                {line.name}
              </Link>
              <p className="price-tag mt-1 text-ink/70">{formatPaise(line.price_paise)}</p>
              <div className="mt-2 flex items-center gap-3 label-caps">
                <input
                  // Remounts when the quantity changes elsewhere, and lets the
                  // field be emptied while typing a new number.
                  key={line.quantity}
                  type="number"
                  min={1}
                  max={line.stock || undefined}
                  defaultValue={line.quantity}
                  aria-label={`Quantity of ${line.name}`}
                  onChange={(e) => {
                    if (e.target.value) setQuantity(line.product_id, Number(e.target.value));
                  }}
                  onBlur={(e) => {
                    if (!e.target.value) e.target.value = String(line.quantity);
                  }}
                  className="w-16 border hairline bg-transparent px-2 py-1"
                />
                <button onClick={() => removeItem(line.product_id)} className="hover:text-clay">
                  Remove
                </button>
              </div>
              {line.stock !== undefined && line.quantity > line.stock && (
                <p role="alert" className="mt-2 text-sm text-clay">
                  {line.stock === 0 ? "No longer available" : `Only ${line.stock} left`}
                </p>
              )}
            </div>
            <p className="price-tag">{formatPaise(line.price_paise * line.quantity)}</p>
          </div>
        ))}
      </div>

      <div className="mt-8 flex flex-col items-end gap-4">
        <p className="price-tag text-xl">Subtotal: {formatPaise(subtotalPaise)}</p>
        {hasProblem ? (
          <p className="text-sm text-clay">Update the items marked above to check out.</p>
        ) : (
          <Link href="/checkout" className="label-caps bg-ink px-8 py-3 text-paper hover:bg-moss">
            Proceed to checkout →
          </Link>
        )}
      </div>
    </div>
  );
}
