"use client";

import { useRouter } from "next/navigation";
import { createClient } from "@/lib/supabase/client";

export default function DeleteProductButton({ productId }: { productId: string }) {
  const supabase = createClient();
  const router = useRouter();

  return (
    <button
      className="label-caps hover:text-clay"
      onClick={async () => {
        if (!confirm("Delete this product? This cannot be undone.")) return;
        await supabase.from("products").delete().eq("id", productId);
        router.refresh();
      }}
    >
      Delete
    </button>
  );
}
