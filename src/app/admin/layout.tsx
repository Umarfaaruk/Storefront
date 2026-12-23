import type { Metadata } from "next";
import Link from "next/link";
import { redirect } from "next/navigation";
import { isDemoMode } from "@/lib/env";
import { createClient } from "@/lib/supabase/server";

export const metadata: Metadata = { title: "Admin", robots: { index: false } };

async function requireAdmin() {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) redirect("/login?next=/admin");

  const { data: profile } = await supabase
    .from("profiles")
    .select("role")
    .eq("id", user.id)
    .single();

  if (profile?.role !== "admin") redirect("/");
}

export default async function AdminLayout({ children }: { children: React.ReactNode }) {
  if (!isDemoMode) await requireAdmin();

  return (
    <div className="mx-auto flex max-w-wrap flex-col gap-8 px-6 py-12 md:flex-row md:gap-10">
      <aside className="flex-shrink-0 border-b hairline pb-4 md:w-48 md:border-b-0 md:border-r md:pb-0 md:pr-6">
        <p className="label-caps mb-4 text-clay">Admin</p>
        <nav className="flex gap-6 label-caps md:flex-col md:gap-3">
          <Link href="/admin/products" className="hover:text-clay">Products</Link>
          <Link href="/admin/orders" className="hover:text-clay">Orders</Link>
        </nav>
      </aside>
      <div className="min-w-0 flex-1 overflow-x-auto">
        {isDemoMode && (
          <p className="mb-6 border hairline px-4 py-3 text-sm text-ink/70">
            Read-only preview with sample data. In the real store only admins can open this page.
          </p>
        )}
        {children}
      </div>
    </div>
  );
}
