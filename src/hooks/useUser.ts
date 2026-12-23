"use client";

import { useEffect, useState } from "react";
import type { User } from "@supabase/supabase-js";
import { isDemoMode } from "@/lib/env";
import { createClient } from "@/lib/supabase/client";

// undefined while loading (and always in demo mode), null when signed out. For display only: anything
// that matters is enforced by row-level security or checked on the server.
export function useUser(): User | null | undefined {
  const [user, setUser] = useState<User | null | undefined>(undefined);

  useEffect(() => {
    if (isDemoMode) return;
    const { data } = createClient().auth.onAuthStateChange((_event, session) => {
      setUser(session?.user ?? null);
    });
    return () => data.subscription.unsubscribe();
  }, []);

  return user;
}
