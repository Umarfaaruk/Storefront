import { notFound, redirect } from "next/navigation";
import { isDemoMode } from "@/lib/env";
import { createClient } from "@/lib/supabase/server";
import ProductForm from "../../ProductForm";

export default async function EditProductPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  if (isDemoMode) redirect("/admin/products");

  const { id } = await params;
  const supabase = await createClient();
  const [{ data: categories }, { data: product }] = await Promise.all([
    supabase.from("categories").select("*").order("name"),
    supabase.from("products").select("*").eq("id", id).maybeSingle(),
  ]);

  if (!product) notFound();

  return (
    <div>
      <h1 className="mb-6 border-b hairline pb-3 font-display text-2xl italic">Edit product</h1>
      <ProductForm categories={categories ?? []} existing={product} />
    </div>
  );
}
