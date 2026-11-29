"use client";
import { memo } from "react";
import { AnimatePresence, motion } from "motion/react";
import { Bookmark, Heart, MessageCircle } from "lucide-react";
import { cn } from "@/lib/utils";
import { Avatar } from "@/components/ui/avatar";
import { Badge } from "@/components/ui/badge";
import { AnimatedNumber } from "@/components/animated-number";
import { useT, type Key } from "@/i18n";
import type { Post } from "@/lib/types";
import { timeAgo } from "@/lib/time";
import { haptic } from "@/lib/haptics";
import { gradientCss } from "@/lib/channel-theme";
import { ContextMenuArea, type MenuEntry } from "@/components/ui/menu";
import { postLink, sharePost } from "@/lib/share";
import { toast } from "sonner";
import { BadgeCheck, Copy, ExternalLink, Share2 } from "lucide-react";
import { useCommunity } from "@/store/community-store";

const BURST = [0, 60, 120, 180, 240, 300];

export function ActionBar({ post, className }: { post: Post; className?: string }) {
  const { toggleLike, toggleSave } = useCommunity();
  return (
    <div className={cn("flex items-center gap-1 text-muted-foreground", className)}>
      <motion.button
        whileTap={{ scale: 0.85 }} aria-pressed={post.liked} aria-label="Like"
        onClick={(e) => { e.stopPropagation(); haptic.impact(post.liked ? "light" : "medium"); toggleLike(post.id); }}
        className={cn("relative flex h-9 items-center gap-1.5 rounded-full px-2.5 text-[14px] font-medium transition-colors active:bg-secondary", post.liked && "text-rose-500")}
      >
        <span className="relative">
          <motion.span key={String(post.liked)} initial={{ scale: post.liked ? 0.4 : 1 }} animate={{ scale: 1 }} transition={{ type: "spring", stiffness: 520, damping: 11 }} className="block">
            <Heart className={cn("size-[19px]", post.liked && "fill-current")} />
          </motion.span>
          <AnimatePresence>
            {post.liked && BURST.map((a) => (
              <motion.span
                key={a} aria-hidden className="absolute left-1/2 top-1/2 size-1 rounded-full bg-rose-400"
                initial={{ x: 0, y: 0, opacity: 1, scale: 1 }}
                animate={{ x: Math.cos((a * Math.PI) / 180) * 16, y: Math.sin((a * Math.PI) / 180) * 16, opacity: 0, scale: 0.3 }}
                transition={{ duration: 0.5, ease: "easeOut" }}
              />
            ))}
          </AnimatePresence>
        </span>
        <AnimatedNumber value={post.likes} />
      </motion.button>
      <span className="flex h-9 items-center gap-1.5 px-2.5 text-[14px] font-medium">
        <MessageCircle className="size-[19px]" /> <AnimatedNumber value={post.commentCount} />
      </span>
      <motion.button
        whileTap={{ scale: 0.8, rotate: -8 }} aria-pressed={post.saved} aria-label="Save"
        onClick={(e) => { e.stopPropagation(); haptic.selection(); toggleSave(post.id); }}
        className={cn("ml-auto grid size-9 place-items-center rounded-full transition-colors active:bg-secondary", post.saved && "text-primary")}
      >
        <Bookmark className={cn("size-[19px]", post.saved && "fill-current")} />
      </motion.button>
    </div>
  );
}

