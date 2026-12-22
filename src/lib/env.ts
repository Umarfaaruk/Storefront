// NEXT_PUBLIC_* values are inlined at build time, so they must be referenced
// by their full name here rather than looked up dynamically.
export const SUPABASE_URL = process.env.NEXT_PUBLIC_SUPABASE_URL ?? "";
export const SUPABASE_ANON_KEY = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY ?? "";

// Without these the app still builds; every page shows the /setup notice instead.
export const isSupabaseConfigured = Boolean(SUPABASE_URL && SUPABASE_ANON_KEY);
