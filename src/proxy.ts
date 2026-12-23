import { NextResponse, type NextRequest } from "next/server";
import { isDemoMode } from "@/lib/env";
import { updateSession } from "@/lib/supabase/proxy";

export async function proxy(request: NextRequest) {
  if (isDemoMode) {
    if (request.nextUrl.pathname.startsWith("/api/")) {
      return NextResponse.json({ error: "Not available in demo mode" }, { status: 503 });
    }
    return NextResponse.next();
  }
  return updateSession(request);
}

export const config = {
  matcher: [
    // Everything except static files and the Razorpay webhook, which has no session.
    "/((?!_next/static|_next/image|api/razorpay/webhook|favicon.ico|.*\\.(?:svg|png|jpg|jpeg|gif|webp)$).*)",
  ],
};
