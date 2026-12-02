import Link from "next/link";
import { requireAdmin } from "../../lib/auth/admin";
import { entities, entitySchema, names, single } from "../../lib/admin/schema";
import { TrashButton } from "./record-buttons";
export default async function Dashboard({
  searchParams,
}: {
  searchParams: Promise<Record<string, string | undefined>>;
}) {
  const p = await searchParams;
  const entity = entitySchema.safeParse(p.type).data || "events";
  const page = Math.max(
    1,
    Math.min(100000, Number.parseInt(p.page || "1") || 1),
  );
  const db = await requireAdmin();
  const label = entity === "performances" ? "title" : "name";
  let query = db
    .from(entity)
    .select("id," + label + ",updated_at,published", { count: "exact" })
    .is("deleted_at", null);
  if (p.q)
    query = query.ilike(
      label,
      "%" + p.q.slice(0, 160).replace(/[\\%_]/g, "\\$&") + "%",
    );
  const { data, count, error } = await query
    .order("updated_at", { ascending: false })
    .order("id")
    .range((page - 1) * 25, page * 25 - 1);
  const rows = (data || []) as unknown as {
    id: string;
    title?: string;
    name?: string;
    updated_at: string;
    published: boolean;
  }[];
  const url = (n: number) =>
    "/admin?" +
    new URLSearchParams({ type: entity, page: String(n), q: p.q || "" });
  return (
    <>
      <header className="ka-heading">
        <div>
          <h1>Archive records</h1>
          <p>Manage the people, stages and performances in the collection.</p>
        </div>
        <Link className="ka-primary" href={"/admin/edit/" + entity + "/new"}>
          Add {single[entity]}
        </Link>
      </header>
      {p.saved === "1" && (
        <p role="status" className="ka-note">
          {p.published === "true" ? "Saved and published. This record is visible on all devices." : "Draft saved. Enable publication in the editor to make this record visible to viewers."}
        </p>
      )}
      <div className="ka-filters">
        {entities.map((t) => (
          <Link
            key={t}
            aria-current={entity === t ? "page" : undefined}
            href={"/admin?type=" + t}
          >
            {names[t]}
          </Link>
        ))}
      </div>
      <form className="ka-inline">
        <input type="hidden" name="type" value={entity} />
        <input
          aria-label="Search records"
          type="search"
          name="q"
          defaultValue={p.q}
          placeholder={"Find " + names[entity].toLowerCase() + "…"}
        />
        <button className="ka-secondary">Search</button>
      </form>
      <div className="ka-table">
        {error ? (
          <p role="alert">The archive is unavailable.</p>
        ) : rows.length === 0 ? (
          <p>No matching records.</p>
        ) : (
          rows.map((row) => (
            <article key={row.id}>
              <div>
                <Link href={"/admin/edit/" + entity + "/" + row.id}>
                  {row.name || row.title}
                </Link>
                <small>
                  {row.id.slice(0, 8)} · {row.published ? "Published" : "Draft"}
                </small>
              </div>
              <TrashButton entity={entity} id={row.id} stamp={row.updated_at} />
            </article>
          ))
        )}
      </div>
      <div className="ka-inline">
        {page > 1 && <Link href={url(page - 1)}>Previous</Link>}
        <span>
          Page {page} · {count || 0} records
        </span>
        {(count || 0) > page * 25 && <Link href={url(page + 1)}>Next</Link>}
      </div>
    </>
  );
}

