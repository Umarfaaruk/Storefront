"use client";

import Link from "next/link";
import { useCart } from "@/context/CartContext";
import { useUser } from "@/hooks/useUser";
import { NAV_LINKS } from "@/lib/constants";
import { isDemoMode } from "@/lib/env";

export default function Header() {
  const { itemCount } = useCart();
  const user = useUser();

  const links = NAV_LINKS.map((link) => (
    <Link key={link.href} href={link.href} className="whitespace-nowrap hover:text-clay">
      {link.label}
    </Link>
  ));

  return (
    <header className="border-b hairline sticky top-0 z-30 bg-paper/95 backdrop-blur">
      <div className="mx-auto flex max-w-wrap items-center justify-between px-6 py-5">
        <Link href="/" className="font-display text-xl italic tracking-tight">
          Storefront
        </Link>

        <nav aria-label="Categories" className="hidden gap-8 label-caps md:flex">
          {links}
        </nav>

        <div className="flex items-center gap-4 label-caps md:gap-5">
          <Link href="/wishlist" className="hover:text-clay">Saved</Link>
          {!isDemoMode && (
            <Link href={user ? "/account" : "/login"} className="whitespace-nowrap hover:text-clay">
              {user ? "Account" : "Sign in"}
            </Link>
          )}
          <Link href="/cart" className="flex items-center gap-1.5 hover:text-clay">
            Cart
            <span className="price-tag rounded-full bg-moss px-1.5 py-0.5 text-[11px] text-paper">
              {itemCount}
            </span>
          </Link>
        </div>
      </div>

      <nav
        aria-label="Categories"
        className="flex gap-6 overflow-x-auto border-t hairline px-6 py-3 label-caps md:hidden"
      >
        {links}
      </nav>
    </header>
  );
}
