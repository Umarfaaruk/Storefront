import { NextResponse, type NextRequest } from "next/server";
import { safeRedirectPath } from "@/lib/safe-redirect";
import { createClient } from "@/lib/supabase/server";

// Supabase sends people here from the confirmation email. Add
// https://YOUR-DOMAIN/auth/callback under Authentication > URL Configuration.
export async function GET(request: NextRequest) {
  const { searchParams } = request.nextUrl;
  const code = searchParams.get("code");
  const redirectTo = (path: string) => NextResponse.redirect(new URL(path, request.url));

  if (code) {
    const supabase = await createClient();
    const { error } = await supabase.auth.exchangeCodeForSession(code);
    if (!error) return redirectTo(safeRedirectPath(searchParams.get("next")));
  }
  return redirectTo("/login?error=confirm");
}
