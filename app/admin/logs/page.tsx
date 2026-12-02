import Link from "next/link";
import { requireAdmin } from "../../../lib/auth/admin";
export const metadata = { title: "Activity log | KORUS" };
export default async function Logs({
  searchParams,
}: {
  searchParams: Promise<{ page?: string }>;
}) {
  const { page: q } = await searchParams;
  const page = Math.max(1, parseInt(q || "1") || 1);
  const db = await requireAdmin();
  const { data, error, count } = await db
    .from("audit_logs")
    .select(
      "id,actor_id,entity,action,record_id,created_at,status,before_values,after_values",
      { count: "exact" },
    )
    .order("created_at", { ascending: false })
    .order("id")
    .range((page - 1) * 25, page * 25 - 1);
  return (
    <>
      <header className="ka-heading">
        <div>
          <h1>Activity log</h1>
          <p>Database-recorded changes across the archive.</p>
        </div>
      </header>
      <div className="ka-table">
        {error ? (
          <p>Activity is unavailable.</p>
        ) : !data?.length ? (
          <p>No activity recorded.</p>
        ) : (
          data.map((r) => (
            <details className="ka-box" key={r.id}>
              <summary>
                {r.action} · {r.entity} ·{" "}
                {new Date(r.created_at).toLocaleString("en-IN", {
                  timeZone: "Asia/Kolkata",
                })}
              </summary>
              <small>
                Administrator {r.actor_id} · {r.status}
              </small>
              <p>Record {r.record_id}</p>
              <div className="ka-columns">
                <div>
                  <strong>Previous values</strong>
                  <pre>{JSON.stringify(r.before_values, null, 2)}</pre>
                </div>
                <div>
                  <strong>Updated values</strong>
                  <pre>{JSON.stringify(r.after_values, null, 2)}</pre>
                </div>
              </div>
            </details>
          ))
        )}
      </div>
      <div className="ka-inline">
        {page > 1 && (
          <Link href={"/admin/logs?page=" + (page - 1)}>Previous</Link>
        )}
        <span>Page {page}</span>
        {(count || 0) > page * 25 && (
          <Link href={"/admin/logs?page=" + (page + 1)}>Next</Link>
        )}
      </div>
    </>
  );
}
