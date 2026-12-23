import Link from "next/link";
import { demoProducts } from "@/lib/demo";
import { isDemoMode } from "@/lib/env";
import { createClient } from "@/lib/supabase/server";
import { formatPaise, type Product } from "@/lib/types";
import DeleteProductButton from "./DeleteProductButton";

async function getProducts(): Promise<Product[]> {
  if (isDemoMode) return demoProducts;

  const supabase = await createClient();
  const { data, error } = await supabase
    .from("products")
    .select("*")
    .order("created_at", { ascending: false })
    .overrideTypes<Product[], { merge: false }>();
  if (error) throw new Error(`Loading products failed: ${error.message}`);
  return data;
}

export default async function AdminProductsPage() {
  const products = await getProducts();

  return (
    <div>
      <div className="mb-6 flex items-center justify-between border-b hairline pb-3">
        <h1 className="font-display text-2xl italic">Products</h1>
        {!isDemoMode && (
          <Link href="/admin/products/new" className="label-caps bg-ink px-4 py-2 text-paper hover:bg-moss">
            + Add product
          </Link>
        )}
      </div>

      <table className="w-full text-left text-sm">
        <thead>
          <tr className="label-caps border-b hairline">
            <th className="py-2">Name</th>
            <th className="py-2">Price</th>
            <th className="py-2">Stock</th>
            <th className="py-2">Active</th>
            <th className="py-2"></th>
          </tr>
        </thead>
        <tbody>
          {products.map((p) => (
            <tr key={p.id} className="border-b hairline">
              <td className="py-3">{p.name}</td>
              <td className="price-tag py-3">{formatPaise(p.price_paise)}</td>
              <td className="py-3">{p.stock}</td>
              <td className="py-3">{p.is_active ? "Yes" : "No"}</td>
              <td className="py-3 text-right">
                {!isDemoMode && (
                  <>
                    <Link href={`/admin/products/${p.id}/edit`} className="label-caps mr-4 hover:text-clay">
                      Edit
                    </Link>
                    <DeleteProductButton productId={p.id} />
                  </>
                )}
              </td>
            </tr>
          ))}
        </tbody>
      </table>
      {products.length === 0 && (
        <p className="label-caps py-12 text-center">No products yet.</p>
      )}
    </div>
  );
}
