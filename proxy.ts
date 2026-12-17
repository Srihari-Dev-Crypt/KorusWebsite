import { NextRequest, NextResponse } from "next/server";
import { createServerClient } from "@supabase/ssr";
import { configured, connection, supabaseUrl } from "./lib/supabase/config";
import { requestRejection } from "./lib/security/request";

export async function proxy(request: NextRequest) {
  const nonce = Buffer.from(crypto.randomUUID()).toString("base64");
  const development = process.env.NODE_ENV === "development";
  const external = configured ? new URL(supabaseUrl).origin : "";
  const socket = external.replace(/^http/, "ws");
  const policy = [
    "default-src 'self'",
    "script-src 'self' 'nonce-" +
      nonce +
      "' 'strict-dynamic'" +
      (development ? " 'unsafe-eval'" : ""),
    // Responsive charts and positional UI components use inline style properties.
    "style-src 'self' 'unsafe-inline'",
    "img-src 'self' data: blob: " + external + " https://ksac.kiit.ac.in/wp-content/uploads/2026/11/ksac-home-1.png",
    "connect-src 'self' " +
      external +
      " " +
      socket +
      (development ? " ws://localhost:* ws://127.0.0.1:*" : ""),
    "font-src 'self'",
    "object-src 'none'",
    "base-uri 'none'",
    "form-action 'self'",
    "frame-src 'self' https://challenges.cloudflare.com",
    "frame-ancestors 'none'",
    ...(development ? [] : ["upgrade-insecure-requests"]),
  ].join("; ");
  const rejected = requestRejection(request);
  if (rejected) return new NextResponse(null, {status:rejected,headers:{
    'Cache-Control':'private, no-store','Content-Security-Policy':policy,
    'X-Content-Type-Options':'nosniff',
  }});
  function next() {
    const headers = new Headers(request.headers);
    headers.set("Content-Security-Policy", policy);
    headers.set("x-nonce", nonce);
    const response = NextResponse.next({ request: { headers } });
    response.headers.set("Content-Security-Policy", policy);
    response.headers.set("Cache-Control", "private, no-store");
    return response;
  }
  let response = next();
  if (request.nextUrl.pathname === '/api/practice') return response;
  if (request.nextUrl.pathname === '/practice/login') return response;
  if (development && request.nextUrl.pathname === '/practice') {
    return response;
  }
  if (!configured) return response;
  const db = createServerClient(...connection(), {
    cookieOptions: {secure: request.nextUrl.protocol === 'https:', sameSite: 'lax', path: '/'},
    cookies: {
      getAll: () => request.cookies.getAll(),
      setAll(changes) {
        for (const { name, value } of changes) request.cookies.set(name, value);
        response = next();
        for (const { name, value, options } of changes)
          response.cookies.set(name, value, options);
      },
    },
  });
  const {
    data: { user },
  } = await db.auth.getUser();
  const path = request.nextUrl.pathname;
  const publicAccess =
    path === "/login" ||
    path.startsWith("/login/") ||
    path.startsWith("/auth/") ||
    path === "/unauthorized";
  if (!user && !publicAccess) {
    const { data } = await db
      .from("archive_settings")
      .select("private_mode")
      .eq("id", 1)
      .maybeSingle();
    if (data?.private_mode || path.startsWith("/admin")) {
      const target = NextResponse.redirect(new URL("/login", request.url));
      for (const cookie of response.cookies.getAll())
        target.cookies.set(cookie);
      target.headers.set("Cache-Control", "private, no-store");
      target.headers.set("Content-Security-Policy", policy);
      return target;
    }
  }
  return response;
}
export const config = {
  matcher: [
    "/((?!_next/static|_next/image|favicon.ico|.*\\.(?:svg|png|jpg|jpeg|webp|avif|woff2|ico)$).*)",
  ],
};
