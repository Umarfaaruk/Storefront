// NEXT_PUBLIC_* values are inlined at build time, so they must be referenced
// by their full name here rather than looked up dynamically.
export const SUPABASE_URL = process.env.NEXT_PUBLIC_SUPABASE_URL ?? "";
export const SUPABASE_ANON_KEY = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY ?? "";

// Without Supabase keys the store runs as a demo: sample products, a simulated
// payment and a read-only admin preview. Adding the keys and rebuilding switches
// it to the real store.
export const isDemoMode = !SUPABASE_URL || !SUPABASE_ANON_KEY;
