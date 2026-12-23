import { redirect } from "next/navigation";
import { isDemoMode } from "@/lib/env";
import { createClient } from "@/lib/supabase/server";
import ProductForm from "../ProductForm";

export default async function NewProductPage() {
  if (isDemoMode) redirect("/admin/products");

  const supabase = await createClient();
  const { data: categories } = await supabase.from("categories").select("*").order("name");

  return (
    <div>
      <h1 className="mb-6 border-b hairline pb-3 font-display text-2xl italic">Add product</h1>
      <ProductForm categories={categories ?? []} />
    </div>
  );
}
