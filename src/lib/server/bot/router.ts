import { MAX_MEDIA_BYTES } from "@/lib/server/media";
import { db } from "@/lib/db";
import { notify } from "../notify";
import { botUsername, tgCall } from "../bot-api";
import { alertsScreen, channelsScreen, eventsScreen, feedScreen, getUser, helpScreen, homeScreen, nearbyScreen, profileScreen, settingsScreen, type Ctx } from "./screens";
import { s, allOf, isLang, type Lang, type SKey } from "./strings";
import { deepBtn, esc, menuRow, openBtn, replyKeyboard, type Screen } from "./ui";

export type TgFrom = { id: number; first_name: string; language_code?: string };
export type TgMessage = { message_id: number; from?: TgFrom; chat: { id: number; type: string }; text?: string; contact?: { phone_number: string; user_id?: number }; location?: { latitude: number; longitude: number };
  photo?: { file_id: string; file_unique_id: string; width: number; height: number; file_size?: number }[];
  video?: { file_id: string; file_unique_id: string; width: number; height: number; duration: number; mime_type?: string; file_size?: number };
  voice?: { file_id: string; file_unique_id: string; duration: number; mime_type?: string; file_size?: number };
  video_note?: { file_id: string; file_unique_id: string; length: number; duration: number; file_size?: number } };
export type CallbackQuery = { id: string; from: TgFrom; data?: string; message?: TgMessage };
export type InlineQuery = { id: string; from: TgFrom; query: string };

type Ingest = { kind: string; fileId: string; uniqueId: string; mime?: string; width?: number; height?: number; duration?: number; size?: number };
/** Pulls the single media item out of a message (largest photo size). */
function extractMedia(m: TgMessage): Ingest | null {
  if (m.photo?.length) { const p = m.photo[m.photo.length - 1]; return { kind: "photo", fileId: p.file_id, uniqueId: p.file_unique_id, width: p.width, height: p.height, size: p.file_size, mime: "image/jpeg" }; }
  if (m.video) { const v = m.video; return { kind: "video", fileId: v.file_id, uniqueId: v.file_unique_id, width: v.width, height: v.height, duration: v.duration, size: v.file_size, mime: v.mime_type }; }
  if (m.voice) { const v = m.voice; return { kind: "voice", fileId: v.file_id, uniqueId: v.file_unique_id, duration: v.duration, size: v.file_size, mime: v.mime_type }; }
  if (m.video_note) { const v = m.video_note; return { kind: "video_note", fileId: v.file_id, uniqueId: v.file_unique_id, width: v.length, height: v.length, duration: v.duration, size: v.file_size, mime: "video/mp4" }; }
  return null;
}

const guessLang = (stored: string | undefined, code?: string): Lang => (isLang(stored) ? stored : isLang(code?.slice(0, 2)) ? (code!.slice(0, 2) as Lang) : "en");
const round2 = (n: number) => Math.round(n * 100) / 100;
const HTML = { parse_mode: "HTML", link_preview_options: { is_disabled: true } };

async function ctxFor(from: TgFrom): Promise<Ctx> {
  // a DB hiccup must not make the bot go silent: answer as for a new visitor instead
  const user = await getUser(from.id).catch((e) => { console.error("[bot] getUser", e); return null; });
  return { user, lang: guessLang(user?.language, from.language_code), firstName: from.first_name };
}

const send = (chat: number, scr: Screen, extra: Record<string, unknown> = {}) =>
  tgCall("sendMessage", { chat_id: chat, text: scr.text, ...HTML, reply_markup: { inline_keyboard: scr.kb }, ...extra });

/** Edits the tapped message in place (the "single-window" feel); falls back to a new message if it can't be edited. */
async function show(q: CallbackQuery, scr: Screen) {
  const m = q.message;
  if (!m) return;
  const ok = await tgCall("editMessageText", { chat_id: m.chat.id, message_id: m.message_id, text: scr.text, ...HTML, reply_markup: { inline_keyboard: scr.kb } });
  if (ok === null) await send(m.chat.id, scr); // e.g. message too old / identical content
}

