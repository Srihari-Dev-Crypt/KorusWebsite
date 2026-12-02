import { createBrowserClient } from "@supabase/ssr";
import { connection } from "./config";

export function createClient() {
  return createBrowserClient(...connection(), {cookieOptions:{
    secure: typeof window !== 'undefined' ? window.location.protocol === 'https:' : process.env.NODE_ENV === 'production',
    sameSite:'lax', path:'/',
  }});
}
