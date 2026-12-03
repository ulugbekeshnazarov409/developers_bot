import { db } from "@/lib/db";
import { HttpError, route } from "@/lib/server/http";
import { verifyMediaSig } from "@/lib/server/media";
import { requireUser } from "@/lib/server/auth";

type P = { id: string };
const API = () => process.env.TELEGRAM_API_BASE || "https://api.telegram.org";
const MIME: Record<string, string> = { photo: "image/jpeg", video: "video/mp4", voice: "audio/ogg", video_note: "video/mp4" };

/** Streams a Telegram-hosted file through the app (Range-aware, so <video> can seek). The signed `s` param is the credential. */
export const GET = route<P>(async (req, { id }) => {
  if (!verifyMediaSig(id, new URL(req.url).searchParams.get("s"))) throw new HttpError(403, "bad signature");
  const token = process.env.TELEGRAM_BOT_TOKEN;
  if (!token) throw new HttpError(503, "bot not configured");
  const m = await db.media.findUnique({ where: { id }, select: { fileId: true, kind: true, mime: true } });
  if (!m) throw new HttpError(404, "not found");

  const info = await fetch(`${API()}/bot${token}/getFile`, { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ file_id: m.fileId }), signal: AbortSignal.timeout(8000) })
    .then((r) => r.json() as Promise<{ ok: boolean; result?: { file_path?: string } }>).catch(() => null);
  const path = info?.ok ? info.result?.file_path : undefined;
  if (!path) throw new HttpError(404, "file unavailable");

  const range = req.headers.get("range");
  const upstream = await fetch(`${API()}/file/bot${token}/${path}`, { headers: range ? { range } : {}, signal: AbortSignal.timeout(25000) });
  if (!upstream.ok && upstream.status !== 206) throw new HttpError(502, "upstream error");
  const headers = new Headers({
    "content-type": m.mime && m.kind !== "voice" ? m.mime : MIME[m.kind] ?? "application/octet-stream",
    "cache-control": "private, max-age=86400, immutable", "accept-ranges": "bytes", "x-content-type-options": "nosniff",
  });
  for (const h of ["content-length", "content-range"]) { const v = upstream.headers.get(h); if (v) headers.set(h, v); }
  return new Response(upstream.body, { status: upstream.status, headers });
});

/** Owner discards an unattached item from their tray. */
export const DELETE = route<P>(async (req, { id }) => {
  const me = await requireUser(req);
  const m = await db.media.findUnique({ where: { id }, select: { ownerId: true, postId: true } });
  if (!m || m.ownerId !== me.id) throw new HttpError(404, "not found");
  if (m.postId) throw new HttpError(409, "already attached");
  await db.media.delete({ where: { id } });
  return { ok: true };
});
