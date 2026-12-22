"use client";

import { useRouter } from "next/navigation";
import { createClient } from "@/lib/supabase/client";

export default function SignOutButton() {
  const router = useRouter();

  return (
    <button
      className="label-caps hover:text-clay"
      onClick={async () => {
        await createClient().auth.signOut({ scope: "local" });
        router.push("/");
        router.refresh();
      }}
    >
      Sign out
    </button>
  );
}
