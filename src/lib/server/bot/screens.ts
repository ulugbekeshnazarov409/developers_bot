import { db } from "@/lib/db";
import { distanceKm } from "../serialize";
import { translate, type Key } from "@/i18n/translate";
import { ago, cb, cut, deepBtn, esc, fmtDate, menuRow, openBtn, snippet, type Btn, type Screen } from "./ui";
import { s, type Lang } from "./strings";

export type Ctx = { lang: Lang; user: Awaited<ReturnType<typeof getUser>>; firstName: string };
export const getUser = (telegramId: number) => db.user.findUnique({ where: { telegramId: BigInt(telegramId) } });

const chanName = (lang: Lang, id: string, fb: string) => { const k = `chan.${id}.n` as Key; const v = translate(lang, k); return v === k ? fb : v; };
const LANG_LABEL: Record<Lang, string> = { uz: "O'zbekcha", en: "English", ru: "Русский" };
const needProfile = (lang: Lang): Screen => ({ text: s(lang, "noProfile"), kb: [[openBtn(lang, "", s(lang, "bApp"))]] });

/** Main menu: a compact dashboard + the section grid. */
export async function homeScreen(c: Ctx): Promise<Screen> {
  const { lang, user } = c;
  let stats = "";
  if (user) {
    const [unread, posts] = await Promise.all([db.notification.count({ where: { userId: user.id, readAt: null } }), db.post.count({ where: { authorId: user.id } })]);
    stats = `\n${s(lang, "homeStats", { n: unread, rep: user.reputation + posts * 10 })}`;
  }
  return {
    text: `${s(lang, "home")}${stats}`,
    kb: [
      [openBtn(lang, "", s(lang, "bApp"))],
      [cb(s(lang, "bFeed"), "f:0"), cb(s(lang, "bChannels"), "c")],
      [cb(s(lang, "bEvents"), "e"), cb(s(lang, "bNearby"), "nb")],
      [cb(s(lang, "bAlerts"), "nt"), cb(s(lang, "bProfile"), "p")],
      [cb(s(lang, "bSettings"), "s"), cb(s(lang, "bHelp"), "i")],
    ],
  };
}

/** Feed: one post per page as a card with like + pagination. */
export async function feedScreen(c: Ctx, page: number): Promise<Screen> {
  const { lang, user } = c;
  const total = await db.post.count();
  if (!total) return { text: s(lang, "feedEmpty"), kb: [[openBtn(lang, "", s(lang, "bApp"))], menuRow(lang)] };
  const i = Math.min(Math.max(page, 0), total - 1);
  const [p] = await db.post.findMany({
    orderBy: { createdAt: "desc" }, skip: i, take: 1,
    include: { author: { select: { name: true } }, channel: { select: { id: true, name: true } }, _count: { select: { likes: true, comments: true } }, likes: user ? { where: { userId: user.id }, select: { userId: true } } : false },
  });
  if (!p) return { text: s(lang, "feedEmpty"), kb: [menuRow(lang)] };
  const liked = Array.isArray(p.likes) && p.likes.length > 0;
  const text = [
    `📝 <b>${esc(p.title)}</b>${p.solvedCommentId ? `  ${s(lang, "solved")}` : ""}`,
    `<i>${esc(s(lang, "feedMeta", { author: p.author.name, channel: chanName(lang, p.channel.id, p.channel.name).toLowerCase(), ago: ago(p.createdAt, lang) }))}</i>`,
    "",
    esc(snippet(p.body)),
    p.tags.length ? `\n${p.tags.slice(0, 4).map((t) => `#${esc(t)}`).join("  ")}` : "",
    `\n💬 ${p._count.comments}   ·   ${i + 1}/${total}`,
  ].join("\n");
  const nav: Btn[] = [];
  if (i > 0) nav.push(cb("‹", `f:${i - 1}`));
  nav.push(cb(`${i + 1} / ${total}`, `f:${i}`));
  if (i < total - 1) nav.push(cb("›", `f:${i + 1}`));
  return { text, kb: [[cb(`${liked ? "💜" : "🤍"} ${p._count.likes}`, `l:${p.id}:${i}`), deepBtn(s(lang, "bOpen"), `post_${p.id}`)], nav, menuRow(lang)] };
}

export async function channelsScreen(c: Ctx): Promise<Screen> {
  const { lang, user } = c;
  const rows = await db.channel.findMany({
    orderBy: [{ memberships: { _count: "desc" } }, { sortOrder: "asc" }], take: 8,
    select: { id: true, name: true, _count: { select: { memberships: true } }, memberships: user ? { where: { userId: user.id }, select: { userId: true } } : false },
  });
  const lines = rows.map((r) => `• <b>${esc(chanName(lang, r.id, r.name))}</b>  ·  👥 ${r._count.memberships}`);
  return {
    text: `${s(lang, "channelsHead")}\n\n${lines.join("\n")}`,
    kb: [
      ...rows.map((r) => {
        const joined = Array.isArray(r.memberships) && r.memberships.length > 0;
        return [cb(`${joined ? "✓" : "➕"} ${cut(chanName(lang, r.id, r.name), 24)}`, `j:${r.id}`), deepBtn("↗", `channel_${r.id}`)];
      }),
      menuRow(lang),
    ],
  };
}

