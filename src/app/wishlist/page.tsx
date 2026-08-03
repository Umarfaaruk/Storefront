"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { createClient } from "@/lib/supabase/client";
import ProductCard from "@/components/ProductCard";
import type { Product } from "@/lib/types";

export default function WishlistPage() {
  const supabase = createClient();
  const [products, setProducts] = useState<Product[] | null>(null);
  const [signedIn, setSignedIn] = useState(true);

  useEffect(() => {
    (async () => {
      const {
        data: { user },
      } = await supabase.auth.getUser();
      if (!user) {
        setSignedIn(false);
        setProducts([]);
        return;
      }
      const { data } = await supabase
        .from("wishlist_items")
        .select("product:products(*)")
        .eq("user_id", user.id);
      setProducts(((data ?? []) as any[]).map((r) => r.product).filter(Boolean));
    })();
  }, [supabase]);

  if (products === null) return null;

  if (!signedIn) {
    return (
      <div className="mx-auto max-w-wrap px-6 py-24 text-center">
        <p className="label-caps mb-4">Sign in to view your saved items</p>
        <Link href="/login?next=/wishlist" className="font-display text-xl italic hover:text-clay">
          Sign in →
        </Link>
      </div>
    );
  }

  return (
    <div className="mx-auto max-w-wrap px-6 py-12">
      <h1 className="mb-8 border-b hairline pb-4 font-display text-3xl italic">Saved for later</h1>
      {products.length === 0 ? (
        <p className="label-caps py-16 text-center">Nothing saved yet.</p>
      ) : (
        <div className="grid grid-cols-2 gap-x-6 gap-y-10 md:grid-cols-4">
          {products.map((p, i) => (
            <ProductCard key={p.id} product={p} index={i} />
          ))}
        </div>
      )}
    </div>
  );
}
