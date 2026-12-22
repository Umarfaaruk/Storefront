import { NextResponse, type NextRequest } from "next/server";
import { isSupabaseConfigured } from "@/lib/env";
import { updateSession } from "@/lib/supabase/proxy";

export async function proxy(request: NextRequest) {
  if (!isSupabaseConfigured) {
    if (request.nextUrl.pathname.startsWith("/api/")) {
      return NextResponse.json({ error: "The store is not configured yet" }, { status: 503 });
    }
    return NextResponse.rewrite(new URL("/setup", request.url));
  }
  return updateSession(request);
}

export const config = {
  matcher: [
    // Everything except static files and the Razorpay webhook, which has no session.
    "/((?!_next/static|_next/image|api/razorpay/webhook|favicon.ico|.*\\.(?:svg|png|jpg|jpeg|gif|webp)$).*)",
  ],
};
