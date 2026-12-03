import { db } from "@/lib/db";
import { requireUser } from "@/lib/server/auth";
import { HttpError, route } from "@/lib/server/http";
import { MAX_BODY, MAX_VIDEO } from "@/lib/server/media-upload";

const UPLOAD_ID = /^[A-Za-z0-9_-]{8,64}$/;
const MAX_PARTS = Math.ceil(MAX_VIDEO / 4_000_000);

/** Stores one part of a large upload (idempotent per index, so a retried part just overwrites). */
export const POST = route(async (req) => {
  const me = await requireUser(req);
  const form = await req.formData().catch(() => null);
  const id = String(form?.get("id") ?? ""), index = Number(form?.get("index")), part = form?.get("chunk");
  if (!UPLOAD_ID.test(id) || !Number.isInteger(index) || index < 0 || index >= MAX_PARTS || !(part instanceof Blob)) throw new HttpError(400, "bad chunk");
  if (part.size === 0 || part.size > MAX_BODY) throw new HttpError(413, "chunk too large");
  const data = new Uint8Array(await part.arrayBuffer());
  await db.uploadChunk.upsert({
    where: { uploadId_index: { uploadId: id, index } },
    create: { uploadId: id, index, ownerId: me.id, data },
    update: { data },
  });
  return { ok: true };
});
