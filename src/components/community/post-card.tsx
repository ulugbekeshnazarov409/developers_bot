"use client";
import { MediaPreview } from "@/components/media/media-preview";
import { Markdown } from "@/components/markdown/markdown";
import { memo, useLayoutEffect, useRef, useState } from "react";
import { Bookmark, BookmarkFill, CheckCircle2, Copy, ExternalLink, Heart, HeartFill, MessageSquare, Share2, StoryShare } from "@/components/icons";
import { toast } from "sonner";
import { cn } from "@/lib/utils";
import { Avatar } from "@/components/kit/avatar";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { AnimatedNumber } from "@/components/animated-number";
import { ContextMenuArea, type MenuEntry } from "@/components/kit/menu";
import { useChannelText, useT, type Key } from "@/i18n";
import type { Post } from "@/lib/types";
import { timeAgo } from "@/lib/time";
import { haptic } from "@/lib/haptics";
import { postLink, sharePost } from "@/lib/share";
import { useCommunity } from "@/store/community-store";
import { useStoryShare } from "@/hooks/use-story-share";

/** Icon + count action (like / comment / bookmark / share) built on the shadcn Button; shared by cards and the post sheet. */
function Action({ label, active, onClick, children, count, tone }: { label: string; active?: boolean; onClick?: () => void; children: React.ReactNode; count?: number; tone?: "like" | "accent" }) {
  return (
    <Button
      type="button" variant="ghost" size="sm" aria-label={label} aria-pressed={onClick ? active : undefined}
      onClick={onClick ? (e) => { e.stopPropagation(); onClick(); } : undefined}
      className={cn("h-9 gap-1.5 rounded-pill px-3 text-[length:calc(0.8125rem*var(--fs-scale))] font-medium tabular-nums text-muted-foreground active:scale-95", !onClick && "pointer-events-none",
        active && tone === "like" && "text-destructive", active && tone === "accent" && "text-primary")}
    >
      {children}
      {count !== undefined && <AnimatedNumber value={count} />}
    </Button>
  );
}

export function ActionBar({ post, className }: { post: Post; className?: string }) {
  const { t } = useT();
  const { toggleLike, toggleSave } = useCommunity();
  return (
    <div className={cn("flex items-center justify-between", className)}>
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
  const toStory = useStoryShare();
  return [
    ...(onOpen ? [{ label: t("post.open"), icon: <ExternalLink className="size-4" />, onSelect: () => onOpen(post.id) } as MenuEntry] : []),
    { label: post.liked ? t("post.unlike") : t("post.like"), icon: post.liked ? <HeartFill className="size-4" /> : <Heart className="size-4" />, onSelect: () => toggleLike(post.id) },
    { label: post.saved ? t("post.unsave") : t("post.save"), icon: post.saved ? <BookmarkFill className="size-4" /> : <Bookmark className="size-4" />, onSelect: () => toggleSave(post.id) },
    { type: "separator" },
    { label: t("post.share"), icon: <Share2 className="size-4" />, onSelect: () => sharePost(post.id, post.title) },
    { label: t("share.toStory"), icon: <StoryShare className="size-4" />, onSelect: () => toStory(post.id, post.title) },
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
        <button type="button" onClick={(e) => { e.stopPropagation(); haptic.impact("light"); onOpen(); }} className="mx-auto mt-1 block rounded-pill px-4 py-1.5 text-center text-[length:calc(0.9375rem*var(--fs-scale))] font-medium text-primary outline-none active:bg-primary/10 focus-visible:ring-2 focus-visible:ring-ring">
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
      <div className="px-3 py-1.5">
        <Card
          role="link" tabIndex={0} aria-label={post.title}
          onClick={() => { haptic.impact("light"); onOpen(post.id); }}
          onKeyDown={(e) => { if (e.key === "Enter") onOpen(post.id); }}
          className="post-card cursor-pointer gap-3 rounded-2xl pb-2.5 pt-4 shadow-sm outline-none transition-[box-shadow,transform] hover:ring-foreground/20 focus-visible:ring-2 focus-visible:ring-ring active:scale-[0.995]"
        >
          <CardHeader className="px-4">
            <div className="flex min-w-0 items-center gap-3">
              <button type="button" className="avatar-slot shrink-0 rounded-full outline-none" onClick={(e) => { e.stopPropagation(); onAuthor?.(a.id); }} aria-label={a.name}>
                <Avatar name={a.name} id={a.id} src={a.photoUrl ?? undefined} className="size-10" />
              </button>
              <div className="min-w-0 flex-1">
                <CardTitle className="truncate text-[length:calc(0.9375rem*var(--fs-scale))] font-semibold">{a.name}</CardTitle>
                <CardDescription className="meta truncate text-xs" suppressHydrationWarning>{a.role ? `${a.role} · ` : ""}{timeAgo(post.createdAt)}</CardDescription>
              </div>
              {channel && <Badge variant="secondary" className="min-w-0 max-w-[42%] shrink justify-start"><span className="truncate">#{chText.name(channel.id, channel.name)}</span></Badge>}
            </div>
          </CardHeader>

          <CardContent className="space-y-2 px-4">
            <h3 className="t-title">
              {post.title}
              {solved && <CheckCircle2 aria-label={t("post.solved")} className="ml-1.5 inline size-4 -translate-y-px text-success" />}
            </h3>
            <ClippedBody body={post.body} onOpen={() => onOpen(post.id)} />
            {post.media.length > 0 && <MediaPreview media={post.media} />}
            {(post.kind !== "discussion" || post.tags.length > 0) && (
              <div className="flex flex-wrap items-center gap-1.5 pt-0.5">
                {post.kind !== "discussion" && <Badge data-kind={post.kind}>{t(`kind.${post.kind}` as Key)}</Badge>}
                {post.tags.map((tag) => (
                  <Badge key={tag} variant="outline" render={<button type="button" onClick={(e) => { e.stopPropagation(); haptic.selection(); onTag?.(tag); }} />} className="cursor-pointer font-mono text-[11px] text-muted-foreground hover:text-foreground">#{tag}</Badge>
                ))}
              </div>
            )}
          </CardContent>

          <div className="mx-4 border-t border-border pt-2">
            <ActionBar post={post} className="w-full" />
          </div>
        </Card>
      </div>
    </ContextMenuArea>
  );
}
export const PostRow = memo(PostRowImpl);
