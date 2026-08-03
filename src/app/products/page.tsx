import { createClient } from "@/lib/supabase/server";
import ProductCard from "@/components/ProductCard";
import type { Category, Product } from "@/lib/types";
import Link from "next/link";

export default async function ProductsPage({
  searchParams,
}: {
  searchParams: { category?: string; q?: string };
}) {
  const supabase = createClient();

  const { data: categories } = await supabase
    .from("categories")
    .select("*")
    .order("name");

  let query = supabase.from("products").select("*").eq("is_active", true);

  if (searchParams.category) {
    const cat = (categories as Category[] | null)?.find(
      (c) => c.slug === searchParams.category
    );
    if (cat) query = query.eq("category_id", cat.id);
  }
  if (searchParams.q) {
    query = query.ilike("name", `%${searchParams.q}%`);
  }

  const { data: products } = await query.order("created_at", { ascending: false });

  return (
    <div className="mx-auto max-w-wrap px-6 py-12">
      <div className="mb-8 flex flex-col gap-6 border-b hairline pb-6 md:flex-row md:items-end md:justify-between">
        <div>
          <p className="label-caps mb-2">Full Catalog</p>
          <h1 className="font-display text-4xl italic">
            {searchParams.category
              ? (categories as Category[] | null)?.find((c) => c.slug === searchParams.category)
                  ?.name ?? "All Goods"
              : "All Goods"}
          </h1>
        </div>

        <form className="flex gap-2" action="/products" method="get">
          {searchParams.category && (
            <input type="hidden" name="category" value={searchParams.category} />
          )}
          <input
            type="text"
            name="q"
            defaultValue={searchParams.q}
            placeholder="Search products…"
            className="border hairline bg-transparent px-3 py-2 label-caps normal-case placeholder:text-ink/40 focus:outline-none"
          />
          <button className="label-caps border hairline px-4 py-2 hover:bg-ink hover:text-paper">
            Search
          </button>
        </form>
      </div>

      <div className="mb-8 flex flex-wrap gap-3 label-caps">
        <Link
          href="/products"
          className={!searchParams.category ? "text-clay" : "hover:text-clay"}
        >
          All
        </Link>
        {(categories as Category[] | null)?.map((c) => (
          <Link
            key={c.id}
            href={`/products?category=${c.slug}`}
            className={searchParams.category === c.slug ? "text-clay" : "hover:text-clay"}
          >
            {c.name}
          </Link>
        ))}
      </div>

      {products && products.length > 0 ? (
        <div className="grid grid-cols-2 gap-x-6 gap-y-10 md:grid-cols-4">
          {(products as Product[]).map((p, i) => (
            <ProductCard key={p.id} product={p} index={i} />
          ))}
        </div>
      ) : (
        <p className="label-caps py-24 text-center">No products match this view.</p>
      )}
    </div>
  );
}
