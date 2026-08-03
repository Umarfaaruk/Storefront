"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { createClient } from "@/lib/supabase/client";
import type { Category, Product } from "@/lib/types";

function slugify(input: string) {
  return input
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/(^-|-$)+/g, "");
}

export default function ProductForm({
  categories,
  existing,
}: {
  categories: Category[];
  existing?: Product;
}) {
  const supabase = createClient();
  const router = useRouter();

  const [name, setName] = useState(existing?.name ?? "");
  const [description, setDescription] = useState(existing?.description ?? "");
  const [price, setPrice] = useState(existing ? existing.price_paise / 100 : 0);
  const [compareAt, setCompareAt] = useState(
    existing?.compare_at_price_paise ? existing.compare_at_price_paise / 100 : ""
  );
  const [categoryId, setCategoryId] = useState(existing?.category_id ?? "");
  const [stock, setStock] = useState(existing?.stock ?? 0);
  const [isActive, setIsActive] = useState(existing?.is_active ?? true);
  const [images, setImages] = useState<string[]>(existing?.images ?? []);
  const [uploading, setUploading] = useState(false);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function handleImageUpload(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    if (!file) return;
    setUploading(true);
    setError(null);

    const path = `${crypto.randomUUID()}-${file.name}`;
    const { error: uploadError } = await supabase.storage
      .from("product-images")
      .upload(path, file);

    if (uploadError) {
      setError(uploadError.message);
      setUploading(false);
      return;
    }

    const { data } = supabase.storage.from("product-images").getPublicUrl(path);
    setImages((prev) => [...prev, data.publicUrl]);
    setUploading(false);
  }

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setSaving(true);
    setError(null);

    const payload = {
      name,
      slug: existing?.slug ?? slugify(name),
      description,
      price_paise: Math.round(Number(price) * 100),
      compare_at_price_paise: compareAt ? Math.round(Number(compareAt) * 100) : null,
      category_id: categoryId || null,
      stock: Number(stock),
      is_active: isActive,
      images,
    };

    const query = existing
      ? supabase.from("products").update(payload).eq("id", existing.id)
      : supabase.from("products").insert(payload);

    const { error: saveError } = await query;
    setSaving(false);

    if (saveError) return setError(saveError.message);
    router.push("/admin/products");
    router.refresh();
  }

  return (
    <form onSubmit={handleSubmit} className="flex max-w-xl flex-col gap-4">
      <label className="label-caps flex flex-col gap-1">
        Name
        <input required value={name} onChange={(e) => setName(e.target.value)} className="border hairline bg-transparent px-3 py-2 normal-case" />
      </label>

      <label className="label-caps flex flex-col gap-1">
        Description
        <textarea value={description ?? ""} onChange={(e) => setDescription(e.target.value)} rows={4} className="border hairline bg-transparent px-3 py-2 normal-case" />
      </label>

      <div className="grid grid-cols-2 gap-4">
        <label className="label-caps flex flex-col gap-1">
          Price (₹)
          <input type="number" step="0.01" min={0} required value={price} onChange={(e) => setPrice(Number(e.target.value))} className="border hairline bg-transparent px-3 py-2 normal-case" />
        </label>
        <label className="label-caps flex flex-col gap-1">
          Compare-at price (₹, optional)
          <input type="number" step="0.01" min={0} value={compareAt} onChange={(e) => setCompareAt(e.target.value)} className="border hairline bg-transparent px-3 py-2 normal-case" />
        </label>
      </div>

      <div className="grid grid-cols-2 gap-4">
        <label className="label-caps flex flex-col gap-1">
          Category
          <select value={categoryId} onChange={(e) => setCategoryId(e.target.value)} className="border hairline bg-transparent px-3 py-2 normal-case">
            <option value="">None</option>
            {categories.map((c) => (
              <option key={c.id} value={c.id}>{c.name}</option>
            ))}
          </select>
        </label>
        <label className="label-caps flex flex-col gap-1">
          Stock
          <input type="number" min={0} required value={stock} onChange={(e) => setStock(Number(e.target.value))} className="border hairline bg-transparent px-3 py-2 normal-case" />
        </label>
      </div>

      <label className="label-caps flex items-center gap-2">
        <input type="checkbox" checked={isActive} onChange={(e) => setIsActive(e.target.checked)} />
        Active (visible in store)
      </label>

      <div>
        <p className="label-caps mb-2">Images</p>
        <div className="mb-2 flex flex-wrap gap-2">
          {images.map((src) => (
            // eslint-disable-next-line @next/next/no-img-element
            <img key={src} src={src} alt="" className="h-20 w-16 object-cover" />
          ))}
        </div>
        <input type="file" accept="image/*" onChange={handleImageUpload} disabled={uploading} />
        {uploading && <p className="label-caps mt-1">Uploading…</p>}
      </div>

      {error && <p className="text-sm text-clay">{error}</p>}

      <button disabled={saving} className="label-caps mt-2 bg-ink px-6 py-3 text-paper hover:bg-moss disabled:opacity-50">
        {saving ? "Saving…" : existing ? "Save changes" : "Create product"}
      </button>
    </form>
  );
}
