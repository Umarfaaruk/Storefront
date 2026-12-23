"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { createClient } from "@/lib/supabase/client";
import { ORDER_STATUSES, type OrderStatus } from "@/lib/types";

export default function OrderStatusSelect({
  orderId,
  status,
  readOnly,
}: {
  orderId: string;
  status: OrderStatus;
  readOnly: boolean;
}) {
  const router = useRouter();
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState(false);

  return (
    <>
      <select
        value={status}
        disabled={saving || readOnly}
        aria-label="Order status"
        className="label-caps border hairline bg-transparent px-2 py-1"
        onChange={async (e) => {
          setSaving(true);
          const { error } = await createClient()
            .from("orders")
            .update({ status: e.target.value })
            .eq("id", orderId);
          setSaving(false);
          setError(Boolean(error));
          router.refresh();
        }}
      >
        {ORDER_STATUSES.map((s) => (
          <option key={s} value={s}>{s}</option>
        ))}
      </select>
      {error && <p role="alert" className="mt-1 text-xs text-clay">Not saved, try again</p>}
    </>
  );
}