/** Resolves a section by name for both commands and reply-keyboard taps. */
async function section(name: string, c: Ctx, page = 0): Promise<Screen> {
  switch (name) {
    case "feed": return feedScreen(c, page);
    case "channels": return channelsScreen(c);
    case "events": return eventsScreen(c);
    case "nearby": return nearbyScreen(c);
    case "profile": return profileScreen(c);
    case "alerts": return alertsScreen(c);
    case "settings": return settingsScreen(c);
    case "help": return helpScreen(c, botUsername());
    default: return homeScreen(c);
  }
}

const COMMAND_SECTION: Record<string, string> = { feed: "feed", channels: "channels", events: "events", nearby: "nearby", profile: "profile", notifications: "alerts", settings: "settings", help: "help", menu: "home" };
const TAP_SECTION: [SKey, string][] = [["bFeed", "feed"], ["bChannels", "channels"], ["bEvents", "events"], ["bNearby", "nearby"], ["bProfile", "profile"], ["bSettings", "settings"], ["bAlerts", "alerts"], ["bHelp", "help"]];

const contactKb = (lang: Lang) => ({ keyboard: [[{ text: s(lang, "bShareContact"), request_contact: true }], [{ text: s(lang, "bCancel") }]], resize_keyboard: true, one_time_keyboard: true });
const locationKb = (lang: Lang) => ({ keyboard: [[{ text: s(lang, "bShareLocation"), request_location: true }], [{ text: s(lang, "bCancel") }]], resize_keyboard: true, one_time_keyboard: true });
const askPhone = (chat: number, lang: Lang) => tgCall("sendMessage", { chat_id: chat, text: s(lang, "phoneAsk"), ...HTML, reply_markup: contactKb(lang) });
const askLocation = (chat: number, lang: Lang) => tgCall("sendMessage", { chat_id: chat, text: s(lang, "locationAsk"), ...HTML, reply_markup: locationKb(lang) });

export async function handleMessage(m: TgMessage) {
  if (m.chat.type !== "private" || !m.from) return;
  const chat = m.chat.id;
  const c = await ctxFor(m.from);
  const { lang, user } = c;
  // any private message proves the chat is open again → resume notifications
  if (user?.botBlocked) await db.user.update({ where: { id: user.id }, data: { botBlocked: false } });

  if (m.contact) {
    if (!user) return void send(chat, { text: s(lang, "noProfile"), kb: [[openBtn(lang)]] }, { reply_markup: replyKeyboard(lang) });
    if (m.contact.user_id !== m.from.id) return void tgCall("sendMessage", { chat_id: chat, text: s(lang, "phoneOther"), reply_markup: replyKeyboard(lang) });
    const phone = m.contact.phone_number.startsWith("+") ? m.contact.phone_number : `+${m.contact.phone_number}`;
    await db.user.update({ where: { id: user.id }, data: { phone } });
    await tgCall("sendMessage", { chat_id: chat, text: s(lang, "phoneSaved", { phone: phone.replace(/^(\+?\d{3})\d+(\d{2})$/, "$1•••••$2") }), ...HTML, reply_markup: replyKeyboard(lang) });
    return void send(chat, settingsScreenFor(c, { ...user, phone }));
  }
  if (m.location) {
    if (!user) return void send(chat, { text: s(lang, "noProfile"), kb: [[openBtn(lang)]] }, { reply_markup: replyKeyboard(lang) });
    const upd = await db.user.update({ where: { id: user.id }, data: { latitude: round2(m.location.latitude), longitude: round2(m.location.longitude), locationAt: new Date() } });
    await tgCall("sendMessage", { chat_id: chat, text: s(lang, "locationSaved"), reply_markup: replyKeyboard(lang) });
    return void send(chat, settingsScreenFor(c, upd));
  }

  const media = extractMedia(m);
  if (media) {
    if (!user) return void send(chat, { text: s(lang, "noProfile"), kb: [[openBtn(lang)]] }, { reply_markup: replyKeyboard(lang) });
    if ((media.size ?? 0) > MAX_MEDIA_BYTES) return void tgCall("sendMessage", { chat_id: chat, text: s(lang, "mediaBig"), reply_markup: replyKeyboard(lang) });
    await db.media.upsert({ where: { ownerId_uniqueId: { ownerId: user.id, uniqueId: media.uniqueId } }, create: { ownerId: user.id, ...media }, update: {} });
    return void send(chat, { text: s(lang, "mediaSaved"), kb: [[openBtn(lang)]] });
  }

  const text = (m.text ?? "").trim();
  const cmd = text.match(/^\/(\w+)(?:@\w+)?(?:\s+(.*))?$/);
  if (cmd) {
    const name = cmd[1].toLowerCase();
    if (name === "start") return start(chat, c, cmd[2]?.trim());
    if (name === "app") return void send(chat, { text: s(lang, "bApp"), kb: [[openBtn(lang, "", s(lang, "bApp"))]] });
    if (name === "phone") return void askPhone(chat, lang);
    if (name === "location") return void askLocation(chat, lang);
    if (name === "language") return void send(chat, settingsScreen(c));
    const sec = COMMAND_SECTION[name];
    return void send(chat, await section(sec ?? "home", c));
  }
  // Reply-keyboard taps arrive as plain text.
  if (allOf("bCancel").includes(text)) return void tgCall("sendMessage", { chat_id: chat, text: "👌", reply_markup: replyKeyboard(lang) });
  const tap = TAP_SECTION.find(([k]) => allOf(k).includes(text));
  if (tap) return void send(chat, await section(tap[1], c));
  if (text) return void send(chat, await homeScreen(c));
}

