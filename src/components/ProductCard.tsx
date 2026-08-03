"use client";

import Image from "next/image";
import Link from "next/link";
import type { Product } from "@/lib/types";
import { formatPaise } from "@/lib/types";
import { useWishlist } from "@/context/WishlistContext";

export default function ProductCard({ product, index }: { product: Product; index: number }) {
  const { productIds, toggle } = useWishlist();
  const saved = productIds.has(product.id);
  const onSale =
    product.compare_at_price_paise && product.compare_at_price_paise > product.price_paise;

  return (
    <div className="group relative">
      <Link href={`/products/${product.slug}`} className="block">
        <div className="relative aspect-[4/5] overflow-hidden bg-line">
          {product.images[0] ? (
            <Image
              src={product.images[0]}
              alt={product.name}
              fill
              sizes="(min-width: 768px) 25vw, 50vw"
              className="object-cover transition duration-500 group-hover:scale-[1.03]"
            />
          ) : (
            <div className="flex h-full items-center justify-center label-caps">No image</div>
          )}
          <span className="absolute left-3 top-3 label-caps text-ink/50">
            {String(index + 1).padStart(3, "0")}
          </span>
        </div>
        <div className="mt-3 flex items-start justify-between gap-2">
          <div>
            <h3 className="font-display text-base">{product.name}</h3>
            <div className="mt-1 flex items-center gap-2">
              <span className="price-tag">{formatPaise(product.price_paise)}</span>
              {onSale && (
                <span className="price-tag text-ink/40 line-through">
                  {formatPaise(product.compare_at_price_paise!)}
                </span>
              )}
            </div>
          </div>
        </div>
      </Link>
      <button
        onClick={(e) => {
          e.preventDefault();
          toggle(product.id);
        }}
        aria-pressed={saved}
        aria-label={saved ? "Remove from saved" : "Save for later"}
        className="absolute right-3 top-3 label-caps rounded-full bg-paper/90 px-2 py-1 hover:text-clay"
      >
        {saved ? "♥ Saved" : "♡ Save"}
      </button>
    </div>
  );
}