export async function eventsScreen(c: Ctx): Promise<Screen> {
  const { lang, user } = c;
  const rows = await db.event.findMany({
    where: { date: { gte: new Date() } }, orderBy: { date: "asc" }, take: 5,
    include: { _count: { select: { rsvps: true } }, rsvps: user ? { where: { userId: user.id }, select: { userId: true } } : false },
  });
  if (!rows.length) return { text: s(lang, "eventsNone"), kb: [[openBtn(lang, "/events", s(lang, "bApp"))], menuRow(lang)] };
  const text = `${s(lang, "eventsHead")}\n\n${rows.map((e) => s(lang, "eventLine", { title: esc(e.title), place: esc(e.place), date: fmtDate(e.date, lang), n: e._count.rsvps })).join("\n\n")}`;
  return {
    text,
    kb: [...rows.map((e) => [cb(`${Array.isArray(e.rsvps) && e.rsvps.length ? s(lang, "bGoingYes") : s(lang, "bGoing")} · ${cut(e.title, 18)}`, `r:${e.id}`)]), menuRow(lang)],
  };
}

export async function nearbyScreen(c: Ctx): Promise<Screen> {
  const { lang, user } = c;
  if (!user) return needProfile(lang);
  if (user.latitude == null || user.longitude == null) return { text: s(lang, "nearbyNoLoc"), kb: [[cb(s(lang, "bLocation"), "sl")], menuRow(lang)] };
  const origin = { latitude: user.latitude, longitude: user.longitude };
  const rows = await db.user.findMany({ where: { id: { not: user.id }, onboarded: true, locationShared: true, latitude: { not: null } }, take: 200, select: { id: true, name: true, username: true, role: true, latitude: true, longitude: true } });
  const sorted = rows.map((r) => ({ ...r, km: distanceKm(origin, { latitude: r.latitude!, longitude: r.longitude! }) })).sort((a, b) => a.km - b.km).slice(0, 8);
  if (!sorted.length) return { text: s(lang, "nearbyNone"), kb: [[openBtn(lang, "/developers", s(lang, "bApp"))], menuRow(lang)] };
  return {
    text: `${s(lang, "nearbyHead")}\n\n${sorted.map((r) => `• <b>${esc(r.name)}</b>${r.username ? ` @${esc(r.username)}` : ""}${r.role ? ` — ${esc(r.role)}` : ""}  <i>${Math.max(1, Math.round(r.km))} km</i>`).join("\n")}`,
    kb: [[openBtn(lang, "/developers", s(lang, "bApp"))], menuRow(lang)],
  };
}

export async function profileScreen(c: Ctx): Promise<Screen> {
  const { lang, user } = c;
  if (!user) return needProfile(lang);
  const [posts, comments, followers, following, channels] = await Promise.all([
    db.post.count({ where: { authorId: user.id } }), db.comment.count({ where: { authorId: user.id } }),
    db.follow.count({ where: { followingId: user.id } }), db.follow.count({ where: { followerId: user.id } }), db.membership.count({ where: { userId: user.id } }),
  ]);
  return {
    text: s(lang, "profile", { name: esc(user.name), username: user.username ? `  @${esc(user.username)}` : "", role: esc(user.role || "—"), rep: user.reputation + posts * 10, posts, comments, followers, following, channels }),
    kb: [[openBtn(lang, "/profile", s(lang, "bApp"))], menuRow(lang)],
  };
}

export async function alertsScreen(c: Ctx): Promise<Screen> {
  const { lang, user } = c;
  if (!user) return needProfile(lang);
  const [n, rows] = await Promise.all([
    db.notification.count({ where: { userId: user.id, readAt: null } }),
    db.notification.findMany({ where: { userId: user.id, readAt: null }, orderBy: { createdAt: "desc" }, take: 6, include: { actor: { select: { name: true } }, post: { select: { id: true, title: true } } } }),
  ]);
  if (!n) return { text: `${s(lang, "alertsHead")}\n\n${s(lang, "alertsNone")}`, kb: [[openBtn(lang, "/notifications", s(lang, "bApp"))], menuRow(lang)] };
  const key = { like: "nLike", comment: "nComment", follow: "nFollow", solved: "nSolved" } as const;
  const line = (x: (typeof rows)[number]) => `${s(lang, key[x.type as keyof typeof key] ?? "nLike", { name: esc(x.actor.name) })}${x.post ? `\n   <i>${esc(cut(x.post.title, 60))}</i>` : ""}  · ${ago(x.createdAt, lang)}`;
  return {
    text: `${s(lang, "alertsHead")} (${n})\n\n${rows.map(line).join("\n\n")}`,
    kb: [[cb(s(lang, "bReadAll"), "nr")], [openBtn(lang, "/notifications", s(lang, "bApp"))], menuRow(lang)],
  };
}

export function settingsScreen(c: Ctx): Screen {
  const { lang, user } = c;
  if (!user) return needProfile(lang);
  const yn = (v: boolean) => s(lang, v ? "on" : "off");
  return {
    text: `${s(lang, "settingsHead")}\n\n${s(lang, "setLine", { lang: LANG_LABEL[lang], notify: yn(user.notifyBot), phone: user.phone ? user.phone.replace(/^(\+?\d{3})\d+(\d{2})$/, "$1•••••$2") : s(lang, "notSet"), loc: user.locationAt ? s(lang, "set") : s(lang, "notSet"), share: yn(user.locationShared) })}`,
    kb: [
      [cb(LANG_LABEL.uz, "lg:uz"), cb(LANG_LABEL.en, "lg:en"), cb(LANG_LABEL.ru, "lg:ru")],
      [cb(s(lang, user.notifyBot ? "bNotifyOn" : "bNotifyOff"), "sb")],
      [cb(s(lang, "bPhone"), "sp"), cb(s(lang, "bLocation"), "sl")],
      ...(user.locationAt ? [[cb(s(lang, user.locationShared ? "bShareOn" : "bShareOff"), "sd")]] : []),
      menuRow(lang),
    ],
  };
}

export const helpScreen = (c: Ctx, bot: string): Screen => ({ text: s(c.lang, "help", { bot }), kb: [[openBtn(c.lang, "", s(c.lang, "bApp"))], menuRow(c.lang)] });
