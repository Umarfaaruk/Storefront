import Link from "next/link";

export default function DemoBanner() {
  return (
    <p className="bg-moss px-6 py-2 text-center text-sm text-paper">
      Demo store: sample products, no real orders or payments.{" "}
      <Link href="/admin" className="whitespace-nowrap underline">See the admin side</Link>
    </p>
  );
}
