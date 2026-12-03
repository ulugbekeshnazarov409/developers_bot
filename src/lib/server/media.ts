import { createHmac, timingSafeEqual } from "node:crypto";
import { webhookSecret } from "./bot-api";

/** Telegram's cloud Bot API can hand out files up to 20 MB through getFile. */
export const MAX_MEDIA_BYTES = 20 * 1024 * 1024;
export const MAX_POST_MEDIA = 4;

const sign = (id: string) => createHmac("sha256", webhookSecret() || "dev").update(`media:${id}`).digest("hex").slice(0, 24);

/** Signed same-origin path. <img>/<video>/<audio> can't send init-data headers, so the link itself carries the proof. */
export const mediaUrl = (id: string) => `/api/media/${id}?s=${sign(id)}`;

export function verifyMediaSig(id: string, s: string | null) {
  if (!s) return false;
  const a = Buffer.from(s), b = Buffer.from(sign(id));
  return a.length === b.length && timingSafeEqual(a, b);
}
