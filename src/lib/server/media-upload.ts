import { db } from "@/lib/db";
import { tgUpload } from "@/lib/server/bot-api";
import { HttpError } from "@/lib/server/http";
import { mediaUrl } from "@/lib/server/media";
import type { PostMedia } from "@/lib/types";

/** Hosting platforms cap request bodies (~4.5 MB on Vercel). Larger videos arrive in chunks of at most this size. */
export const MAX_BODY = 4_400_000;
/** Bots can only download (getFile) files up to 20 MB — anything bigger could be stored but never streamed back. */
export const MAX_VIDEO = 19_500_000;

type TgFile = { file_id: string; file_unique_id: string; file_size?: number; width?: number; height?: number; duration?: number; mime_type?: string };
type TgSent = { photo?: TgFile[]; video?: TgFile; animation?: TgFile; document?: TgFile };

/**
 * Parks a file in Telegram (the app's media store) by sending it silently to the uploader's own bot chat
 * (or MEDIA_CHAT_ID when set), then registers it as an unattached Media row — exactly like media sent to the bot.
 * Photos are stored as documents (full resolution). Videos Telegram can't treat as MP4 (e.g. WebM from MediaRecorder) come back as a document; they still stream fine.
 */
export async function parkInTelegram(me: { id: string; telegramId: bigint }, blob: Blob, name: string, type: string, dims?: { width: number; height: number }): Promise<PostMedia> {
  const isVideo = type.startsWith("video/");
  if (!isVideo && !type.startsWith("image/")) throw new HttpError(415, "unsupported type");
  if (isVideo && blob.size > MAX_VIDEO) throw new HttpError(413, "file too large");
  if (!process.env.TELEGRAM_BOT_TOKEN) throw new HttpError(503, "bot not configured");

  const chat = process.env.MEDIA_CHAT_ID || String(me.telegramId);
  // Photos go up as documents: sendPhoto would recompress them to ~1280 px; a document keeps every pixel.
  const sent = isVideo
    ? await tgUpload<TgSent>("sendVideo", { chat_id: chat, disable_notification: "true", supports_streaming: "true" }, { field: "video", blob, name: name || "video.mp4" }, 55_000)
    : await tgUpload<TgSent>("sendDocument", { chat_id: chat, disable_notification: "true" }, { field: "document", blob, name: name || "photo.jpg" }, 25_000);
  const f = isVideo ? sent?.video ?? sent?.animation ?? sent?.document : sent?.document ?? sent?.photo?.[sent.photo.length - 1];
  if (!f) throw new HttpError(502, "telegram rejected the file");

  const m = await db.media.upsert({
    where: { ownerId_uniqueId: { ownerId: me.id, uniqueId: f.file_unique_id } },
    create: { ownerId: me.id, kind: isVideo ? "video" : "photo", fileId: f.file_id, uniqueId: f.file_unique_id, mime: f.mime_type ?? (isVideo ? type.split(";")[0] : "image/jpeg"), width: f.width ?? dims?.width, height: f.height ?? dims?.height, duration: f.duration, size: f.file_size },
    update: {},
    select: { id: true, kind: true, width: true, height: true, duration: true },
  });
  return { ...m, kind: m.kind as PostMedia["kind"], url: mediaUrl(m.id) };
}
