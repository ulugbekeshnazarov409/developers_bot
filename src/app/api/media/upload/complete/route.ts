import { z } from "zod";
import { db } from "@/lib/db";
import { requireUser } from "@/lib/server/auth";
import { HttpError, route } from "@/lib/server/http";
import { MAX_VIDEO, parkInTelegram } from "@/lib/server/media-upload";
import type { PostMedia } from "@/lib/types";

export const maxDuration = 60;

const Body = z.object({ id: z.string().regex(/^[A-Za-z0-9_-]{8,64}$/), parts: z.number().int().min(1).max(8), name: z.string().max(120), type: z.string().regex(/^video\/[\w.+-]+(;.*)?$/).max(120) });

/** Assembles a chunked upload, parks it in Telegram, and drops the parts (plus any abandoned parts older than an hour). */
export const POST = route(async (req): Promise<PostMedia> => {
  const me = await requireUser(req);
  const b = Body.safeParse(await req.json().catch(() => null));
  if (!b.success) throw new HttpError(400, "bad request");
  const { id, parts, name, type } = b.data;
  try {
    const rows = await db.uploadChunk.findMany({ where: { uploadId: id, ownerId: me.id }, orderBy: { index: "asc" }, select: { index: true, data: true } });
    if (rows.length !== parts || rows.some((r, i) => r.index !== i)) throw new HttpError(409, "upload incomplete");
    const size = rows.reduce((n, r) => n + r.data.length, 0);
    if (size > MAX_VIDEO) throw new HttpError(413, "file too large");
    const blob = new Blob(rows.map((r) => r.data as Uint8Array<ArrayBuffer>), { type: type.split(";")[0] });
    return await parkInTelegram(me, blob, name, type);
  } finally {
    await db.uploadChunk.deleteMany({ where: { OR: [{ uploadId: id, ownerId: me.id }, { createdAt: { lt: new Date(Date.now() - 3_600_000) } }] } }).catch(() => null);
  }
});
