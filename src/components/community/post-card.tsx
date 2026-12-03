"use client";
import { MediaPreview } from "@/components/media/media-preview";
import { Markdown } from "@/components/markdown/markdown";
import { memo } from "react";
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
import { gradientCss } from "@/lib/channel-theme";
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

const codeOf = (body: string) => body.match(/```(\w*)\n?([\s\S]*?)```/);
const plain = (body: string) => body.replace(/```[\s\S]*?```/g, " ").replace(/!\[[^\]]*\]\([^)]*\)/g, " ").replace(/\[([^\]]*)\]\([^)]*\)/g, "$1").replace(/^\s*(?:[-*>]|\d+\.|#+)\s+/gm, "").replace(/[*`_~|]/g, "").replace(/\s+/g, " ").trim();

/** First snippet of a post, rendered as a quiet code block. */
function CodePreview({ lang, code }: { lang: string; code: string }) {
  const lines = code.trim().split("\n");
  const shown = lines.slice(0, 6);
  return (
    <div className="code-block mt-2.5 overflow-hidden rounded-md">
      <div className="flex items-center justify-between border-b border-[var(--code-border)] px-3 py-1 font-mono text-[length:calc(0.6875rem*var(--fs-scale))] text-[var(--tok-comment)]">
        <span>{lang || "code"}</span>{lines.length > shown.length && <span>+{lines.length - shown.length}</span>}
      </div>
      <pre tabIndex={0} aria-label="code" className="overflow-x-auto px-3 py-2 outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-ring [mask-image:linear-gradient(90deg,#000_92%,transparent)]">{shown.join("\n")}</pre>
    </div>
  );
}

const LEVEL_KEY: Record<string, Key> = { junior: "level.junior.l", middle: "level.middle.l", senior: "level.senior.l" };

/** Editorial post row: hairline-separated, content-first. Metadata is quiet and optional (Appearance → metadata). */
function PostRowImpl({ post, onOpen, onTag, onAuthor }: { post: Post; onOpen: (id: string) => void; onTag?: (tag: string) => void; onAuthor?: (id: string) => void }) {
  const { t } = useT();
  const chText = useChannelText();
  const channel = useCommunity((s) => s.channels.find((c) => c.id === post.channelId));
  const menu = usePostMenu(post, onOpen);
  const code = codeOf(post.body);
  const a = post.author;
  const solved = !!post.solvedCommentId;

  return (
    <ContextMenuArea items={menu}>
      <article
        role="link" tabIndex={0} aria-label={post.title}
        onClick={() => { haptic.impact("light"); onOpen(post.id); }}
        onKeyDown={(e) => { if (e.key === "Enter") onOpen(post.id); }}
        className="post-row group hairline-b cursor-pointer px-4 py-4 outline-none transition-colors hover:bg-secondary/50 focus-visible:bg-secondary/70"
      >
        <div className="flex items-center gap-x-2">
          <button type="button" className="avatar-slot rounded-full outline-none" onClick={(e) => { e.stopPropagation(); onAuthor?.(a.id); }} aria-label={a.name}>
            <Avatar name={a.name} id={a.id} src={a.photoUrl ?? undefined} className="size-6" />
          </button>
          <span className="min-w-0 max-w-[9rem] shrink truncate text-[length:calc(0.8125rem*var(--fs-scale))] font-medium">{a.name}</span>
          {LEVEL_KEY[a.level] && <Badge variant="outline" className="meta max-[420px]:hidden">{t(LEVEL_KEY[a.level])}</Badge>}
          <span className="meta t-meta truncate"><span className="hidden sm:inline">{a.role ? `${a.role} · ` : ""}</span>{timeAgo(post.createdAt)}</span>
          {channel && <span className="chan-pill meta t-meta ml-auto min-w-0 max-w-[45%] shrink-0 truncate" style={{ "--g": gradientCss(channel.id) } as React.CSSProperties}><i aria-hidden />#{chText.name(channel.id, channel.name).toLowerCase()}</span>}
        </div>

        <h3 className="t-title mt-2">
          {post.title}
          {solved && <CheckCircle2 aria-label={t("post.solved")} className="ml-1.5 inline size-4 -translate-y-px text-success" />}
        </h3>
        {post.kind === "article" ? (
          // Articles read in full right in the feed; the rest stay as a two-line teaser.
          <div className="mt-2"><Markdown content={post.body} /></div>
        ) : (
          <>
            <p className="mt-1 line-clamp-2 text-[length:calc(0.875rem*var(--fs-scale))] leading-[var(--lh)] text-text-2">{plain(post.body)}</p>
            {code && <CodePreview lang={code[1]} code={code[2]} />}
          </>
        )}
        {post.media.length > 0 && <MediaPreview media={post.media} />}

        <div className="mt-2.5 flex flex-wrap items-center gap-x-3 gap-y-1">
          {post.kind !== "discussion" && <Badge data-kind={post.kind}>{t(`kind.${post.kind}` as Key)}</Badge>}
          {post.tags.map((tag) => (
            <button key={tag} type="button" onClick={(e) => { e.stopPropagation(); haptic.selection(); onTag?.(tag); }} className="font-mono text-[length:calc(0.75rem*var(--fs-scale))] text-subtle outline-none transition-colors hover:text-foreground focus-visible:text-foreground">#{tag}</button>
          ))}
        </div>
        <ActionBar post={post} className="-ml-2 mt-1.5" />
      </article>
    </ContextMenuArea>
  );
}
export const PostRow = memo(PostRowImpl);
