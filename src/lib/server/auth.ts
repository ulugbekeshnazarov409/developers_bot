import { createHash } from "node:crypto";
import { db } from "@/lib/db";
import { HttpError } from "./http";
import { validateInitData } from "./telegram-auth";

export const INIT_DATA_HEADER = "x-telegram-init-data";
export const DEV_USER_HEADER = "x-dev-user";

const devAuthAllowed = () => process.env.NODE_ENV !== "production" || process.env.ALLOW_DEV_AUTH === "true";

/** Stable negative id so dev identities never collide with real Telegram ids. */
const devTelegramId = (key: string) => -BigInt("0x" + createHash("sha256").update(key).digest("hex").slice(0, 12)) - BigInt(1);

/** Resolves (and lazily creates) the current user from a validated Telegram initData header. */
export async function requireUser(req: Request) {
  const initData = req.headers.get(INIT_DATA_HEADER);
  let telegramId: bigint, name: string, username: string | undefined, photoUrl: string | undefined, isPremium = false;

  if (initData) {
    const token = process.env.TELEGRAM_BOT_TOKEN;
    if (!token) throw new HttpError(501, "TELEGRAM_BOT_TOKEN is not configured");
    const u = validateInitData(initData, token);
    if (!u) throw new HttpError(401, "invalid or expired initData");
    telegramId = BigInt(u.id);
    name = [u.first_name, u.last_name].filter(Boolean).join(" ");
    username = u.username;
    photoUrl = u.photo_url;
    isPremium = !!u.is_premium;
  } else {
    const dev = req.headers.get(DEV_USER_HEADER);
    if (!dev || !devAuthAllowed()) throw new HttpError(401, "unauthorized");
    telegramId = devTelegramId(dev);
    name = "Dev User";
  }

  return db.user.upsert({
    where: { telegramId },
    create: { telegramId, name, username, photoUrl, isPremium },
    update: { ...(username ? { username } : {}), ...(photoUrl ? { photoUrl } : {}), isPremium },
  });
}

export type Viewer = Awaited<ReturnType<typeof requireUser>>;

/** Env names accepted for the admin list (first is canonical); values may be separated by commas, spaces or semicolons. */
const ADMIN_ENV = ["ADMIN_TELEGRAM_IDS", "TELEGRAM_ADMIN_IDS", "TELEGRAM_ADMIN_ID", "ADMIN_TELEGRAM_ID", "ADMIN_IDS", "ADMIN_ID"] as const;
const adminIds = () => new Set(ADMIN_ENV.flatMap((k) => (process.env[k] ?? "").split(/[\s,;]+/)).map((x) => x.trim().replace(/^["']|["']$/g, "")).filter(Boolean));
export const isAdmin = (v: Viewer) => adminIds().has(String(v.telegramId));
