import sharp from "sharp";
import { NextRequest } from "next/server";
import { requireAdmin } from "../../../lib/auth/admin";
import { version } from "../../../lib/admin/schema";
import { z } from "zod";
import { limitedFormData, BodyLimitError } from "@/lib/security/request";

export async function POST(req: NextRequest) {
  if (req.headers.get("origin") !== req.nextUrl.origin)
    return new Response(null, { status: 403 });
  const db = await requireAdmin();
  if (Number(req.headers.get("content-length") || 0) > 3 * 1024 * 1024 + 16000)
    return new Response(null, { status: 413 });
  let data: FormData;
  try { data = await limitedFormData(req, 3 * 1024 * 1024 + 16000); }
  catch (error) { return new Response(null,{status:error instanceof BodyLimitError ? 413 : 400}); }
  const id = data.get("id"),
    stamp = data.get("stamp"),
    file = data.get("image");
  if (
    typeof id !== "string" ||
    !z.uuid().safeParse(id).success ||
    !version.safeParse(stamp).success ||
    !(file instanceof File) ||
    file.size > 3 * 1024 * 1024
  )
    return new Response(null, { status: 400 });
  let image: Buffer;
  try {
    const img = sharp(Buffer.from(await file.arrayBuffer()), {
      limitInputPixels: 24_000_000,
      failOn: "error",
    });
    const { format } = await img.metadata();
    if (!format || !["png", "jpeg", "webp"].includes(format)) throw new Error();
    image = await img
      .rotate()
      .resize(800, 800, { fit: "inside", withoutEnlargement: true })
      .webp({ quality: 84 })
      .toBuffer();
  } catch {
    return new Response(null, { status: 400 });
  }
  const { data: record } = await db
    .from("performers")
    .select("name,departments,published,photo_path")
    .eq("id", id)
    .eq("updated_at", stamp)
    .maybeSingle();
  if (!record) return new Response(null, { status: 409 });
  const path = id + "/" + crypto.randomUUID() + ".webp";
  const bucket = db.storage.from("performer-photos");
  if (
    (
      await bucket.upload(path, image, {
        contentType: "image/webp",
        upsert: false,
      })
    ).error
  )
    return new Response(null, { status: 503 });
  const { error } = await db.rpc("save_record", {
    entity: "performers",
    payload: { ...record, photo_path: path },
    record_id: id,
    expected_updated_at: stamp,
  });
  if (error) {
    await bucket.remove([path]);
    return new Response(null, { status: 409 });
  }
  return new Response(null, { status: 204 });
}
