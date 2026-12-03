import { db } from "@/lib/db";
import { translate, type Key } from "@/i18n/translate";
import { botUsername } from "@/lib/server/bot-api";
import { HttpError, route } from "@/lib/server/http";
import { plainExcerpt, renderStoryCard } from "@/lib/server/story-card";

type P = { id: string };

/**
 * Public story card for a post (PNG, 1080×1920). Telegram's story editor downloads `media_url` itself, without the
 * user's init data, so this is unauthenticated: it only shows what any member already sees in the feed.
 */
export const GET = route<P>(async (req, { id }) => {
  const lang = new URL(req.url).searchParams.get("lang") ?? "uz";
  const post = await db.post.findUnique({
    where: { id },
    select: { title: true, body: true, kind: true, channel: { select: { name: true } }, author: { select: { name: true, username: true } }, _count: { select: { likes: true, comments: true } } },
  });
  if (!post) throw new HttpError(404, "not found");
  return renderStoryCard({
    title: post.title, excerpt: plainExcerpt(post.body), kind: post.kind, kindLabel: translate(lang, `kind.${post.kind}` as Key), channel: post.channel.name,
    author: post.author.name, username: post.author.username, likes: post._count.likes, comments: post._count.comments,
    cta: translate(lang, "share.storyCta"), bot: botUsername(),
  });
});
