import { notFound } from "next/navigation";
import { requireAdmin } from "../../../../../lib/auth/admin";
import {
  emptyDraft,
  entitySchema,
  single,
  type Option,
  type Credit,
  type Membership,
  type Draft,
} from "../../../../../lib/admin/schema";
import { Editor } from "../../../editor";
import { Merge } from "../../../record-buttons";
import { Photo } from "../../../photo";
import { z } from "zod";
export default async function EditPage({
  params,
}: {
  params: Promise<{ entity: string; id: string }>;
}) {
  const path = await params;
  const entity = entitySchema.safeParse(path.entity).data;
  if (!entity) notFound();
  const db = await requireAdmin();
  let draft: Draft = { ...emptyDraft };
  let stamp: string | null = null;
  if (path.id !== "new") {
    if (!z.uuid().safeParse(path.id).success) notFound();
    let select = "*";
    if (entity === "performances")
      select =
        "*,events(id,name,event_date),crews(id,name),performance_participants(instrument,crew_label,performers(id,name),participant_roles(roles(id,name))),performance_songs(songs(id,name))";
    if (entity === "crews")
      select = "*,crew_memberships(joined_on,left_on,performers(id,name))";
    const { data, error } = await db
      .from(entity)
      .select(select)
      .eq("id", path.id)
      .is("deleted_at", null)
      .maybeSingle();
    if (error) throw new Error("The record could not be loaded.");
    if (!data) notFound();
    const r = data as unknown as Draft & {
      title?: string;
      updated_at: string;
      events?: Option & { event_date: string };
      crews?: Option;
      performance_participants?: {
        performers: Option;
        instrument: string | null;
        crew_label: string | null;
        participant_roles: { roles: Option }[];
      }[];
      performance_songs?: { songs: Option }[];
      crew_memberships?: {
        performers: Option;
        joined_on: string;
        left_on: string | null;
      }[];
    };
    const credits: Credit[] = (r.performance_participants || []).map((c) => ({
      performer_id: c.performers.id,
      name: c.performers.name,
      instrument: c.instrument || "",
      crew_label: c.crew_label || "",
      roles: c.participant_roles.map((x) => x.roles),
    }));
    const members: Membership[] = (r.crew_memberships || []).map((m) => ({
      performer: m.performers,
      joined_on: m.joined_on,
      left_on: m.left_on || "",
    }));
    draft = {
      ...emptyDraft,
      name: r.name || r.title || "",
      department: r.department || "music",
      event: r.events ? { ...r.events, date: r.events.event_date } : null,
      crew: r.crews || null,
      departments: r.departments || ["music"],
      category: r.category || "",
      venue: r.venue || "",
      description: r.description || "",
      event_date: r.event_date || "",
      artist: r.artist || "",
      notes: r.notes || "",
      dance_style: r.dance_style || "",
      published: r.published,
      songs: r.performance_songs?.map((s) => s.songs) || [],
      credits,
      members,
      photo_path: r.photo_path || null,
    };
    stamp = r.updated_at;
  }
  return (
    <>
      <header className="ka-heading">
        <div>
          <h1>
            {stamp ? "Edit" : "Add"} {single[entity]}
          </h1>
          {stamp && <p>Record ID · {path.id}</p>}
        </div>
      </header>
      <Editor
        key={entity + path.id}
        entity={entity}
        id={stamp ? path.id : null}
        stamp={stamp}
        initial={draft}
      />
      {entity === "performers" && stamp && (
        <>
          <Photo id={path.id} stamp={stamp} />
          <Merge source={path.id} stamp={stamp} />
        </>
      )}
    </>
  );
}
