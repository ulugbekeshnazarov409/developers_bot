"use client";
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

export function PostCard({ post, onOpen, onTag }: { post: Post; onOpen: (id: string) => void; onTag?: (tag: string) => void }) {
  const { t } = useT();
  const author = post.author;
  const channel = useCommunity((s) => s.channels.find((c) => c.id === post.channelId));
  const preview = post.body.replace(/```[\s\S]*?```/g, " ‹code› ").replace(/[*`#>]/g, "").replace(/\s+/g, " ").trim();
  const channelName = channel ? (t(`chan.${channel.id}.n` as Key) === `chan.${channel.id}.n` ? channel.name : t(`chan.${channel.id}.n` as Key)) : "";

  return (
    <motion.article
      role="button" tabIndex={0} whileTap={{ scale: 0.985 }}
      onClick={() => { haptic.impact("light"); onOpen(post.id); }}
      onKeyDown={(e) => e.key === "Enter" && onOpen(post.id)}
      className="cursor-pointer rounded-2xl bg-card p-4 text-left outline-none"
    >
      <div className="flex items-center gap-3">
        <Avatar name={author.name} id={author.id} />
        <div className="min-w-0 flex-1">
          <p className="truncate text-[15px] font-semibold leading-tight">{author.name}</p>
          <p className="truncate text-[12.5px] text-muted-foreground">{author.role || "Developer"} · {timeAgo(post.createdAt)}</p>
        </div>
        {channelName && <Badge>{channelName}</Badge>}
      </div>
      <h3 className="mt-3 text-[17px] font-semibold leading-snug tracking-tight">{post.title}</h3>
      <p className="mt-1 line-clamp-2 text-[14.5px] leading-snug text-muted-foreground">{preview}</p>
      {post.tags.length > 0 && (
        <div className="mt-2.5 flex flex-wrap gap-x-2.5 gap-y-1">
          {post.tags.map((tag) => (
            <button key={tag} onClick={(e) => { e.stopPropagation(); haptic.selection(); onTag?.(tag); }} className="text-[13px] font-medium text-primary active:opacity-60">#{tag}</button>
          ))}
        </div>
      )}
      <ActionBar post={post} className="-mb-1.5 -ml-2.5 mt-2" />
    </motion.article>
  );
}
