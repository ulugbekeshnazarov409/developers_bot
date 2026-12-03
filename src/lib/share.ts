import { getTg } from "@/lib/telegram";

export const postLink = (id: string) => `https://t.me/${process.env.NEXT_PUBLIC_BOT_USERNAME || "devcommunity_bot"}?startapp=post_${id}`;

/** Share a post through Telegram's native share sheet with a deep link back into the Mini App. */
export function sharePost(id: string, title: string) {
  const link = postLink(id);
  const url = `https://t.me/share/url?url=${encodeURIComponent(link)}&text=${encodeURIComponent(title)}`;
  const tg = getTg();
  if (tg?.openTelegramLink) tg.openTelegramLink(url);
  else window.open(url, "_blank", "noopener");
}

export const channelLink = (id: string) => `https://t.me/${process.env.NEXT_PUBLIC_BOT_USERNAME || "devcommunity_bot"}?startapp=channel_${id}`;

export function shareChannel(id: string, name: string) {
  const url = `https://t.me/share/url?url=${encodeURIComponent(channelLink(id))}&text=${encodeURIComponent(name)}`;
  const tg = getTg();
  if (tg?.openTelegramLink) tg.openTelegramLink(url);
  else window.open(url, "_blank", "noopener");
}

/** Opens the bot chat itself. */
export function openBot(start?: string) {
  const url = `https://t.me/${process.env.NEXT_PUBLIC_BOT_USERNAME || "devcommunity_bot"}${start ? `?start=${start}` : ""}`;
  const tg = getTg();
  if (tg?.openTelegramLink) tg.openTelegramLink(url); else window.open(url, "_blank", "noopener");
}

export function inviteFriends() {
  const bot = process.env.NEXT_PUBLIC_BOT_USERNAME || "devcommunity_bot";
  const url = `https://t.me/share/url?url=${encodeURIComponent(`https://t.me/${bot}`)}&text=${encodeURIComponent("Developer Community 🚀")}`;
  const tg = getTg();
  if (tg?.openTelegramLink) tg.openTelegramLink(url); else window.open(url, "_blank", "noopener");
}

export const devLink = (id: string) => `https://t.me/${process.env.NEXT_PUBLIC_BOT_USERNAME || "devcommunity_bot"}?startapp=dev_${id}`;

export function shareDev(id: string, name: string) {
  const url = `https://t.me/share/url?url=${encodeURIComponent(devLink(id))}&text=${encodeURIComponent(name)}`;
  const tg = getTg();
  if (tg?.openTelegramLink) tg.openTelegramLink(url); else window.open(url, "_blank", "noopener");
}

/** Parses a scanned/pasted Mini App deep link (t.me/<bot>?startapp=…) → its start param, or null. */
export function parseStartParam(text: string): string | null {
  try {
    const u = new URL(text.trim());
    if (!/^(www\.)?(t|telegram)\.me$/.test(u.hostname)) return null;
    return u.searchParams.get("startapp");
  } catch { return null; }
}

/**
 * Telegram's native story editor with a rendered card of the post (Bot API 7.8+). The card is served by
 * /api/og/post/[id]; Premium users also get a tappable link sticker back into the Mini App.
 * Returns false when this Telegram can't post stories (caller shows a hint).
 */
export function sharePostToStory(id: string, title: string, lang: string, premium: boolean): boolean {
  const tg = getTg();
  if (!tg?.shareToStory || !tg.isVersionAtLeast("7.8")) return false;
  const media = `${location.origin}/api/og/post/${encodeURIComponent(id)}?lang=${lang}`;
  tg.shareToStory(media, {
    text: `${title.slice(0, 150)}\n${postLink(id)}`,
    ...(premium ? { widget_link: { url: postLink(id), name: "DevBot" } } : {}),
  });
  return true;
}

/** Opens an external https link (Telegram's in-app browser when available). */
export function openExternal(url: string) {
  const tg = getTg();
  if (/^https?:\/\/t\.me\//.test(url) && tg?.openTelegramLink) tg.openTelegramLink(url);
  else if (tg?.openLink) tg.openLink(url);
  else window.open(url, "_blank", "noopener,noreferrer");
}
