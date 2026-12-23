import Link from "next/link";
import Notice from "@/components/Notice";

// Shown in place of sign-in, sign-up and account pages in demo mode.
export default function AccountsOff() {
  return (
    <Notice title="No sign-in needed">
      <p className="text-ink/70">
        Accounts are switched off in this demo. You can shop and check out as a guest, or look at
        the admin dashboard.
      </p>
      <Link href="/products" className="font-display text-xl italic hover:text-clay">
        Browse the catalog →
      </Link>
      <Link href="/admin" className="font-display text-xl italic hover:text-clay">
        Open the admin dashboard →
      </Link>
    </Notice>
  );
}
