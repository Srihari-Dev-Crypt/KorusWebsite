import Link from "next/link";
import { redirect } from "next/navigation";
import { LockKeyhole } from "lucide-react";
import { configured } from "../../lib/supabase/config";
import { createClient } from "../../lib/supabase/server";
import { logout } from "../admin/actions";
import { LoginPanel } from "./panel";
import "../admin/admin.css";

export const metadata = { title: "Archive sign in" };
export default async function Login({
  searchParams,
}: {
  searchParams: Promise<Record<string, string | undefined>>;
}) {
  const query = await searchParams;
  const db = configured ? await createClient() : null;
  const user = db ? (await db.auth.getUser()).data.user : null;
  if (user?.email_confirmed_at && !query.step && db) {
    const { data: admin } = await db.rpc("has_admin_role");
    if (admin) {
      const { data: verified } = await db.rpc("is_admin");
      redirect(verified ? "/admin" : "/login?step=verify");
    }
  }
  const booking = query.next === "practice" && query.step === "forgot";
  const reset = query.step === "reset";
  const active = Boolean(user && !query.step);
  return (
    <div className="ka-auth">
      <section className="ka-auth-card">
        <span className="ka-glyph">
          <img src="/images/korus-logo.png" alt="KORUS Music and Dance Society" width={80} height={80} style={{borderRadius:12}} />
        </span>
        <p className="ka-kicker">KORUS / {booking ? "BOOK A SLOT" : reset ? "ACCOUNT RECOVERY" : "ARCHIVE ACCESS"}</p>
        <h1>{booking ? "Forgot password?" : reset ? "Reset your password" : active ? "Your workspace." : "Welcome back."}</h1>
        <p className="ka-muted">
          {booking ? "Enter the approved email you use for Book a Slot. Open the link in your inbox to choose a new password." : reset ? "Choose a unique password of 15 to 128 characters." : active
            ? "Your society account is signed in."
            : "Sign in with your society account to access your workspace."}
        </p>
        {active ? (
          <div className="ka-stack">
            <Link href="/admin" className="ka-primary">
              Administrator workspace
            </Link>
            <Link href="/">Browse archive</Link>
          </div>
        ) : (
          <LoginPanel
            configured={configured}
            step={booking ? "booking-forgot" : query.step === "booking-forgot" ? undefined : query.step}
            expired={query.notice === "expired"}
          />
        )}
        {user && (
          <form action={logout}>
            <button className="ka-link">Sign out of all sessions</button>
          </form>
        )}
      </section>
    </div>
  );
}

