import Link from "next/link";
import Notice from "@/components/Notice";

export default function NotFound() {
  return (
    <Notice title="Page not found">
      <p className="text-ink/70">This page doesn&apos;t exist, or the product is no longer sold.</p>
      <Link href="/products" className="font-display text-xl italic hover:text-clay">
        Browse the catalog →
      </Link>
    </Notice>
  );
}
