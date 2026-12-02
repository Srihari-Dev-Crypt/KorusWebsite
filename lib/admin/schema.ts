import { z } from "zod";

export const entities = [
  "events",
  "performers",
  "performances",
  "crews",
  "songs",
  "roles",
] as const;
export const entitySchema = z.enum(entities);
export type Entity = (typeof entities)[number];
export const names: Record<Entity, string> = {
  events: "Events",
  performers: "Performers",
  performances: "Performances",
  crews: "Dance crews",
  songs: "Songs",
  roles: "Music roles",
};
export const single: Record<Entity, string> = {
  events: "event",
  performers: "performer",
  performances: "performance",
  crews: "crew",
  songs: "song",
  roles: "role",
};
const title = z.string().trim().min(1).max(160);
const optionalText = z.string().trim().max(2000).nullable().optional();
const short = z.string().trim().max(180).nullable().optional();
const id = z.uuid();
export const version = z.iso.datetime({ offset: true });
const dept = z.enum(["music", "dance"]);
const departments = z.array(dept).min(1).max(2);
const published = z.boolean();
const member = z
  .object({
    performer_id: id,
    joined_on: z.iso.date(),
    left_on: z.iso.date().nullable().optional(),
  })
  .refine((m) => !m.left_on || m.left_on >= m.joined_on, {
    message: "Leaving date must follow joining date.",
  });
const participant = z
  .object({
    performer_id: id.optional(),
    name: title.optional(),
    departments: departments.optional(),
    instrument: short,
    crew_label: short,
    role_ids: z.array(id).max(32).default([]),
  })
  .refine((p) => !!p.performer_id !== !!p.name, {
    message: "Choose a performer or enter a new name.",
  });
export const payloads = {
  events: z.object({
    name: title,
    event_date: z.iso.date().nullable(),
    category: title,
    venue: short,
    description: optionalText,
    published,
  }),
  performers: z.object({
    name: title,
    departments,
    photo_path: z
      .string()
      .regex(/^[\w-]+\/[\w-]+\.webp$/)
      .nullable()
      .optional(),
    published,
  }),
  songs: z.object({ name: title, artist: short, published }),
  roles: z.object({ name: title, published }),
  crews: z.object({
    name: title,
    description: optionalText,
    memberships: z.array(member).max(500),
    published,
  }),
  performances: z.object({
    title,
    department: dept,
    event_id: id,
    crew_id: id.nullable().optional(),
    dance_style: short,
    notes: optionalText,
    published,
    participants: z.array(participant).min(1).max(250),
    song_ids: z.array(id).max(100),
  }),
};
export type Option = { id: string; name: string; date?: string };
export type Credit = {
  crew_label?: string;
  performer_id?: string;
  name: string;
  instrument: string;
  roles: Option[];
};
export type Membership = {
  performer: Option;
  joined_on: string;
  left_on: string;
};
export type Draft = {
  name: string;
  event_date: string;
  category: string;
  venue: string;
  description: string;
  departments: ("music" | "dance")[];
  artist: string;
  published: boolean;
  department: "music" | "dance";
  event: Option | null;
  crew: Option | null;
  dance_style: string;
  notes: string;
  credits: Credit[];
  songs: Option[];
  members: Membership[];
  photo_path: string | null;
};
export const emptyDraft: Draft = {
  name: "",
  event_date: "",
  category: "Society event",
  venue: "",
  description: "",
  departments: ["music"],
  artist: "",
  published: false,
  department: "music",
  event: null,
  crew: null,
  dance_style: "",
  notes: "",
  credits: [],
  songs: [],
  members: [],
  photo_path: null,
};
export function payload(entity: Entity, d: Draft) {
  const base = { name: d.name, published: d.published };
  switch (entity) {
    case "performers":
      return { ...base, departments: d.departments, photo_path: d.photo_path };
    case "songs":
      return { ...base, artist: d.artist };
    case "roles":
      return base;
    case "events":
      return {
        ...base,
        event_date: d.event_date || null,
        venue: d.venue,
        category: d.category,
        description: d.description,
      };
    case "crews":
      return {
        ...base,
        description: d.description,
        memberships: d.members.map((m) => ({
          performer_id: m.performer.id,
          joined_on: m.joined_on,
          left_on: m.left_on || null,
        })),
      };
    case "performances":
      return {
        title: d.name,
        department: d.department,
        event_id: d.event?.id,
        crew_id: d.department === "dance" ? d.crew?.id || null : null,
        dance_style: d.department === "dance" ? d.dance_style : null,
        notes: d.notes,
        published: d.published,
        song_ids: d.songs.map((s) => s.id),
        participants: d.credits.map((c) => ({
          ...(c.performer_id
            ? { performer_id: c.performer_id }
            : { name: c.name, departments: [d.department] }),
          instrument: c.instrument || null,
          crew_label: c.crew_label || null,
          role_ids: c.roles.map((r) => r.id),
        })),
      };
  }
}
