import { validateInitData } from "@/lib/server/telegram-auth";

export async function POST(req: Request) {
  const token = process.env.TELEGRAM_BOT_TOKEN;
  if (!token) return Response.json({ ok: false, error: "TELEGRAM_BOT_TOKEN is not configured" }, { status: 501 });

  const { initData } = (await req.json().catch(() => ({}))) as { initData?: string };
  if (!initData) return Response.json({ ok: false, error: "initData required" }, { status: 400 });

  const user = validateInitData(initData, token);
  if (!user) return Response.json({ ok: false, error: "invalid or expired initData" }, { status: 401 });
  return Response.json({ ok: true, user });
}
