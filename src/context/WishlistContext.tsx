"use client";

import { createContext, useContext, useEffect, useState, type ReactNode } from "react";
import { usePathname, useRouter } from "next/navigation";
import { useUser } from "@/hooks/useUser";
import { isDemoMode } from "@/lib/env";
import { createClient } from "@/lib/supabase/client";

type WishlistContextValue = {
  productIds: ReadonlySet<string>;
  toggle: (productId: string) => Promise<void>;
};

type Saved = { userId: string; ids: ReadonlySet<string> };

const NONE: ReadonlySet<string> = new Set();
const DEMO_STORAGE_KEY = "storefront:demo-saved";

async function loadSavedIds(userId: string): Promise<string[]> {
  if (isDemoMode) {
    try {
      const value: unknown = JSON.parse(window.localStorage.getItem(DEMO_STORAGE_KEY) ?? "[]");
      return Array.isArray(value) ? value.filter((id) => typeof id === "string") : [];
    } catch {
      return [];
    }
  }
  const { data } = await createClient()
    .from("wishlist_items")
    .select("product_id")
    .eq("user_id", userId);
  return (data ?? []).map((r) => r.product_id);
}

// Returns an error message, or null when saved.
async function storeSaved(
  userId: string,
  productId: string,
  save: boolean,
  current: ReadonlySet<string>
): Promise<string | null> {
  if (isDemoMode) {
    const ids = [...current].filter((id) => id !== productId);
    if (save) ids.push(productId);
    try {
      window.localStorage.setItem(DEMO_STORAGE_KEY, JSON.stringify(ids));
    } catch {
      // Storage blocked: the item stays saved until the tab closes.
    }
    return null;
  }
  const table = createClient().from("wishlist_items");
  const { error } = save
    ? await table.upsert(
        { user_id: userId, product_id: productId },
        { onConflict: "user_id,product_id", ignoreDuplicates: true }
      )
    : await table.delete().eq("user_id", userId).eq("product_id", productId);
  return error?.message ?? null;
}

const WishlistContext = createContext<WishlistContextValue | null>(null);

export function WishlistProvider({ children }: { children: ReactNode }) {
  const router = useRouter();
  const pathname = usePathname();
  const signedInId = useUser()?.id;
  const userId = isDemoMode ? "demo" : signedInId; // the demo saves items without an account
  const [saved, setSaved] = useState<Saved | null>(null);

  // Reload whenever a different person signs in.
  useEffect(() => {
    if (!userId) return;
    let cancelled = false;
    loadSavedIds(userId).then((ids) => {
      if (!cancelled) setSaved({ userId, ids: new Set(ids) });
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
    const error = await storeSaved(userId, productId, !isSaved, productIds);
    if (error) {
      console.error("Could not update saved items", error);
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
