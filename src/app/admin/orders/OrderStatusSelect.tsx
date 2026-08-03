"use client";

import { useRouter } from "next/navigation";
import { createClient } from "@/lib/supabase/client";

const STATUSES = ["pending", "paid", "shipped", "delivered", "failed", "cancelled"];

export default function OrderStatusSelect({ orderId, status }: { orderId: string; status: string }) {
  const supabase = createClient();
  const router = useRouter();

  return (
    <select
      defaultValue={status}
      className="label-caps border hairline bg-transparent px-2 py-1"
      onChange={async (e) => {
        await supabase.from("orders").update({ status: e.target.value }).eq("id", orderId);
        router.refresh();
      }}
    >
      {STATUSES.map((s) => (
        <option key={s} value={s}>{s}</option>
      ))}
    </select>
  );
}
