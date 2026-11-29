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
