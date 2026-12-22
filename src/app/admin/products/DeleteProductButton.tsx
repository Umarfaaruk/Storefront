"use client";

import { useRouter } from "next/navigation";
import { createClient } from "@/lib/supabase/client";

export default function DeleteProductButton({ productId }: { productId: string }) {
  const router = useRouter();

  return (
    <button
      className="label-caps hover:text-clay"
      onClick={async () => {
        if (!confirm("Delete this product? This cannot be undone.")) return;
        const { error } = await createClient().from("products").delete().eq("id", productId);
        if (error) {
          alert(`Could not delete: ${error.message}`);
          return;
        }
        router.refresh();
      }}
    >
      Delete
    </button>
  );
}
