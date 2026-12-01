/**
 * One-off bot configuration (run after every deploy URL change):
 *   APP_URL=https://your-app.vercel.app TELEGRAM_WEBHOOK_SECRET=<random> npm run bot:setup
 * Registers the command menu (uz/en/ru), the Mini App menu button and the webhook.
 */
import { config } from "dotenv";
config({ path: [".env.local", ".env"] });

const token = process.env.TELEGRAM_BOT_TOKEN;
const app = process.env.APP_URL?.replace(/\/$/, "");
const secret = process.env.TELEGRAM_WEBHOOK_SECRET;
if (!token || !app || !secret) { console.error("Need TELEGRAM_BOT_TOKEN, APP_URL and TELEGRAM_WEBHOOK_SECRET"); process.exit(1); }

const call = async (method: string, payload: object) => {
  const r = await fetch(`https://api.telegram.org/bot${token}/${method}`, { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify(payload) });
  const j = (await r.json()) as { ok: boolean; description?: string };
  console.log(j.ok ? "✓" : "✗", method, j.ok ? "" : j.description);
  if (!j.ok) process.exitCode = 1;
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
await call("setWebhook", { url: `${app}/api/telegram/webhook`, secret_token: secret, allowed_updates: ["message", "callback_query", "inline_query"], drop_pending_updates: true });
