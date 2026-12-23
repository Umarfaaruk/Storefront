import type { Metadata } from "next";
import Link from "next/link";
import { demoCategories, filterDemoProducts } from "@/lib/demo";
import { isDemoMode } from "@/lib/env";
import { createClient } from "@/lib/supabase/server";
import ProductCard from "@/components/ProductCard";
import type { Category, Product } from "@/lib/types";

export const metadata: Metadata = { title: "All Goods" };

type SearchParams = { category?: string | string[]; q?: string | string[] };

function first(value: string | string[] | undefined) {
  return Array.isArray(value) ? value[0] : value;
}

async function getCatalog(category?: string, q?: string) {
  if (isDemoMode) {
    const activeCategory = demoCategories.find((c) => c.slug === category);
    const products = filterDemoProducts({ category: activeCategory?.id, q });
    return { categories: demoCategories, activeCategory, products };
  }

  const supabase = await createClient();
  const { data: categories } = await supabase
    .from("categories")
    .select("*")
    .order("name")
    .overrideTypes<Category[], { merge: false }>();
  const activeCategory = categories?.find((c) => c.slug === category);

  let query = supabase.from("products").select("*").eq("is_active", true);
  if (activeCategory) query = query.eq("category_id", activeCategory.id);
  if (q) {
    // Escape LIKE wildcards so "100%" searches for the literal text.
    query = query.ilike("name", `%${q.replace(/[\\%_]/g, "\\$&")}%`);
  }

  const { data: products, error } = await query
    .order("created_at", { ascending: false })
    .overrideTypes<Product[], { merge: false }>();
  if (error) throw new Error(`Loading products failed: ${error.message}`);
  return { categories: categories ?? [], activeCategory, products };
}

export default async function ProductsPage({
  searchParams,
}: {
  searchParams: Promise<SearchParams>;
}) {
  const params = await searchParams;
  const q = first(params.q)?.trim();
  const { categories, activeCategory, products } = await getCatalog(first(params.category), q);

  return (
    <div className="mx-auto max-w-wrap px-6 py-12">
      <div className="mb-8 flex flex-col gap-6 border-b hairline pb-6 md:flex-row md:items-end md:justify-between">
        <div>
          <p className="label-caps mb-2">Full Catalog</p>
          <h1 className="font-display text-4xl italic">
            {activeCategory?.name ?? "All Goods"}
          </h1>
        </div>

        <form className="flex gap-2" action="/products" method="get">
          {activeCategory && (
            <input type="hidden" name="category" value={activeCategory.slug} />
          )}
          <input
            type="search"
            aria-label="Search products"
            name="q"
            defaultValue={q}
            placeholder="Search products…"
            className="border hairline bg-transparent px-3 py-2 label-caps normal-case placeholder:text-ink/40"
          />
          <button className="label-caps border hairline px-4 py-2 hover:bg-ink hover:text-paper">
            Search
          </button>
        </form>
      </div>

      <div className="mb-8 flex flex-wrap gap-3 label-caps">
        <Link
          href="/products"
          className={!activeCategory ? "text-clay" : "hover:text-clay"}
        >
          All
        </Link>
        {categories.map((c) => (
          <Link
            key={c.id}
            href={`/products?category=${c.slug}`}
            className={activeCategory?.id === c.id ? "text-clay" : "hover:text-clay"}
          >
            {c.name}
          </Link>
        ))}
      </div>

      {products.length > 0 ? (
        <div className="grid grid-cols-2 gap-x-6 gap-y-10 md:grid-cols-4">
          {products.map((p, i) => (
            <ProductCard key={p.id} product={p} index={i} />
          ))}
        </div>
      ) : (
        <p className="label-caps py-24 text-center">No products match this view.</p>
      )}
    </div>
  );
}
