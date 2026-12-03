"use client";
import { MediaPreview } from "@/components/media/media-preview";
import { Markdown } from "@/components/markdown/markdown";
import { memo, useLayoutEffect, useRef, useState } from "react";
import { motion } from "motion/react";
import { Bookmark, BookmarkFill, CheckCircle2, Copy, ExternalLink, Heart, HeartFill, MessageSquare, Share2 } from "@/components/icons";
import { toast } from "sonner";
import { cn } from "@/lib/utils";
import { Avatar } from "@/components/kit/avatar";
import { Badge } from "@/components/ui/badge";
import { AnimatedNumber } from "@/components/animated-number";
import { ContextMenuArea, type MenuEntry } from "@/components/kit/menu";
import { useChannelText, useT, type Key } from "@/i18n";
import type { Post } from "@/lib/types";
import { timeAgo } from "@/lib/time";
import { haptic } from "@/lib/haptics";
import { postLink, sharePost } from "@/lib/share";
import { useCommunity } from "@/store/community-store";

/** Icon + count action (like / comment / bookmark / share) used by rows and the post sheet. */
function Action({ label, active, onClick, children, count, tone }: { label: string; active?: boolean; onClick?: () => void; children: React.ReactNode; count?: number; tone?: "like" | "accent" }) {
  const Comp = onClick ? motion.button : motion.span;
  return (
    <Comp
      {...(onClick ? { type: "button" as const, "aria-pressed": active, onClick: (e: React.MouseEvent) => { e.stopPropagation(); onClick(); }, whileTap: { scale: 0.88 } } : {})}
      aria-label={label}
      className={cn("flex h-8 items-center gap-1.5 rounded-md px-2 text-[length:calc(0.78125rem*var(--fs-scale))] font-medium tabular-nums text-subtle outline-none transition-colors", onClick && "hover:bg-secondary hover:text-foreground focus-visible:ring-2 focus-visible:ring-ring", active && tone === "like" && "text-destructive", active && tone === "accent" && "text-foreground")}
    >
      {children}
      {count !== undefined && <AnimatedNumber value={count} />}
    </Comp>
  );
}

export function ActionBar({ post, className }: { post: Post; className?: string }) {
  const { t } = useT();
  const { toggleLike, toggleSave } = useCommunity();
  return (
    <div className={cn("flex items-center gap-0.5", className)}>
      <Action label={post.liked ? t("post.unlike") : t("post.like")} active={post.liked} tone="like" count={post.likes} onClick={() => { haptic.impact(post.liked ? "light" : "medium"); toggleLike(post.id); }}>
        {post.liked ? <HeartFill className="size-4" /> : <Heart className="size-4" />}
      </Action>
      <Action label={t("comments")} count={post.commentCount}><MessageSquare className="size-4" /></Action>
      <Action label={post.saved ? t("post.unsave") : t("post.save")} active={post.saved} tone="accent" onClick={() => { haptic.selection(); toggleSave(post.id); }}>
        {post.saved ? <BookmarkFill className="size-4" /> : <Bookmark className="size-4" />}
      </Action>
      <Action label={t("post.share")} onClick={() => sharePost(post.id, post.title)}><Share2 className="size-4" /></Action>
    </div>
  );
}

export function usePostMenu(post: Post, onOpen?: (id: string) => void): MenuEntry[] {
  const { t } = useT();
  const { toggleLike, toggleSave } = useCommunity();
  return [
    ...(onOpen ? [{ label: t("post.open"), icon: <ExternalLink className="size-4" />, onSelect: () => onOpen(post.id) } as MenuEntry] : []),
    { label: post.liked ? t("post.unlike") : t("post.like"), icon: post.liked ? <HeartFill className="size-4" /> : <Heart className="size-4" />, onSelect: () => toggleLike(post.id) },
    { label: post.saved ? t("post.unsave") : t("post.save"), icon: post.saved ? <BookmarkFill className="size-4" /> : <Bookmark className="size-4" />, onSelect: () => toggleSave(post.id) },
    { type: "separator" },
    { label: t("post.share"), icon: <Share2 className="size-4" />, onSelect: () => sharePost(post.id, post.title) },
    { label: t("post.copyLink"), icon: <Copy className="size-4" />, onSelect: () => { navigator.clipboard?.writeText(postLink(post.id)); toast.success(t("ed.copied")); } },
  ];
}


