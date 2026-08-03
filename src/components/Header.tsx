"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { useCart } from "@/context/CartContext";
import { createClient } from "@/lib/supabase/client";

export default function Header() {
  const { itemCount } = useCart();
  const [signedIn, setSignedIn] = useState(false);
  const supabase = createClient();

  useEffect(() => {
    supabase.auth.getUser().then(({ data }) => setSignedIn(!!data.user));
    const { data: sub } = supabase.auth.onAuthStateChange((_event, session) => {
      setSignedIn(!!session?.user);
    });
    return () => sub.subscription.unsubscribe();
  }, [supabase]);

  return (
    <header className="border-b hairline sticky top-0 z-30 bg-paper/95 backdrop-blur">
      <div className="mx-auto flex max-w-wrap items-center justify-between px-6 py-5">
        <Link href="/" className="font-display text-xl italic tracking-tight">
          Storefront
        </Link>

        <nav className="hidden gap-8 label-caps md:flex">
          <Link href="/products" className="hover:text-clay">All Goods</Link>
          <Link href="/products?category=apparel" className="hover:text-clay">Apparel</Link>
          <Link href="/products?category=home-goods" className="hover:text-clay">Home Goods</Link>
          <Link href="/products?category=accessories" className="hover:text-clay">Accessories</Link>
        </nav>

        <div className="flex items-center gap-5 label-caps">
          <Link href="/wishlist" className="hover:text-clay">Saved</Link>
          <Link href={signedIn ? "/account" : "/login"} className="hover:text-clay">
            {signedIn ? "Account" : "Sign in"}
          </Link>
          <Link href="/cart" className="flex items-center gap-1.5 hover:text-clay">
            Cart
            <span className="price-tag rounded-full bg-moss px-1.5 py-0.5 text-[11px] text-paper">
              {itemCount}
            </span>
          </Link>
        </div>
      </div>
    </header>
  );
}
