"use server";
import Papa from "papaparse";
import { z } from "zod";
import { requireAdmin } from "../../../lib/auth/admin";
import { payloads } from "../../../lib/admin/schema";
import { csvHeader } from "../../../lib/admin/csv";
import { revalidatePath } from "next/cache";
const rowSchema = z.object({
  performance_key: z.string().trim().min(1).max(160),
  title: z.string().trim().min(1).max(160),
  department: z.enum(["music", "dance"]),
  event: z.string().trim().min(1).max(160),
  event_date: z.union([z.literal(""), z.iso.date()]),
  performer: z.string().trim().min(1).max(160),
  roles: z.string().max(1000),
  instrument: z.string().max(180),
  crew: z.string().max(160),
  dance_style: z.string().max(180),
  songs: z.string().max(5000),
  notes: z.string().max(2000),
  published: z.enum(["true", "false"]),
});
type Prepared = z.infer<typeof payloads.performances>;
type Result = {
  errors: string[];
  titles: string[];
  rows: number;
  count: number;
  committed: boolean;
};
export async function processCsv(
  csv: string,
  commit: boolean,
): Promise<Result> {
  const db = await requireAdmin();
  const result: Result = {
    errors: [],
    titles: [],
    rows: 0,
    count: 0,
    committed: false,
  };
  if (
    typeof csv !== "string" ||
    csv.length > 200_000 ||
    typeof commit !== "boolean"
  )
    return { ...result, errors: ["Use a CSV under 200 KB."] };
  const parsed = Papa.parse<Record<string, string>>(
    csv.replace(/^\uFEFF/, ""),
    {
      header: true,
      skipEmptyLines: "greedy",
      transformHeader: (h) => h.trim(),
      transform: (v) => v.trim(),
    },
  );
  if (
    parsed.errors.length ||
    !csvHeader.every((h) => parsed.meta.fields?.includes(h))
  )
    return {
      ...result,
      errors: [
        "CSV headers or quoting are invalid. Use the downloadable template.",
      ],
    };
  result.rows = parsed.data.length;
  if (!result.rows || result.rows > 250)
    return {
      ...result,
      errors: ["Import between 1 and 250 participant rows per batch."],
    };
  const lookupCache = new Map<string, string>();
  async function resolve(table: string, key: string, date?: string) {
    const cacheKey = JSON.stringify([table, key, date]);
    const cached = lookupCache.get(cacheKey);
    if (cached) return cached;
    let req = db.from(table).select("id").is("deleted_at", null);
    req = z.uuid().safeParse(key).success
      ? req.eq("id", key)
      : req.ilike("name", key.replace(/[\\%_]/g, "\\$&"));
    if (date && table === "events") req = req.eq("event_date", date);
    const { data, error } = await req.limit(2);
    if (error || data?.length !== 1)
      throw new Error(
        "Unmatched or ambiguous " +
          table +
          " entry: " +
          key +
          ". Use an existing UUID or exact name.",
      );
    lookupCache.set(cacheKey, data[0].id);
    return data[0].id as string;
  }
  const groups = new Map<string, Prepared>();
  const signatures = new Map<string, string>();
  for (const [idx, raw] of parsed.data.entries()) {
    try {
      const checked = rowSchema.safeParse(raw);
      if (!checked.success)
        throw new Error(
          checked.error.issues[0].path.join(".") + " is invalid.",
        );
      const row = checked.data;
      const sig = JSON.stringify([
        row.title,
        row.department,
        row.event,
        row.event_date,
        row.crew,
        row.dance_style,
        row.notes,
        row.published,
        row.songs,
      ]);
      if (
        signatures.has(row.performance_key) &&
        signatures.get(row.performance_key) !== sig
      )
        throw new Error(
          "Shared performance fields differ within this performance key.",
        );
      signatures.set(row.performance_key, sig);
      const list = (s: string) => [
        ...new Set(
          s
            .split("|")
            .map((x) => x.trim())
            .filter(Boolean),
        ),
      ];
      if (!groups.has(row.performance_key)) {
        const event_id = await resolve("events", row.event, row.event_date);
        const song_ids = await Promise.all(
          list(row.songs).map((s) => resolve("songs", s)),
        );
        const crew_id = row.crew ? await resolve("crews", row.crew) : null;
        const { data: existing, error } = await db
          .from("performances")
          .select("id")
          .eq("event_id", event_id)
          .eq("department", row.department)
          .ilike("title", row.title.replace(/[\\%_]/g, "\\$&"))
          .is("deleted_at", null)
          .limit(1);
        if (error)
          throw new Error("Could not check for duplicate performances.");
        if (existing?.length)
          throw new Error(
            "A performance with this title and department already exists at this event.",
          );
        groups.set(row.performance_key, {
          title: row.title,
          department: row.department,
          event_id,
          crew_id,
          dance_style: row.dance_style || null,
          notes: row.notes || null,
          published: row.published === "true",
          participants: [],
          song_ids,
        });
      }
      const group = groups.get(row.performance_key)!;
      const performer_id = await resolve("performers", row.performer);
      if (group.participants.some((p) => p.performer_id === performer_id))
        throw new Error("Repeated participant. Combine their roles with |.");
      const role_ids = await Promise.all(
        list(row.roles).map((r) => resolve("roles", r)),
      );
      group.participants.push({
        performer_id,
        role_ids,
        instrument: row.instrument || null,
      });
    } catch (e) {
      result.errors.push(
        "Row " +
          (idx + 2) +
          " · " +
          (e instanceof Error ? e.message : "Could not validate."),
      );
    }
  }
  const seen = new Set<string>();
  for (const [key, group] of groups) {
    const sig = JSON.stringify([
      group.event_id,
      group.department,
      group.title.toLowerCase(),
    ]);
    if (seen.has(sig))
      result.errors.push(
        key + " · Repeated performance title at the same event.",
      );
    seen.add(sig);
    if (!payloads.performances.safeParse(group).success)
      result.errors.push(key + " · Invalid performance associations.");
  }
  result.titles = [...groups.values()].map((g) => g.title);
  result.count = groups.size;
  if (result.errors.length || !commit) return result;
  const { error } = await db.rpc("import_records", {
    records: [...groups.values()].map((payload) => ({
      entity: "performances",
      payload,
    })),
  });
  if (error)
    result.errors.push(
      "Import declined. Review the latest archive and try again.",
    );
  else {
    result.committed = true;
    revalidatePath("/", "layout");
  }
  return result;
}
