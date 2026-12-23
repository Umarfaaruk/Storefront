import { cache } from "react";
import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { demoProducts } from "@/lib/demo";
import { isDemoMode } from "@/lib/env";
import { createClient } from "@/lib/supabase/server";
import { formatPaise, type Product } from "@/lib/types";
import AddToCartForm from "./AddToCartForm";
import ProductGallery from "./ProductGallery";

type Props = { params: Promise<{ slug: string }> };

// Cached per request, so the page and its metadata share one query.
const getProduct = cache(async (slug: string): Promise<Product | null> => {
  if (isDemoMode) return demoProducts.find((p) => p.slug === slug) ?? null;
  const supabase = await createClient();
  const { data, error } = await supabase
    .from("products")
    .select("*")
    .eq("slug", slug)
    .eq("is_active", true)
    .maybeSingle<Product>();
  if (error) throw new Error(`Loading product failed: ${error.message}`);
  return data;
});

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const product = await getProduct((await params).slug);
  if (!product) return {};
  const description = product.description ?? undefined;
  return {
    title: product.name,
    description,
    openGraph: { title: product.name, description, images: product.images.slice(0, 1) },
  };
}

export default async function ProductDetailPage({ params }: Props) {
  const product = await getProduct((await params).slug);
  if (!product) notFound();

  const { price_paise, compare_at_price_paise } = product;
  const onSale = compare_at_price_paise !== null && compare_at_price_paise > price_paise;

  return (
    <div className="mx-auto max-w-wrap px-6 py-12">
      <div className="grid gap-10 md:grid-cols-2">
        <ProductGallery images={product.images} name={product.name} />

        <div className="md:pt-6">
          <p className="label-caps mb-3">{product.stock > 0 ? "In stock" : "Out of stock"}</p>
          <h1 className="font-display text-4xl italic">{product.name}</h1>
          <p className="price-tag mt-4 text-xl">
            {formatPaise(price_paise)}
            {onSale && (
              <s className="ml-3 text-base text-ink/60">{formatPaise(compare_at_price_paise)}</s>
            )}
          </p>
          {product.description && (
            <p className="mt-6 max-w-md whitespace-pre-line leading-relaxed text-ink/70">
              {product.description}
            </p>
          )}

          <AddToCartForm product={product} />
        </div>
      </div>
    </div>
  );
}
