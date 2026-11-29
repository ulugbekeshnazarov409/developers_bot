import { timingSafeEqual } from "node:crypto";
import { db } from "@/lib/db";
import { translate, type Key } from "@/i18n/translate";
import { distanceKm } from "@/lib/server/serialize";
import { appUrl, botUsername, tgCall } from "@/lib/server/bot-api";

type TgFrom = { id: number; first_name: string; language_code?: string };
type TgMessage = {
  message_id: number; from?: TgFrom; chat: { id: number; type: string }; text?: string;
  contact?: { phone_number: string; user_id?: number }; location?: { latitude: number; longitude: number };
};
type Update = { inline_query?: { id: string; from: TgFrom; query: string }; message?: TgMessage; callback_query?: { id: string; from: TgFrom; data?: string; message?: TgMessage } };

const LANGS = ["uz", "en", "ru"];
const pickLang = (stored: string | undefined, code?: string) => stored && LANGS.includes(stored) ? stored : LANGS.includes(code ?? "") ? code! : "en";
const chanName = (lang: string, id: string, fb: string) => { const k = `chan.${id}.n` as Key; const v = translate(lang, k); return v === k ? fb : v; };
const maskPhone = (p: string) => p.replace(/^(\+?\d{3})\d+(\d{2})$/, "$1•••••$2");

const safeEqual = (a: string, b: string) => { const x = Buffer.from(a), y = Buffer.from(b); return x.length === y.length && timingSafeEqual(x, y); };

/** Telegram → us. Verified with the secret token set by `npm run bot:setup`. */
export async function POST(req: Request) {
  const secret = process.env.TELEGRAM_WEBHOOK_SECRET;
  if (!secret || !safeEqual(req.headers.get("x-telegram-bot-api-secret-token") ?? "", secret)) return new Response("forbidden", { status: 403 });
  const update = (await req.json().catch(() => null)) as Update | null;
  if (!update) return Response.json({ ok: true });
  try {
    if (update.message) await onMessage(update.message);
    else if (update.callback_query) await onCallback(update.callback_query);
    else if (update.inline_query) await onInline(update.inline_query);
  } catch (e) { console.error("[webhook]", e); }
  return Response.json({ ok: true }); // always 200 so Telegram doesn't retry-storm
}

const webAppButton = (lang: string, path = "") => {
  const base = appUrl();
  return base ? { inline_keyboard: [[{ text: translate(lang, "bot.openApp"), web_app: { url: base + path } }]] } : { inline_keyboard: [[{ text: translate(lang, "bot.openApp"), url: `https://t.me/${botUsername()}?startapp=feed` }]] };
};

