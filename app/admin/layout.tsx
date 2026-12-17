import Link from "next/link";
import { ShieldCheck, LogOut } from "lucide-react";
import { requireAdmin } from "../../lib/auth/admin";
import { logout } from "./actions";
import "./admin.css";
export const dynamic = "force-dynamic";
export const metadata = { title: "Administration | KORUS" };
export default async function AdminLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  await requireAdmin();
  return (
    <section className="ka-work">
      <div className="ka-toolbar">
        <span className="ka-kicker">
          <ShieldCheck size={16} /> ADMINISTRATOR WORKSPACE
        </span>
        <form action={logout}>
          <button className="ka-link">
            <LogOut size={14} /> Sign out
          </button>
        </form>
      </div>
      <nav className="ka-tabs" aria-label="Administration">
        <Link href="/admin">Records</Link><Link href="/admin/members">Members</Link>
        <Link href="/admin/crews">Crew profiles</Link>
        <Link href="/practice">Practice Hub</Link>
        <Link href="/admin/import">Import & export</Link>
        <Link href="/admin/logs">Activity log</Link>
        <Link href="/admin/trash">Trash</Link>
        <Link href="/admin/settings">Access</Link>
        <Link href="/admin/gallery">Gallery</Link>
        <Link href="/admin/recruitment">Recruitment</Link>
      </nav>
      {children}
    </section>
  );
}

