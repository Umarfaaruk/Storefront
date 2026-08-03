import Image from "next/image";
import { notFound } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import type { Product } from "@/lib/types";
import AddToCartForm from "./AddToCartForm";

export default async function ProductDetailPage({ params }: { params: { slug: string } }) {
  const supabase = createClient();
  const { data: product } = await supabase
    .from("products")
    .select("*")
    .eq("slug", params.slug)
    .eq("is_active", true)
    .single();

  if (!product) notFound();
  const p = product as Product;

  return (
    <div className="mx-auto max-w-wrap px-6 py-12">
      <div className="grid gap-10 md:grid-cols-2">
        <div className="relative aspect-[4/5] overflow-hidden bg-line">
          {p.images[0] ? (
            <Image src={p.images[0]} alt={p.name} fill className="object-cover" priority />
          ) : (
            <div className="flex h-full items-center justify-center label-caps">No image</div>
          )}
        </div>

        <div className="md:pt-6">
          <p className="label-caps mb-3">{p.stock > 0 ? "In stock" : "Out of stock"}</p>
          <h1 className="font-display text-4xl italic">{p.name}</h1>
          <p className="price-tag mt-4 text-xl">₹{(p.price_paise / 100).toLocaleString("en-IN")}</p>
          {p.description && (
            <p className="mt-6 max-w-md leading-relaxed text-ink/70">{p.description}</p>
          )}

          <AddToCartForm product={p} />
        </div>
      </div>
    </div>
  );
}
