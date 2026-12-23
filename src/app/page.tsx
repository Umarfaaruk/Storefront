import Link from "next/link";
import { demoProducts } from "@/lib/demo";
import { isDemoMode } from "@/lib/env";
import { createClient } from "@/lib/supabase/server";
import ProductCard from "@/components/ProductCard";
import type { Product } from "@/lib/types";

async function getNewestProducts(): Promise<Product[]> {
  if (isDemoMode) return demoProducts;
  const supabase = await createClient();
  const { data, error } = await supabase
    .from("products")
    .select("*")
    .eq("is_active", true)
    .order("created_at", { ascending: false })
    .limit(8);
  if (error) throw new Error(`Loading products failed: ${error.message}`);
  return data;
}

export default async function HomePage() {
  const products = await getNewestProducts();

  return (
    <div>
      <section className="mx-auto max-w-wrap px-6 pb-16 pt-20 md:pt-28">
        <p className="label-caps mb-4">Catalog No. 01 — New Arrivals</p>
        <h1 className="max-w-2xl font-display text-5xl italic leading-[1.05] md:text-7xl">
          Things worth keeping.
        </h1>
        <p className="mt-6 max-w-md text-ink/70">
          A small, considered catalog of goods — priced plainly, shipped
          carefully, no exceptions.
        </p>
        <Link
          href="/products"
          className="mt-8 inline-block border-b-2 border-moss font-display text-lg italic hover:text-moss"
        >
          Browse the full catalog →
        </Link>
      </section>

      <section className="mx-auto max-w-wrap px-6 pb-24">
        <div className="mb-6 flex items-baseline justify-between border-b hairline pb-3">
          <h2 className="font-display text-2xl">Recently added</h2>
          <Link href="/products" className="label-caps hover:text-clay">View all</Link>
        </div>
        {products.length > 0 ? (
          <div className="grid grid-cols-2 gap-x-6 gap-y-10 md:grid-cols-4">
            {products.map((p, i) => (
              <ProductCard key={p.id} product={p} index={i} />
            ))}
          </div>
        ) : (
          <p className="label-caps py-16 text-center">
            No products yet — add some from the admin dashboard.
          </p>
        )}
      </section>
    </div>
  );
}
