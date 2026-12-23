"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import Notice from "@/components/Notice";
import ProductCard from "@/components/ProductCard";
import { useWishlist } from "@/context/WishlistContext";
import { useUser } from "@/hooks/useUser";
import { demoProducts } from "@/lib/demo";
import { isDemoMode } from "@/lib/env";
import { createClient } from "@/lib/supabase/client";
import type { Product } from "@/lib/types";

export default function WishlistPage() {
  const user = useUser();
  const userId = user?.id;
  const { productIds } = useWishlist();
  const [products, setProducts] = useState<Product[] | null>(isDemoMode ? demoProducts : null);
  const [failed, setFailed] = useState(false);

  useEffect(() => {
    if (!userId) return;
    let cancelled = false;
    createClient()
      .from("wishlist_items")
      .select("product:products(*)")
      .eq("user_id", userId)
      .order("created_at", { ascending: false })
      .overrideTypes<{ product: Product | null }[], { merge: false }>()
      .then(({ data, error }) => {
        if (cancelled) return;
        setFailed(Boolean(error));
        // A product hidden from the store comes back as null.
        setProducts((data ?? []).flatMap((r) => (r.product ? [r.product] : [])));
      });
    return () => {
      cancelled = true;
    };
  }, [userId]);

  if (user === null) {
    return (
      <Notice title="Saved for later">
        <p className="label-caps">Sign in to view your saved items</p>
        <Link href="/login?next=/wishlist" className="font-display text-xl italic hover:text-clay">
          Sign in →
        </Link>
      </Notice>
    );
  }

  // Drops an item as soon as its heart is switched off.
  const visible = products?.filter((p) => productIds.has(p.id));

  return (
    <div className="mx-auto max-w-wrap px-6 py-12">
      <h1 className="mb-8 border-b hairline pb-4 font-display text-3xl italic">Saved for later</h1>
      {!visible ? (
        <p className="label-caps py-16 text-center">Loading…</p>
      ) : failed ? (
        <p role="alert" className="py-16 text-center text-clay">
          Could not load your saved items. Please refresh the page.
        </p>
      ) : visible.length === 0 ? (
        <p className="label-caps py-16 text-center">Nothing saved yet.</p>
      ) : (
        <div className="grid grid-cols-2 gap-x-6 gap-y-10 md:grid-cols-4">
          {visible.map((p, i) => (
            <ProductCard key={p.id} product={p} index={i} />
          ))}
        </div>
      )}
    </div>
  );
}
