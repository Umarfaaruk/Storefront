"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import type { Product } from "@/lib/types";
import { useCart } from "@/context/CartContext";
import { useWishlist } from "@/context/WishlistContext";

export default function AddToCartForm({ product }: { product: Product }) {
  const { addItem } = useCart();
  const { productIds, toggle } = useWishlist();
  const [qty, setQty] = useState(1);
  const [added, setAdded] = useState(false);
  const router = useRouter();
  const saved = productIds.has(product.id);

  return (
    <div className="mt-8 flex flex-col gap-3">
      <div className="flex items-center gap-3">
        <label htmlFor="qty" className="label-caps">Qty</label>
        <input
          id="qty"
          type="number"
          min={1}
          max={product.stock}
          value={qty}
          onChange={(e) => setQty(Math.max(1, Number(e.target.value)))}
          className="w-16 border hairline bg-transparent px-2 py-1"
        />
      </div>

      <div className="flex gap-3">
        <button
          disabled={product.stock === 0}
          onClick={() => {
            addItem(
              {
                product_id: product.id,
                name: product.name,
                slug: product.slug,
                price_paise: product.price_paise,
                image: product.images[0] ?? null,
              },
              qty
            );
            setAdded(true);
            setTimeout(() => setAdded(false), 1500);
          }}
          className="label-caps flex-1 bg-ink px-6 py-3 text-paper hover:bg-moss disabled:opacity-40"
        >
          {added ? "Added ✓" : "Add to cart"}
        </button>
        <button
          onClick={() => toggle(product.id)}
          className="label-caps border hairline px-6 py-3 hover:text-clay"
        >
          {saved ? "♥ Saved" : "♡ Save"}
        </button>
      </div>

      <button
        onClick={() => {
          addItem(
            {
              product_id: product.id,
              name: product.name,
              slug: product.slug,
              price_paise: product.price_paise,
              image: product.images[0] ?? null,
            },
            qty
          );
          router.push("/checkout");
        }}
        disabled={product.stock === 0}
        className="label-caps border-b-2 border-moss py-2 text-left hover:text-moss disabled:opacity-40"
      >
        Buy it now →
      </button>
    </div>
  );
}
