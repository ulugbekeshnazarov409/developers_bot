import { requireUser } from "@/lib/server/auth";
import { HttpError, route } from "@/lib/server/http";
import { MAX_BODY, parkInTelegram } from "@/lib/server/media-upload";
import type { PostMedia } from "@/lib/types";

export const maxDuration = 60;

/** Single-request gallery upload (photos, small videos). Bigger videos use /chunk + /complete. */
export const POST = route(async (req): Promise<PostMedia> => {
  const me = await requireUser(req);
  const form = await req.formData().catch(() => null);
  const file = form?.get("file");
  if (!(file instanceof File)) throw new HttpError(400, "file required");
  if (file.size > MAX_BODY) throw new HttpError(413, "file too large");
  const dim = (k: string) => { const n = Number(form?.get(k)); return Number.isInteger(n) && n > 0 && n <= 10_000 ? n : 0; };
  const width = dim("width"), height = dim("height");
  return parkInTelegram(me, file, file.name, file.type, width && height ? { width, height } : undefined);
});
