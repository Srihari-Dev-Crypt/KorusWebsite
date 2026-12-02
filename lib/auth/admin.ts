import { redirect } from "next/navigation";
import { configured } from "../supabase/config";
import { createClient } from "../supabase/server";

export async function requireAdmin() {
  if (!configured) redirect("/login");
  const db = await createClient();
  const {
    data: { user },
  } = await db.auth.getUser();
  if (!user?.email_confirmed_at) redirect("/login");
  const { data: allowed } = await db.rpc("is_admin");
  if (!allowed) {
    const { data: administrator } = await db.rpc("has_admin_role");
    redirect(administrator ? "/login?step=verify" : "/unauthorized");
  }
  return db;
}
import 'server-only';
