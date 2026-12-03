/**
 * Bot configuration: command menu (uz/en/ru), descriptions, the Mini App menu button and the webhook.
 * Runs by itself after `npm run build` on Vercel production deploys (postbuild), so nothing has to be done by hand.
 * Manual run: `npm run bot:setup` (BOT_SETUP=1 is implied).
 * Never fails the build: problems are logged and the deploy continues.
 */
import { config } from "dotenv";
import { appUrl, webhookSecret } from "../src/lib/server/bot-api";
config({ path: [".env.local", ".env"], quiet: true });

const auto = process.argv.includes("--auto");
if (auto && process.env.VERCEL_ENV !== "production" && process.env.BOT_SETUP !== "1") {
  console.log("[bot:setup] skipped (not a production deploy)");
  process.exit(0);
}

const token = process.env.TELEGRAM_BOT_TOKEN;
const app = appUrl().replace(/\/$/, "");
const secret = webhookSecret();
if (!token || !app) {
  console.warn(`[bot:setup] skipped: missing ${!token ? "TELEGRAM_BOT_TOKEN" : "APP_URL"}`);
  process.exit(auto ? 0 : 1);
}

let failed = 0;
const call = async (method: string, payload: object) => {
  try {
    const r = await fetch(`${process.env.TELEGRAM_API_BASE || "https://api.telegram.org"}/bot${token}/${method}`, {
      method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify(payload), signal: AbortSignal.timeout(10_000),
    });
    const j = (await r.json()) as { ok: boolean; description?: string };
    console.log(j.ok ? "✓" : "✗", method, j.ok ? "" : j.description);
    if (!j.ok) failed++;
  } catch (e) { console.log("✗", method, (e as Error).message); failed++; }
};

const DESC: Record<string, Record<string, string>> = {
  en: { menu: "Main menu", feed: "Latest posts", app: "Open the app", profile: "Your profile", channels: "Channels", events: "Upcoming events", notifications: "Alerts", settings: "Settings", nearby: "Developers near you", phone: "Share your number", location: "Share your location", language: "Change language", help: "Help" },
  uz: { menu: "Bosh menyu", feed: "Lenta", app: "Ilovani ochish", profile: "Profilingiz", channels: "Kanallar", events: "Yaqin tadbirlar", notifications: "Bildirishnomalar", settings: "Sozlamalar", nearby: "Yaqin dasturchilar", phone: "Raqamni ulashish", location: "Joylashuvni ulashish", language: "Tilni almashtirish", help: "Yordam" },
  ru: { menu: "Главное меню", feed: "Лента", app: "Открыть приложение", profile: "Ваш профиль", channels: "Каналы", events: "События", notifications: "Уведомления", settings: "Настройки", nearby: "Разработчики рядом", phone: "Поделиться номером", location: "Поделиться геолокацией", language: "Сменить язык", help: "Справка" },
};
const cmds = (l: string) => Object.entries(DESC[l]).map(([command, description]) => ({ command, description }));

await call("setMyCommands", { commands: cmds("en") });
for (const l of ["uz", "ru"]) await call("setMyCommands", { commands: cmds(l), language_code: l });
const ABOUT: Record<string, { name?: string; short: string; long: string }> = {
  en: { short: "Developer community: questions, articles, channels, events.", long: "Developer Community — ask questions, share articles, join channels, find events and developers near you. Open the app with the button below." },
  uz: { short: "Dasturchilar jamiyati: savollar, maqolalar, kanallar, tadbirlar.", long: "Developer Community — savol bering, maqola ulashing, kanallarga qo'shiling, tadbirlar va yaqin atrofdagi dasturchilarni toping. Ilovani pastdagi tugma bilan oching." },
  ru: { short: "Сообщество разработчиков: вопросы, статьи, каналы, события.", long: "Developer Community — задавайте вопросы, делитесь статьями, вступайте в каналы, находите события и разработчиков рядом. Откройте приложение кнопкой ниже." },
};
for (const [l, a] of Object.entries(ABOUT)) {
  const language_code = l === "en" ? undefined : l;
  await call("setMyShortDescription", { short_description: a.short, language_code });
  await call("setMyDescription", { description: a.long, language_code });
}
await call("setChatMenuButton", { menu_button: { type: "web_app", text: "Open", web_app: { url: app } } });
await call("setWebhook", { url: `${app}/api/telegram/webhook`, secret_token: secret, allowed_updates: ["message", "callback_query", "inline_query", "pre_checkout_query"], drop_pending_updates: false });
console.log(`[bot:setup] ${failed ? `${failed} call(s) failed` : "done"} → ${app}`);
if (failed && !auto) process.exitCode = 1;