const codeOf = (body: string) => body.match(/```(\w*)\n?([\s\S]*?)```/);
const plain = (body: string) => body.replace(/```[\s\S]*?```/g, " ").replace(/[*`#>]/g, "").replace(/\s+/g, " ").trim();

function useChannelLabel(channelId: string) {
  const { t } = useT();
  const channel = useCommunity((s) => s.channels.find((c) => c.id === channelId));
  if (!channel) return "";
  const k = `chan.${channel.id}.n` as Key;
  return t(k) === k ? channel.name : t(k);
}

/** Mini code window shown for posts that contain a snippet. */
function CodePreview({ lang, code }: { lang: string; code: string }) {
  const lines = code.trim().split("\n").slice(0, 4);
  return (
    <div className="mt-3 overflow-hidden rounded-xl bg-[oklch(0.16_0.02_275)] ring-1 ring-white/10">
      <div className="flex items-center gap-1.5 border-b border-white/10 px-3 py-1.5">
        <span className="size-2 rounded-full bg-red-400/80" /><span className="size-2 rounded-full bg-amber-400/80" /><span className="size-2 rounded-full bg-emerald-400/80" />
        <span className="ml-2 font-mono text-[11px] text-white/45">{lang || "code"}</span>
      </div>
      <pre className="overflow-hidden px-3 py-2 font-mono text-[12px] leading-[1.55] text-white/85">{lines.join("\n")}</pre>
    </div>
  );
}

export function usePostMenu(post: Post, onOpen?: (id: string) => void): MenuEntry[] {
  const { t } = useT();
  const { toggleLike, toggleSave } = useCommunity();
  return [
    ...(onOpen ? [{ label: t("post.open"), icon: <ExternalLink className="size-4" />, onSelect: () => onOpen(post.id) } as MenuEntry] : []),
    { label: post.liked ? t("post.unlike") : t("post.like"), icon: <Heart className={cn("size-4", post.liked && "fill-current text-rose-500")} />, onSelect: () => toggleLike(post.id) },
    { label: post.saved ? t("post.unsave") : t("post.save"), icon: <Bookmark className={cn("size-4", post.saved && "fill-current text-primary")} />, onSelect: () => toggleSave(post.id) },
    { type: "separator" },
    { label: t("post.share"), icon: <Share2 className="size-4" />, onSelect: () => sharePost(post.id, post.title) },
    { label: t("post.copyLink"), icon: <Copy className="size-4" />, onSelect: () => { navigator.clipboard?.writeText(postLink(post.id)); toast.success(t("ed.copied")); } },
  ];
}

function PostCardImpl({ post, onOpen, onTag }: { post: Post; onOpen: (id: string) => void; onTag?: (tag: string) => void }) {
  const { t } = useT();
  const author = post.author;
  const menu = usePostMenu(post, onOpen);
  const channelName = useChannelLabel(post.channelId);
  const code = codeOf(post.body);

  return (
    <ContextMenuArea items={menu}>
    <motion.article
      role="button" tabIndex={0} whileTap={{ scale: 0.985 }}
      onClick={() => { haptic.impact("light"); onOpen(post.id); }}
      onKeyDown={(e) => e.key === "Enter" && onOpen(post.id)}
      className="card-surface relative cursor-pointer overflow-hidden rounded-[1.375rem] p-4 pl-5 text-left outline-none"
    >
      <span aria-hidden className="absolute inset-y-0 left-0 w-1" style={{ background: gradientCss(post.channelId, 180) }} />
      <div className="flex items-center gap-3">
        <span className="rounded-full p-[2px]" style={{ background: gradientCss(post.channelId) }}>
          <span className="block rounded-full bg-card p-[2px]"><Avatar name={author.name} id={author.id} src={author.photoUrl ?? undefined} className="size-9 text-[14px]" /></span>
        </span>
        <div className="min-w-0 flex-1">
          <p className="truncate text-[15px] font-semibold leading-tight">{author.name}</p>
          <p className="truncate text-[12.5px] text-muted-foreground">{author.role || "Developer"} · {timeAgo(post.createdAt)}</p>
        </div>
        {channelName && (
          <Badge className="gap-1.5 bg-secondary text-foreground">
            <span className="size-1.5 rounded-full" style={{ background: gradientCss(post.channelId) }} />{channelName}
          </Badge>
        )}
      </div>
      <h3 className="mt-3 text-[17px] font-semibold leading-snug tracking-tight">{post.solvedCommentId && <BadgeCheck aria-label={t("post.solved")} className="mr-1 inline size-[18px] -translate-y-px text-emerald-500" />}{post.title}</h3>
      <p className="mt-1 line-clamp-2 text-[14.5px] leading-snug text-muted-foreground">{plain(post.body)}</p>
      {code && <CodePreview lang={code[1]} code={code[2]} />}
      {post.tags.length > 0 && (
        <div className="mt-2.5 flex flex-wrap gap-x-2.5 gap-y-1">
          {post.tags.map((tag) => (
            <button key={tag} onClick={(e) => { e.stopPropagation(); haptic.selection(); onTag?.(tag); }} className="text-[13px] font-medium text-primary active:opacity-60">#{tag}</button>
          ))}
        </div>
      )}
      <ActionBar post={post} className="-mb-1.5 -ml-2.5 mt-2" />
    </motion.article>
    </ContextMenuArea>
  );
}

/** Pinterest-style tile for the masonry grid: tall gradient cover, title, author + likes. */
function PostTileImpl({ post, onOpen }: { post: Post; onOpen: (id: string) => void }) {
  const code = codeOf(post.body);
  const channelName = useChannelLabel(post.channelId);
  const toggleLike = useCommunity((s) => s.toggleLike);
  const tall = post.title.length % 3 === 0 || !!code; // deterministic height variety

  return (
    <motion.article
      role="button" tabIndex={0} whileTap={{ scale: 0.97 }}
      onClick={() => { haptic.impact("light"); onOpen(post.id); }}
      onKeyDown={(e) => e.key === "Enter" && onOpen(post.id)}
      className="card-surface mb-3 break-inside-avoid cursor-pointer overflow-hidden rounded-[1.25rem] outline-none"
    >
      <div className="relative overflow-hidden p-3.5 text-white" style={{ background: gradientCss(post.channelId), minHeight: tall ? 150 : 104 }}>
        <span aria-hidden className="absolute -right-6 -top-6 size-24 rounded-full bg-white/20 blur-xl" />
        <span className="relative inline-flex rounded-full bg-black/20 px-2 py-0.5 text-[11px] font-semibold backdrop-blur">{channelName}</span>
        {code ? <pre className="relative mt-2.5 overflow-hidden rounded-lg bg-black/30 p-2 font-mono text-[10.5px] leading-snug text-white/90">{code[2].trim().split("\n").slice(0, 4).join("\n")}</pre>
          : <p className="relative mt-2.5 line-clamp-3 text-[13px] font-medium leading-snug text-white/90">{plain(post.body)}</p>}
      </div>
      <div className="p-3">
        <h3 className="line-clamp-3 text-[14.5px] font-semibold leading-snug tracking-tight">{post.title}</h3>
        <div className="mt-2.5 flex items-center gap-2">
          <Avatar name={post.author.name} id={post.author.id} src={post.author.photoUrl ?? undefined} className="size-5 text-[10px]" />
          <span className="min-w-0 flex-1 truncate text-[12px] text-muted-foreground">{post.author.name}</span>
          <button aria-label="Like" onClick={(e) => { e.stopPropagation(); haptic.impact("light"); toggleLike(post.id); }} className={cn("flex items-center gap-1 text-[12px] font-medium", post.liked ? "text-rose-500" : "text-muted-foreground")}>
            <Heart className={cn("size-3.5", post.liked && "fill-current")} /> <AnimatedNumber value={post.likes} />
          </button>
        </div>
      </div>
    </motion.article>
  );
}

export const PostCard = memo(PostCardImpl);
export const PostTile = memo(PostTileImpl);
