import { NextRequest, NextResponse } from "next/server";
import { createClient } from "../../../lib/supabase/server";
import { configured } from "../../../lib/supabase/config";

function confirmationRedirect(destination: URL) {
  const response = NextResponse.redirect(destination);
  response.headers.set("Cache-Control", "private, no-store");
  response.headers.set("Referrer-Policy", "no-referrer");
  return response;
}

export async function GET(request: NextRequest) {
  const params = request.nextUrl.searchParams;
  const token = params.get("token_hash");
  const type = params.get("type");
  const code = params.get("code");
  if (configured) {
    const db = await createClient();
    const next = new URL(
      type === "recovery" || params.get("next") === "reset"
        ? "/login?step=reset"
        : params.get('next')==='practice'?'/practice':"/login",
      request.url,
    );
    if (
      token &&
      (type === "recovery" ||
        type === "invite" ||
        type === "email" ||
        type === "signup")
    ) {
      const { error } = await db.auth.verifyOtp({ token_hash: token, type });
      if (!error)
        return confirmationRedirect(
          type === "invite" ? new URL("/login?step=reset", request.url) : next,
        );
    } else if (code && !(await db.auth.exchangeCodeForSession(code)).error)
      return confirmationRedirect(next);
  }
  return confirmationRedirect(new URL("/login?notice=expired", request.url));
}
