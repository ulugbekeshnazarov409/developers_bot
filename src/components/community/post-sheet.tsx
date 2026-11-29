"use client";
import { useState } from "react";
import { Send, Share2 } from "lucide-react";
import { Drawer, DrawerContent, DrawerTitle } from "@/components/ui/drawer";
import { Button } from "@/components/ui/button";
import { Markdown } from "@/components/chat/markdown";
import { useBackButton } from "@/hooks/use-telegram-buttons";
import { CHANNELS, type Comment } from "@/lib/community-data";
import { sharePost } from "@/lib/share";
import { timeAgo } from "@/lib/time";
import { haptic } from "@/lib/haptics";
import { useCommunity } from "@/store/community-store";
import { ActionBar } from "./post-card";
import { Avatar, useAuthor } from "./author";

function CommentRow({ c }: { c: Comment }) {
  const a = useAuthor(c.authorId);
  return (
    <div className="flex gap-3">
      <Avatar name={a.name} id={a.id} className="size-8 text-[13px]" />
      <div className="min-w-0 flex-1 rounded-2xl rounded-tl-md bg-card px-3.5 py-2.5">
        <p className="text-[13.5px] font-semibold">{a.name} <span className="font-normal text-muted-foreground">· {timeAgo(c.createdAt)}</span></p>
        <div className="mt-0.5"><Markdown content={c.body} /></div>
      </div>
    </div>
  );
}

export function PostSheet({ postId, onClose }: { postId: string | null; onClose: () => void }) {
  const post = useCommunity((s) => s.posts.find((p) => p.id === postId));
  const comments = useCommunity((s) => (postId ? s.comments[postId] : undefined)) ?? [];
  const addComment = useCommunity((s) => s.addComment);
  const [text, setText] = useState("");
  const author = useAuthor(post?.authorId ?? "");
  useBackButton(postId ? onClose : null);

  const submit = () => {
    if (!postId || !text.trim()) return;
    addComment(postId, text.trim());
    setText("");
    haptic.notify("success");
  };

  return (
    <Drawer open={!!postId} onOpenChange={(o) => !o && onClose()}>
      <DrawerContent>
        {post && (
          <div className="selectable space-y-4 px-4 pb-4 pt-2">
            <div className="flex items-center gap-3">
              <Avatar name={author.name} id={author.id} className="size-11" />
              <div className="min-w-0 flex-1">
                <p className="truncate text-[16px] font-semibold leading-tight">{author.name}</p>
                <p className="truncate text-[13px] text-muted-foreground">{CHANNELS.find((c) => c.id === post.channelId)?.name} · {timeAgo(post.createdAt)}</p>
              </div>
              <Button variant="secondary" size="icon" aria-label="Ulashish" onClick={() => sharePost(post.id, post.title)}><Share2 className="size-[18px]" /></Button>
            </div>
            <DrawerTitle className="text-[22px] font-bold leading-tight tracking-tight">{post.title}</DrawerTitle>
            <Markdown content={post.body} />
            <div className="flex flex-wrap gap-1.5">{post.tags.map((t) => <span key={t} className="text-[13px] font-medium text-primary">#{t}</span>)}</div>
            <ActionBar post={post} className="-ml-2.5 border-b border-border/70 pb-2" />

            <h2 className="text-[13px] font-medium uppercase tracking-wide text-muted-foreground">Izohlar · {comments.length}</h2>
            <div className="space-y-3">
              {comments.length === 0 && <p className="text-[14px] text-muted-foreground">Birinchi izohni siz yozing.</p>}
              {comments.map((c) => <CommentRow key={c.id} c={c} />)}
            </div>

            <form onSubmit={(e) => { e.preventDefault(); submit(); }} className="flex items-end gap-2 pt-1">
              <input
                value={text} onChange={(e) => setText(e.target.value)} placeholder="Izoh yozing..." enterKeyHint="send"
                className="h-11 flex-1 rounded-full bg-card px-4 text-[16px] outline-none placeholder:text-muted-foreground"
              />
              <Button type="submit" size="icon-lg" disabled={!text.trim()} noHaptic aria-label="Yuborish"><Send className="size-[18px]" /></Button>
            </form>
          </div>
        )}
      </DrawerContent>
    </Drawer>
  );
}
