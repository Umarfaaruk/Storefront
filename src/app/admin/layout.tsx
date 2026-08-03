import Link from "next/link";
import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";

export default async function AdminLayout({ children }: { children: React.ReactNode }) {
  const supabase = createClient();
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

  return (
    <div className="mx-auto flex max-w-wrap gap-10 px-6 py-12">
      <aside className="w-48 flex-shrink-0 border-r hairline pr-6">
        <p className="label-caps mb-4 text-clay">Admin</p>
        <nav className="flex flex-col gap-3 label-caps">
          <Link href="/admin/products" className="hover:text-clay">Products</Link>
          <Link href="/admin/orders" className="hover:text-clay">Orders</Link>
        </nav>
      </aside>
      <div className="flex-1">{children}</div>
    </div>
  );
}