async function onMessage(m: TgMessage) {
  if (m.chat.type !== "private" || !m.from) return;
  const chat = m.chat.id;
  const user = await db.user.findUnique({ where: { telegramId: BigInt(m.from.id) } });
  const lang = pickLang(user?.language, m.from.language_code);
  const t = (k: Key, v?: Record<string, string | number>) => translate(lang, k, v);
  const send = (text: string, reply_markup?: unknown) => tgCall("sendMessage", { chat_id: chat, text, reply_markup });

  // Contact share (Mini App `requestContact` and the /phone keyboard both end up here).
  if (m.contact) {
    if (!user) return void send(t("bot.noProfile"), webAppButton(lang));
    if (m.contact.user_id !== m.from.id) return void send(t("bot.phoneOther"), { remove_keyboard: true });
    const phone = m.contact.phone_number.startsWith("+") ? m.contact.phone_number : `+${m.contact.phone_number}`;
    await db.user.update({ where: { id: user.id }, data: { phone } });
    return void send(t("bot.phoneSaved", { phone: maskPhone(phone) }), { remove_keyboard: true });
  }
  if (m.location) {
    if (!user) return void send(t("bot.noProfile"), webAppButton(lang));
    const round = (n: number) => Math.round(n * 100) / 100;
    await db.user.update({ where: { id: user.id }, data: { latitude: round(m.location.latitude), longitude: round(m.location.longitude), locationAt: new Date() } });
    return void send(t("bot.locationSaved"), { remove_keyboard: true });
  }

  const cmd = (m.text ?? "").match(/^\/(\w+)(?:@\w+)?/)?.[1]?.toLowerCase();
  switch (cmd) {
    case "start": {
      const payload = (m.text ?? "").split(/\s+/)[1];
      const link = payload?.match(/^(post|channel)_([\w-]+)$/);
      if (link) {
        const url = `https://t.me/${botUsername()}?startapp=${payload}`;
        const title = link[1] === "post" ? (await db.post.findUnique({ where: { id: link[2] }, select: { title: true } }))?.title : (await db.channel.findUnique({ where: { id: link[2] }, select: { name: true } }))?.name;
        if (!title) return void send(t("bot.postGone"), webAppButton(lang));
        return void send(t("bot.postOpen", { title }), { inline_keyboard: [[{ text: t("bot.openApp"), url }]] });
      }
      if (payload === "phone") return void send(t("bot.phoneAsk"), { keyboard: [[{ text: t("bot.shareContact"), request_contact: true }]], resize_keyboard: true, one_time_keyboard: true });
      if (payload === "location") return void send(t("bot.locationAsk"), { keyboard: [[{ text: t("bot.shareLocation"), request_location: true }]], resize_keyboard: true, one_time_keyboard: true });
      return void send(t("bot.welcome", { name: m.from.first_name }), webAppButton(lang));
    }
    case "help": return void send(t("bot.help"), webAppButton(lang));
    case "app": return void send(t("bot.openApp"), webAppButton(lang));
    case "phone": return void send(t("bot.phoneAsk"), { keyboard: [[{ text: t("bot.shareContact"), request_contact: true }]], resize_keyboard: true, one_time_keyboard: true });
    case "location": return void send(t("bot.locationAsk"), { keyboard: [[{ text: t("bot.shareLocation"), request_location: true }]], resize_keyboard: true, one_time_keyboard: true });
    case "language": return void send(t("bot.langAsk"), { inline_keyboard: [[{ text: "O'zbekcha", callback_data: "lang:uz" }, { text: "English", callback_data: "lang:en" }, { text: "Русский", callback_data: "lang:ru" }]] });
    case "profile": {
      if (!user) return void send(t("bot.noProfile"), webAppButton(lang));
      const posts = await db.post.count({ where: { authorId: user.id } });
      return void send(t("bot.profileLine", { name: user.name, role: user.role || "—", rep: user.reputation + posts * 10, posts }), webAppButton(lang, "/profile"));
    }
    case "channels": {
      const rows = await db.channel.findMany({ take: 8, orderBy: { memberships: { _count: "desc" } }, select: { id: true, name: true, _count: { select: { memberships: true } } } });
      return void send(`${t("bot.channelsHead")}\n${rows.map((c) => `• ${chanName(lang, c.id, c.name)} — ${c._count.memberships}`).join("\n")}`, webAppButton(lang, "/channels"));
    }
    case "events": {
      const rows = await db.event.findMany({ where: { date: { gte: new Date() } }, orderBy: { date: "asc" }, take: 5 });
      return void send(rows.length ? `${t("bot.eventsHead")}\n${rows.map((e) => `• ${e.date.toISOString().slice(0, 10)} — ${e.title} (${e.place})`).join("\n")}` : t("bot.eventsNone"), webAppButton(lang, "/events"));
    }
    case "notifications": {
      if (!user) return void send(t("bot.noProfile"), webAppButton(lang));
      const [n, rows] = await Promise.all([
        db.notification.count({ where: { userId: user.id, readAt: null } }),
        db.notification.findMany({ where: { userId: user.id, readAt: null }, orderBy: { createdAt: "desc" }, take: 5, include: { actor: { select: { name: true } } } }),
      ]);
      if (!n) return void send(t("bot.notifNone"), webAppButton(lang, "/notifications"));
      const line = (x: (typeof rows)[number]) => `• ${translate(lang, ({ like: "notif.like", comment: "notif.comment", follow: "notif.follow", solved: "notif.solved" } as Record<string, Key>)[x.type] ?? "notif.like", { name: x.actor.name })}`;
      return void send(`${t("bot.notifHead", { n })}\n${rows.map(line).join("\n")}`, webAppButton(lang, "/notifications"));
    }
    case "nearby": {
      if (!user || user.latitude == null || user.longitude == null) return void send(t("bot.nearbyNone"));
      const origin = { latitude: user.latitude, longitude: user.longitude };
      const rows = await db.user.findMany({ where: { id: { not: user.id }, onboarded: true, locationShared: true, latitude: { not: null } }, take: 200, select: { name: true, username: true, latitude: true, longitude: true } });
      const sorted = rows.map((r) => ({ ...r, km: distanceKm(origin, { latitude: r.latitude!, longitude: r.longitude! }) })).sort((a, b) => a.km - b.km).slice(0, 8);
      return void send(sorted.length ? `${t("bot.nearbyHead")}\n${sorted.map((r) => `• ${r.name}${r.username ? ` @${r.username}` : ""} — ${Math.max(1, Math.round(r.km))} km`).join("\n")}` : t("bot.nearbyNone"), webAppButton(lang, "/developers"));
    }
    default: if (m.text) return void send(t("bot.help"), webAppButton(lang));
  }
}

async function onCallback(q: NonNullable<Update["callback_query"]>) {
  const lang = q.data?.match(/^lang:(uz|en|ru)$/)?.[1];
  if (!lang) return void tgCall("answerCallbackQuery", { callback_query_id: q.id });
  await db.user.updateMany({ where: { telegramId: BigInt(q.from.id) }, data: { language: lang } });
  await tgCall("answerCallbackQuery", { callback_query_id: q.id, text: translate(lang, "bot.langSet") });
  if (q.message) await tgCall("editMessageText", { chat_id: q.message.chat.id, message_id: q.message.message_id, text: translate(lang, "bot.langSet") });
}

/** Inline mode (`@bot query` in any chat): share posts as a card that deep-links into the Mini App. Enable it in @BotFather → Bot Settings → Inline Mode. */
async function onInline(q: NonNullable<Update["inline_query"]>) {
  const user = await db.user.findUnique({ where: { telegramId: BigInt(q.from.id) }, select: { language: true } });
  const lang = pickLang(user?.language, q.from.language_code);
  const term = q.query.trim().slice(0, 60);
  const posts = await db.post.findMany({
    where: term ? { OR: [{ title: { contains: term, mode: "insensitive" } }, { tags: { has: term.replace(/^#/, "").toLowerCase() } }] } : {},
    orderBy: { createdAt: "desc" }, take: 10, select: { id: true, title: true, body: true, author: { select: { name: true } } },
  });
  const results = posts.map((p) => ({
    type: "article", id: p.id, title: p.title, description: `${p.author.name} · ${p.body.replace(/[#*`>_~\n]+/g, " ").trim().slice(0, 90)}`,
    input_message_content: { message_text: `📝 ${p.title}\n${p.author.name}` },
    reply_markup: { inline_keyboard: [[{ text: translate(lang, "bot.openApp"), url: `https://t.me/${botUsername()}?startapp=post_${p.id}` }]] },
  }));
  await tgCall("answerInlineQuery", { inline_query_id: q.id, results, cache_time: 20, is_personal: false });
}