/** Body clipped to ~8 lines with a centred "Read more" that opens the whole post; shown only when the text really overflows. */
function ClippedBody({ body, onOpen }: { body: string; onOpen: () => void }) {
  const { t } = useT();
  const ref = useRef<HTMLDivElement>(null);
  const [overflow, setOverflow] = useState(false);
  useLayoutEffect(() => { const el = ref.current; if (el) setOverflow(el.scrollHeight > COLLAPSED_PX + 8); }, [body]);
  return (
    <div className="mt-1.5">
      <div ref={ref} style={overflow ? { maxHeight: COLLAPSED_PX } : undefined} className={cn("overflow-hidden", overflow && "[mask-image:linear-gradient(to_bottom,#000_65%,transparent)]")}>
        <Markdown content={body} className="leading-[1.5] [&>*+*]:mt-2" />
      </div>
      {overflow && (
        <button type="button" onClick={(e) => { e.stopPropagation(); haptic.impact("light"); onOpen(); }} className="mx-auto mt-1 block rounded-full px-4 py-1.5 text-center text-[length:calc(0.9375rem*var(--fs-scale))] font-medium text-primary outline-none active:bg-primary/10 focus-visible:ring-2 focus-visible:ring-ring">
          {t("post.showMore")}
        </button>
      )}
    </div>
  );
}
const COLLAPSED_PX = 208;

/** Editorial post row: hairline-separated, content-first. Metadata is quiet and optional (Appearance → metadata). */
function PostRowImpl({ post, onOpen, onTag, onAuthor }: { post: Post; onOpen: (id: string) => void; onTag?: (tag: string) => void; onAuthor?: (id: string) => void }) {
  const { t } = useT();
  const chText = useChannelText();
  const channel = useCommunity((s) => s.channels.find((c) => c.id === post.channelId));
  const menu = usePostMenu(post, onOpen);
  const a = post.author;
  const solved = !!post.solvedCommentId;

  return (
    <ContextMenuArea items={menu}>
      <article
        role="link" tabIndex={0} aria-label={post.title}
        onClick={() => { haptic.impact("light"); onOpen(post.id); }}
        onKeyDown={(e) => { if (e.key === "Enter") onOpen(post.id); }}
        className="post-row group hairline-b flex cursor-pointer gap-3 px-4 py-4 outline-none transition-colors hover:bg-secondary/50 focus-visible:bg-secondary/70"
      >
        <button type="button" className="avatar-slot h-fit shrink-0 rounded-full outline-none" onClick={(e) => { e.stopPropagation(); onAuthor?.(a.id); }} aria-label={a.name}>
          <Avatar name={a.name} id={a.id} src={a.photoUrl ?? undefined} className="size-11" />
        </button>
        <div className="min-w-0 flex-1">
          {/* Telegram-style source line: name in the accent colour, time on the right. */}
          <div className="flex items-baseline justify-between gap-2">
            <span className="min-w-0 truncate text-[length:calc(1rem*var(--fs-scale))] font-medium text-primary">{a.name}</span>
            <span className="t-meta shrink-0" suppressHydrationWarning>{timeAgo(post.createdAt)}</span>
          </div>
          {(channel || a.role) && (
            <p className="meta t-meta truncate">{a.role}{a.role && channel ? " · " : ""}{channel && <>#{chText.name(channel.id, channel.name)}</>}</p>
          )}

          <h3 className="t-title mt-1.5">
            {post.title}
            {solved && <CheckCircle2 aria-label={t("post.solved")} className="ml-1.5 inline size-4 -translate-y-px text-success" />}
          </h3>
          <ClippedBody body={post.body} onOpen={() => onOpen(post.id)} />
          {post.media.length > 0 && <MediaPreview media={post.media} />}

          <div className="mt-2.5 flex flex-wrap items-center gap-x-3 gap-y-1">
            {post.kind !== "discussion" && <Badge data-kind={post.kind}>{t(`kind.${post.kind}` as Key)}</Badge>}
            {post.tags.map((tag) => (
              <button key={tag} type="button" onClick={(e) => { e.stopPropagation(); haptic.selection(); onTag?.(tag); }} className="font-mono text-[length:calc(0.75rem*var(--fs-scale))] text-subtle outline-none hover:text-foreground focus-visible:text-foreground">#{tag}</button>
            ))}
          </div>
          <ActionBar post={post} className="-ml-2 mt-1.5" />
        </div>
      </article>
    </ContextMenuArea>
  );
}
export const PostRow = memo(PostRowImpl);
