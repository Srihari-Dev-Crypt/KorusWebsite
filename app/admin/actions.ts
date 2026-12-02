"use server";
import { z } from "zod";
import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { requireAdmin } from "../../lib/auth/admin";
import { createClient } from "../../lib/supabase/server";
import {
  entitySchema,
  payloads,
  version,
  type Entity,
  type Option,
} from "../../lib/admin/schema";

export async function logout() {
  const db = await createClient();
  await db.auth.signOut({ scope: "global" });
  redirect("/login");
}
export async function lookup(entity: Entity, query: string): Promise<Option[]> {
  const db = await requireAdmin();
  if (
    !entitySchema.safeParse(entity).success ||
    typeof query !== "string" ||
    query.length > 160
  )
    return [];
  const field = entity === "performances" ? "title" : "name";
  const select = entity === "events" ? "id,name,event_date" : "id," + field;
  const { data, error } = await db
    .from(entity)
    .select(select)
    .is("deleted_at", null)
    .ilike(field, "%" + query.replace(/[\\%_]/g, "\\$&") + "%")
    .order(field)
    .order("id")
    .limit(20);
  if (error) throw new Error("Could not load matching records.");
  return ((data || []) as unknown as Record<string, string>[]).map((r) => ({
    id: r.id,
    name: r[field],
    date: r.event_date,
  }));
}
export async function crewRoster(id: string, date: string) {
  const db = await requireAdmin();
  if (!z.uuid().safeParse(id).success || !z.iso.date().safeParse(date).success)
    return [];
  const { data, error } = await db
    .from("crew_memberships")
    .select("joined_on,left_on,performers!inner(id,name,deleted_at)")
    .eq("crew_id", id)
    .is("performers.deleted_at", null)
    .lte("joined_on", date)
    .or("left_on.is.null,left_on.gte." + date);
  if (error) throw new Error("Could not load the crew roster.");
  return (data || []).map((r) => r.performers as unknown as Option);
}
export async function save(
  entity: Entity,
  input: unknown,
  id: string | null,
  stamp: string | null,
) {
  const db = await requireAdmin();
  if (
    !entitySchema.safeParse(entity).success ||
    (id &&
      (!z.uuid().safeParse(id).success || !version.safeParse(stamp).success))
  )
    return { error: "Invalid record reference." };
  const parsed = payloads[entity].safeParse(input);
  if (!parsed.success)
    return {
      error: parsed.error.issues
        .map((i) => i.path.join(".") + " • " + i.message)
        .slice(0, 3)
        .join(" / "),
    };
  const { error, data } = await db.rpc("save_record", {
    entity,
    payload: parsed.data,
    record_id: id,
    expected_updated_at: stamp,
  });
  if (error)
    return {
      error:
        "The record could not be saved. Check for duplicate associations and reload if another administrator changed it.",
    };
  revalidatePath("/", "layout");
  return { id: String(data) };
}
export async function changeTrash(
  entity: Entity,
  id: string,
  stamp: string,
  restore: boolean,
) {
  const db = await requireAdmin();
  if (
    !entitySchema.safeParse(entity).success ||
    !z.uuid().safeParse(id).success ||
    !version.safeParse(stamp).success ||
    typeof restore !== "boolean"
  )
    return "Invalid record reference.";
  const { error } = await db.rpc("trash_record", {
    entity,
    record_id: id,
    expected_updated_at: stamp,
    restore,
  });
  if (error)
    return "This record changed or is unavailable. Reload to review it.";
  revalidatePath("/", "layout");
  return "";
}
export async function mergeRecords(
  source: string,
  target: string,
  sourceStamp: string,
  targetStamp: string,
) {
  const db = await requireAdmin();
  if (
    !z
      .tuple([z.uuid(), z.uuid(), version, version])
      .safeParse([source, target, sourceStamp, targetStamp]).success ||
    source === target
  )
    return "Choose two distinct performers.";
  const { error } = await db.rpc("merge_performers", {
    source_id: source,
    target_id: target,
    source_version: sourceStamp,
    target_version: targetStamp,
  });
  if (error)
    return "Could not merge these records. Check for conflicts and reload.";
  revalidatePath("/", "layout");
  return "";
}
export async function recordVersion(id: string) {
  const db = await requireAdmin();
  if (!z.uuid().safeParse(id).success) return null;
  const { data } = await db
    .from("performers")
    .select("updated_at")
    .eq("id", id)
    .is("deleted_at", null)
    .maybeSingle();
  return data?.updated_at as string | null;
}
export async function updateAccess(value: boolean) {
  const db = await requireAdmin();
  if (typeof value !== "boolean") return "Invalid access setting.";
  const { error } = await db.rpc("set_private_mode", { enabled: value });
  if (error) return "Could not update archive access.";
  revalidatePath("/", "layout");
  return "";
}
