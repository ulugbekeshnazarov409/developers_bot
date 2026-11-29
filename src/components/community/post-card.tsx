"use client";
import { motion } from "motion/react";
import { Bookmark, Heart, MessageCircle } from "lucide-react";
import { cn } from "@/lib/utils";
import { CHANNELS, type Post } from "@/lib/community-data";
import { timeAgo } from "@/lib/time";
import { haptic } from "@/lib/haptics";
import { useCommunity } from "@/store/community-store";
import { Avatar, useAuthor } from "./author";

export function ActionBar({ post, className }: { post: Post; className?: string }) {
  const { liked, saved, comments, toggleLike, toggleSave } = useCommunity();
  const isLiked = liked.includes(post.id), isSaved = saved.includes(post.id);
  return (
    <div className={cn("flex items-center gap-1 text-muted-foreground", className)}>
      <motion.button
        whileTap={{ scale: 0.85 }}
        aria-pressed={isLiked}
        aria-label="Yoqdi"
        onClick={(e) => { e.stopPropagation(); haptic.impact(isLiked ? "light" : "medium"); toggleLike(post.id); }}
        className={cn("flex h-9 items-center gap-1.5 rounded-full px-2.5 text-[14px] font-medium transition-colors active:bg-secondary", isLiked && "text-rose-500")}
      >
        <motion.span key={String(isLiked)} initial={{ scale: isLiked ? 0.5 : 1 }} animate={{ scale: 1 }} transition={{ type: "spring", stiffness: 500, damping: 12 }}>
          <Heart className={cn("size-[19px]", isLiked && "fill-current")} />
        </motion.span>
        {post.likes + (isLiked ? 1 : 0)}
      </motion.button>
      <span className="flex h-9 items-center gap-1.5 px-2.5 text-[14px] font-medium">
        <MessageCircle className="size-[19px]" /> {comments[post.id]?.length ?? 0}
      </span>
      <motion.button
        whileTap={{ scale: 0.85 }}
        aria-pressed={isSaved}
        aria-label="Saqlash"
        onClick={(e) => { e.stopPropagation(); haptic.selection(); toggleSave(post.id); }}
        className={cn("ml-auto grid size-9 place-items-center rounded-full transition-colors active:bg-secondary", isSaved && "text-primary")}
      >
        <Bookmark className={cn("size-[19px]", isSaved && "fill-current")} />
      </motion.button>
    </div>
  );
}

export function PostCard({ post, onOpen }: { post: Post; onOpen: (id: string) => void }) {
  const author = useAuthor(post.authorId);
  const channel = CHANNELS.find((c) => c.id === post.channelId);
  const preview = post.body.replace(/```[\s\S]*?```/g, " ‹kod› ").replace(/[*`#>]/g, "").replace(/\s+/g, " ").trim();

  return (
    <article
      role="button"
      tabIndex={0}
      onClick={() => { haptic.impact("light"); onOpen(post.id); }}
      onKeyDown={(e) => e.key === "Enter" && onOpen(post.id)}
      className="cursor-pointer rounded-2xl bg-card p-4 text-left outline-none transition-transform active:scale-[0.985]"
    >
      <div className="flex items-center gap-3">
        <Avatar name={author.name} id={author.id} />
        <div className="min-w-0 flex-1">
          <p className="truncate text-[15px] font-semibold leading-tight">{author.name}</p>
          <p className="truncate text-[12.5px] text-muted-foreground">{author.role} · {timeAgo(post.createdAt)}</p>
        </div>
        {channel && <span className="shrink-0 rounded-full bg-primary/12 px-2.5 py-1 text-[12px] font-medium text-primary">{channel.name}</span>}
      </div>
      <h3 className="mt-3 text-[17px] font-semibold leading-snug tracking-tight">{post.title}</h3>
      <p className="mt-1 line-clamp-2 text-[14.5px] leading-snug text-muted-foreground">{preview}</p>
      {post.tags.length > 0 && (
        <div className="mt-2.5 flex flex-wrap gap-1.5">
          {post.tags.map((t) => <span key={t} className="text-[13px] font-medium text-primary">#{t}</span>)}
        </div>
      )}
      <ActionBar post={post} className="-mb-1.5 -ml-2.5 mt-2" />
    </article>
  );
}