const settingsScreenFor = (c: Ctx, user: NonNullable<Ctx["user"]>) => settingsScreen({ ...c, user });

async function start(chat: number, c: Ctx, payload?: string) {
  const { lang } = c;
  const link = payload?.match(/^(post|channel)_([\w-]+)$/);
  if (link) {
    const [, kind, id] = link;
    const title = kind === "post" ? (await db.post.findUnique({ where: { id }, select: { title: true } }))?.title : (await db.channel.findUnique({ where: { id }, select: { name: true } }))?.name;
    if (!title) return void send(chat, { text: s(lang, "postGone"), kb: [menuRow(lang)] });
    return void send(chat, { text: `${kind === "post" ? "📝" : "#️⃣"} <b>${esc(title)}</b>`, kb: [[deepBtn(s(lang, "bOpen"), payload!)], menuRow(lang)] });
  }
  if (payload === "phone") return void askPhone(chat, lang);
  if (payload === "location") return void askLocation(chat, lang);
  if (payload === "help") return void send(chat, helpScreen(c, botUsername()));
  // Install the persistent menu keyboard, then show the dashboard.
  await tgCall("sendMessage", { chat_id: chat, text: s(lang, "welcome", { name: esc(c.firstName) }), ...HTML, reply_markup: replyKeyboard(lang) });
  await send(chat, await homeScreen(c));
}

