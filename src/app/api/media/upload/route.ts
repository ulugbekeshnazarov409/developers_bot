import { db } from "@/lib/db";
import { requireUser } from "@/lib/server/auth";
import { tgUpload } from "@/lib/server/bot-api";
import { HttpError, route } from "@/lib/server/http";
import { mediaUrl } from "@/lib/server/media";
import type { PostMedia } from "@/lib/types";

type TgFile = { file_id: string; file_unique_id: string; file_size?: number; width?: number; height?: number; duration?: number; mime_type?: string };
type TgSent = { photo?: TgFile[]; video?: TgFile };

/** Hosting platforms cap request bodies (~4.5 MB on Vercel); the client downsizes photos to fit. */
const MAX_UPLOAD = 4_400_000;

/**
 * Gallery upload: the file is parked in Telegram (the app's media store) by sending it silently to the uploader's own bot chat
 * (or MEDIA_CHAT_ID when set), then registered as an unattached Media row — exactly like media sent to the bot.
 */
export const POST = route(async (req): Promise<PostMedia> => {
  const me = await requireUser(req);
  const form = await req.formData().catch(() => null);
  const file = form?.get("file");
  if (!(file instanceof File)) throw new HttpError(400, "file required");
  if (file.size > MAX_UPLOAD) throw new HttpError(413, "file too large");
  const isVideo = file.type.startsWith("video/");
  if (!isVideo && !file.type.startsWith("image/")) throw new HttpError(415, "unsupported type");
  if (!process.env.TELEGRAM_BOT_TOKEN) throw new HttpError(503, "bot not configured");

  const chat = process.env.MEDIA_CHAT_ID || String(me.telegramId);
  const sent = await tgUpload<TgSent>(isVideo ? "sendVideo" : "sendPhoto", { chat_id: chat, disable_notification: "true", ...(isVideo ? { supports_streaming: "true" } : {}) },
    { field: isVideo ? "video" : "photo", blob: file, name: file.name || (isVideo ? "video.mp4" : "photo.jpg") });
  const f = isVideo ? sent?.video : sent?.photo?.[sent.photo.length - 1];
  if (!f) throw new HttpError(502, "telegram rejected the file");

  const m = await db.media.upsert({
    where: { ownerId_uniqueId: { ownerId: me.id, uniqueId: f.file_unique_id } },
    create: { ownerId: me.id, kind: isVideo ? "video" : "photo", fileId: f.file_id, uniqueId: f.file_unique_id, mime: f.mime_type ?? (isVideo ? "video/mp4" : "image/jpeg"), width: f.width, height: f.height, duration: f.duration, size: f.file_size },
    update: {},
    select: { id: true, kind: true, width: true, height: true, duration: true },
  });
  return { ...m, kind: m.kind as PostMedia["kind"], url: mediaUrl(m.id) };
});
