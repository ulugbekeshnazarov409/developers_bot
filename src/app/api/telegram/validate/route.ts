import { createHmac, timingSafeEqual } from "node:crypto";

const MAX_AGE_SECONDS = 60 * 60 * 24;

/** Validates Telegram WebApp initData: https://core.telegram.org/bots/webapps#validating-data-received-via-the-mini-app */
export async function POST(req: Request) {
  const token = process.env.TELEGRAM_BOT_TOKEN;
  if (!token) return Response.json({ ok: false, error: "TELEGRAM_BOT_TOKEN is not configured" }, { status: 501 });

  const { initData } = (await req.json().catch(() => ({}))) as { initData?: string };
  if (!initData) return Response.json({ ok: false, error: "initData required" }, { status: 400 });

  const params = new URLSearchParams(initData);
  const hash = params.get("hash");
  params.delete("hash");
  if (!hash) return Response.json({ ok: false, error: "hash missing" }, { status: 400 });

  const dataCheckString = [...params.entries()].sort(([a], [b]) => a.localeCompare(b)).map(([k, v]) => `${k}=${v}`).join("\n");
  const secret = createHmac("sha256", "WebAppData").update(token).digest();
  const expected = createHmac("sha256", secret).update(dataCheckString).digest("hex");

  const a = Buffer.from(expected), b = Buffer.from(hash);
  if (a.length !== b.length || !timingSafeEqual(a, b)) return Response.json({ ok: false, error: "invalid signature" }, { status: 401 });

  const age = Date.now() / 1000 - Number(params.get("auth_date") ?? 0);
  if (!(age >= 0 && age < MAX_AGE_SECONDS)) return Response.json({ ok: false, error: "expired" }, { status: 401 });

  return Response.json({ ok: true, user: JSON.parse(params.get("user") ?? "null") });
}
