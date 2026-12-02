import Link from "next/link";
import "../admin/admin.css";
export const metadata = { title: "Access restricted | KORUS" };
export default function Unauthorized() {
  return (
    <div className="ka-auth">
      <section className="ka-auth-card">
        <p className="ka-kicker">ARCHIVE ACCESS</p>
        <h1>Access restricted.</h1>
        <p className="ka-muted">
          This workspace requires a verified administrator account.
        </p>
        <Link className="ka-primary" href="/">
          Return to archive
        </Link>{" "}
        <Link className="ka-link" href="/login">
          Manage sign-in
        </Link>
      </section>
    </div>
  );
}
