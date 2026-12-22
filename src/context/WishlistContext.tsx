"use client";

import { createContext, useContext, useEffect, useState, type ReactNode } from "react";
import { usePathname, useRouter } from "next/navigation";
import { useUser } from "@/hooks/useUser";
import { createClient } from "@/lib/supabase/client";

type WishlistContextValue = {
  productIds: ReadonlySet<string>;
  toggle: (productId: string) => Promise<void>;
};

type Saved = { userId: string; ids: ReadonlySet<string> };

const NONE: ReadonlySet<string> = new Set();
const WishlistContext = createContext<WishlistContextValue | null>(null);

export function WishlistProvider({ children }: { children: ReactNode }) {
  const router = useRouter();
  const pathname = usePathname();
  const userId = useUser()?.id;
  const [saved, setSaved] = useState<Saved | null>(null);

  // Reload whenever a different person signs in.
  useEffect(() => {
    if (!userId) return;
    let cancelled = false;
    createClient()
      .from("wishlist_items")
      .select("product_id")
      .eq("user_id", userId)
      .then(({ data }) => {
        if (!cancelled) setSaved({ userId, ids: new Set((data ?? []).map((r) => r.product_id)) });
      });
    return () => {
      cancelled = true;
    };
  }, [userId]);

  const productIds = saved && saved.userId === userId ? saved.ids : NONE;

  async function toggle(productId: string) {
    if (!userId) {
      router.push(`/login?next=${encodeURIComponent(pathname)}`);
      return;
    }

    const isSaved = productIds.has(productId);
    const table = createClient().from("wishlist_items");
    const { error } = isSaved
      ? await table.delete().eq("user_id", userId).eq("product_id", productId)
      : await table.upsert(
          { user_id: userId, product_id: productId },
          { onConflict: "user_id,product_id", ignoreDuplicates: true }
        );
    if (error) {
      console.error("Could not update saved items", error.message);
      return;
    }

    setSaved((prev) => {
      const ids = new Set(prev?.userId === userId ? prev.ids : NONE);
      if (isSaved) ids.delete(productId);
      else ids.add(productId);
      return { userId, ids };
    });
  }

  return (
    <WishlistContext.Provider value={{ productIds, toggle }}>{children}</WishlistContext.Provider>
  );
}

export function useWishlist() {
  const ctx = useContext(WishlistContext);
  if (!ctx) throw new Error("useWishlist must be used within a WishlistProvider");
  return ctx;
}
