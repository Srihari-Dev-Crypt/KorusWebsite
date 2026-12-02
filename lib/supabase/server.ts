import { createServerClient } from "@supabase/ssr";
import { cookies } from "next/headers";
import { connection } from "./config";

export async function createClient() {
  const jar = await cookies();
  return createServerClient(...connection(), {
    cookieOptions: {secure: process.env.NODE_ENV === 'production' && connection()[0].startsWith('https:'), sameSite:'lax', path:'/'},
    cookies: {
      getAll: () => jar.getAll(),
      setAll(updates) {
        // Server Components read the refreshed request cookies supplied by the proxy.
        try {
          for (const { name, value, options } of updates)
            jar.set(name, value, options);
        } catch {
          /* Cookies are read-only in a Server Component. */
        }
      },
    },
  });
}
import 'server-only';