export async function handleCallback(q: CallbackQuery) {
  const c = await ctxFor(q.from);
  const { lang, user } = c;
  const [op, a, b] = (q.data ?? "").split(":");
  const answer = (text?: string) => tgCall("answerCallbackQuery", { callback_query_id: q.id, text });
  const chat = q.message?.chat.id ?? q.from.id;

  switch (op) {
    case "h": await answer(); return show(q, await homeScreen(c));
    case "f": await answer(); return show(q, await feedScreen(c, Number(a) || 0));
    case "c": await answer(); return show(q, await channelsScreen(c));
    case "e": await answer(); return show(q, await eventsScreen(c));
    case "nb": await answer(); return show(q, await nearbyScreen(c));
    case "p": await answer(); return show(q, await profileScreen(c));
    case "nt": await answer(); return show(q, await alertsScreen(c));
    case "s": await answer(); return show(q, settingsScreen(c));
    case "i": await answer(); return show(q, helpScreen(c, botUsername()));

    case "l": { // like toggle on a feed card
      if (!user) { await answer(s(lang, "noProfile").replace(/ 👇$/, "")); return; }
      const key = { userId_postId: { userId: user.id, postId: a } };
      const post = await db.post.findUnique({ where: { id: a }, select: { authorId: true } });
      if (!post) { await answer(s(lang, "postGone")); return; }
      if (await db.like.findUnique({ where: key })) await db.like.delete({ where: key });
      else { await db.like.create({ data: { userId: user.id, postId: a } }); await notify({ userId: post.authorId, actorId: user.id, type: "like", postId: a }); }
      await answer("💜");
      return show(q, await feedScreen(c, Number(b) || 0));
    }
    case "j": { // join / leave channel
      if (!user) { await answer(s(lang, "noProfile").replace(/ 👇$/, "")); return; }
      const key = { userId_channelId: { userId: user.id, channelId: a } };
      if (await db.membership.findUnique({ where: key })) await db.membership.delete({ where: key });
      else await db.membership.create({ data: { userId: user.id, channelId: a } }).catch(() => null);
      await answer("✓");
      return show(q, await channelsScreen(c));
    }
    case "r": { // RSVP toggle
      if (!user) { await answer(s(lang, "noProfile").replace(/ 👇$/, "")); return; }
      const key = { userId_eventId: { userId: user.id, eventId: a } };
      const going = !(await db.rsvp.findUnique({ where: key }));
      if (going) await db.rsvp.create({ data: { userId: user.id, eventId: a } }).catch(() => null); else await db.rsvp.delete({ where: key });
      await answer(s(lang, going ? "rsvpOn" : "rsvpOff"));
      return show(q, await eventsScreen(c));
    }
    case "nr": {
      if (user) await db.notification.updateMany({ where: { userId: user.id, readAt: null }, data: { readAt: new Date() } });
      await answer("✓");
      return show(q, await alertsScreen(c));
    }
    case "sb": case "sd": {
      if (!user) { await answer(); return; }
      const upd = op === "sb" ? await db.user.update({ where: { id: user.id }, data: { notifyBot: !user.notifyBot } }) : await db.user.update({ where: { id: user.id }, data: { locationShared: user.latitude != null && !user.locationShared } });
      await answer("✓");
      return show(q, settingsScreenFor(c, upd));
    }
    case "lg": {
      if (!isLang(a)) { await answer(); return; }
      const upd = user ? await db.user.update({ where: { id: user.id }, data: { language: a } }) : user;
      await answer("✓");
      const nc: Ctx = { ...c, lang: a, user: upd };
      // The persistent keyboard carries localised labels, so refresh it too.
      await tgCall("sendMessage", { chat_id: chat, text: "🌐", reply_markup: replyKeyboard(a) });
      return show(q, settingsScreen(nc));
    }
    case "sp": await answer(); await askPhone(chat, lang); return;
    case "sl": await answer(); await askLocation(chat, lang); return;
    default: await answer();
  }
}

/** Inline mode: share a post card from any chat. */
export async function handleInline(q: InlineQuery) {
  const lang = guessLang((await getUser(q.from.id))?.language, q.from.language_code);
  const term = q.query.trim().slice(0, 60);
  const posts = await db.post.findMany({
    where: term ? { OR: [{ title: { contains: term, mode: "insensitive" } }, { tags: { has: term.replace(/^#/, "").toLowerCase() } }] } : {},
    orderBy: { createdAt: "desc" }, take: 10, select: { id: true, title: true, body: true, author: { select: { name: true } }, _count: { select: { likes: true, comments: true } } },
  });
  const results = posts.map((p) => ({
    type: "article", id: p.id, title: p.title, description: `${p.author.name} · ${p.body.replace(/[#*`>_~\n]+/g, " ").trim().slice(0, 90)}`,
    input_message_content: { message_text: `📝 <b>${esc(p.title)}</b>\n<i>${esc(p.author.name)}</i>  ·  ❤️ ${p._count.likes}  💬 ${p._count.comments}`, parse_mode: "HTML" },
    reply_markup: { inline_keyboard: [[deepBtn(s(lang, "bOpen"), `post_${p.id}`)]] },
  }));
  await tgCall("answerInlineQuery", { inline_query_id: q.id, results, cache_time: 20, is_personal: false });
}
