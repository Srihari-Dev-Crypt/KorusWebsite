import Link from "next/link";
import { requireAdmin } from "../../../lib/auth/admin";
import { entities, entitySchema, names } from "../../../lib/admin/schema";
import { TrashButton } from "../record-buttons";
export const metadata = { title: "Trash & recovery | KORUS" };
export default async function Trash({
  searchParams,
}: {
  searchParams: Promise<Record<string, string | undefined>>;
}) {
  const p = await searchParams;
  const entity = entitySchema.safeParse(p.type).data || "events";
  const page = Math.max(1, parseInt(p.page || "1") || 1);
  const db = await requireAdmin();
  const field = entity === "performances" ? "title" : "name";
  const { data, error, count } = await db
    .from(entity)
    .select("id,updated_at,deleted_at," + field, { count: "exact" })
    .not("deleted_at", "is", null)
    .order("deleted_at", { ascending: false })
    .order("id")
    .range((page - 1) * 25, page * 25 - 1);
  const rows = (data || []) as unknown as Record<string, string>[];
  return (
    <>
      <header className="ka-heading">
        <div>
          <h1>Trash & recovery</h1>
          <p>Restore records and their original archive identities.</p>
        </div>
      </header>
      <div className="ka-filters">
        {entities.map((t) => (
          <Link
            aria-current={entity === t ? "page" : undefined}
            key={t}
            href={"/admin/trash?type=" + t}
          >
            {names[t]}
          </Link>
        ))}
      </div>
      <div className="ka-table">
        {error ? (
          <p>Could not load deleted records.</p>
        ) : rows.length === 0 ? (
          <p>No deleted records in this collection.</p>
        ) : (
          rows.map((r) => (
            <article key={r.id}>
              <div>
                <strong>{r[field]}</strong>
                <small>
                  Removed{" "}
                  {new Date(r.deleted_at).toLocaleString("en-IN", {
                    timeZone: "Asia/Kolkata",
                  })}
                </small>
              </div>
              <TrashButton
                entity={entity}
                id={r.id}
                stamp={r.updated_at}
                restore
              />
            </article>
          ))
        )}
      </div>
      <div className="ka-inline">
        {page > 1 && (
          <Link href={"/admin/trash?type=" + entity + "&page=" + (page - 1)}>
            Previous
          </Link>
        )}
        <span>Page {page}</span>
        {(count || 0) > page * 25 && (
          <Link href={"/admin/trash?type=" + entity + "&page=" + (page + 1)}>
            Next
          </Link>
        )}
      </div>
    </>
  );
}
