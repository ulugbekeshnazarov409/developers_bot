"use client";
import { useState } from "react";
import { Copy, MoreHorizontal, Pencil, Send, Share2, Trash2, Bookmark } from "lucide-react";
import { toast } from "sonner";
import { Drawer, DrawerContent, DrawerTitle } from "@/components/ui/drawer";
import { Button } from "@/components/ui/button";
import { Markdown } from "@/components/chat/markdown";
import { useBackButton } from "@/hooks/use-telegram-buttons";
import { ApiError } from "@/lib/api";
import { DropdownMenu, type MenuEntry } from "@/components/ui/menu";
import { ConfirmDialog } from "@/components/ui/alert-dialog";
import { Textarea } from "@/components/ui/textarea";
import { tNow, useChannelText, useT } from "@/i18n";
import { postLink, sharePost } from "@/lib/share";
import { timeAgo } from "@/lib/time";
import { haptic } from "@/lib/haptics";
import type { Comment } from "@/lib/types";
import { useCommunity } from "@/store/community-store";
import { ActionBar } from "./post-card";
import { Avatar } from "@/components/ui/avatar";
import { ComposerSheet } from "./composer-sheet";

const err = (e: unknown) => toast.error(e instanceof ApiError ? e.message : tNow("err.network"));

function CommentRow({ c, mine }: { c: Comment; mine: boolean }) {
  const { t } = useT();
  const { editComment, removeComment } = useCommunity();
  const [editing, setEditing] = useState(false);
  const [text, setText] = useState(c.body);

  const save = () => {
    if (!text.trim()) return;
    editComment(c.id, text.trim()).then(() => setEditing(false)).catch(err);
  };

  return (
    <div className="flex gap-3">
      <Avatar name={c.author.name} id={c.author.id} className="size-8 text-[13px]" />
      <div className="min-w-0 flex-1 rounded-2xl rounded-tl-md bg-card px-3.5 py-2.5">
        <p className="text-[13.5px] font-semibold">{c.author.name} <span className="font-normal text-muted-foreground">· {timeAgo(c.createdAt)}</span></p>
        {editing ? (
          <div className="mt-1.5 space-y-2">
            <Textarea value={text} onChange={(e) => setText(e.target.value)} rows={2} className="rounded-lg bg-secondary px-3 py-2 text-[15px] ring-0" />
            <div className="flex gap-2"><Button size="sm" onClick={save}>{t("post.save")}</Button><Button size="sm" variant="ghost" onClick={() => { setEditing(false); setText(c.body); }}>{t("common.cancel")}</Button></div>
          </div>
        ) : (
          <div className="mt-0.5"><Markdown content={c.body} /></div>
        )}
        {mine && !editing && (
          <div className="mt-1 flex gap-3 text-[13px] font-medium text-muted-foreground">
            <button onClick={() => setEditing(true)} className="active:opacity-60">{t("post.edit")}</button>
            <button onClick={() => removeComment(c.id).catch(err)} className="text-destructive active:opacity-60">{t("post.delete")}</button>
          </div>
        )}
      </div>
    </div>
  );
}

export function PostSheet({ postId, onClose }: { postId: string | null; onClose: () => void }) {
  const { t } = useT();
  const chText = useChannelText();
  const post = useCommunity((s) => s.posts.find((p) => p.id === postId));
  const channel = useCommunity((s) => s.channels.find((c) => c.id === post?.channelId));
  const comments = useCommunity((s) => (postId ? s.comments[postId] : undefined)) ?? [];
  const meId = useCommunity((s) => s.me?.id);
  const isAdmin = useCommunity((s) => s.me?.isAdmin);
  const { addComment, removePost, toggleSave } = useCommunity();
  const [text, setText] = useState("");
  const [sending, setSending] = useState(false);
  const [editing, setEditing] = useState(false);
  const [confirmDelete, setConfirmDelete] = useState(false);
  useBackButton(postId && !editing ? onClose : null);

  const mine = !!post && post.author.id === meId;

  const submit = () => {
    if (!postId || !text.trim() || sending) return;
    setSending(true);
    addComment(postId, text.trim())
      .then(() => { setText(""); haptic.notify("success"); })
      .catch(err)
      .finally(() => setSending(false));
  };

  const del = () => {
    if (!post) return;
    removePost(post.id).then(() => { haptic.notify("warning"); onClose(); }).catch(err);
  };

  return (
    <Drawer open={!!postId} onOpenChange={(o) => { if (!o) onClose(); }}>
      <DrawerContent>
        {post && (
          <div className="selectable space-y-4 px-4 pb-4 pt-2">
            <div className="flex items-center gap-3">
              <Avatar name={post.author.name} id={post.author.id} className="size-11" />
              <div className="min-w-0 flex-1">
                <p className="truncate text-[16px] font-semibold leading-tight">{post.author.name}</p>
                <p className="truncate text-[13px] text-muted-foreground">{channel ? chText.name(channel.id, channel.name) : ""} · {timeAgo(post.createdAt)}</p>
              </div>
              <DropdownMenu
                trigger={<Button variant="secondary" size="icon" aria-label={t("post.menu")}><MoreHorizontal className="size-[18px]" /></Button>}
                items={[
                  { label: t("post.share"), icon: <Share2 className="size-4" />, onSelect: () => sharePost(post.id, post.title) },
                  { label: t("post.copyLink"), icon: <Copy className="size-4" />, onSelect: () => { navigator.clipboard?.writeText(postLink(post.id)); toast.success(t("ed.copied")); } },
                  { label: post.saved ? t("post.unsave") : t("post.save"), icon: <Bookmark className="size-4" />, onSelect: () => toggleSave(post.id) },
                  ...(mine || isAdmin ? ([{ type: "separator" }] as MenuEntry[]) : []),
                  ...(mine ? ([{ label: t("post.edit"), icon: <Pencil className="size-4" />, onSelect: () => setEditing(true) }] as MenuEntry[]) : []),
                  ...(mine || isAdmin ? ([{ label: t("post.delete"), icon: <Trash2 className="size-4" />, destructive: true, onSelect: () => setConfirmDelete(true) }] as MenuEntry[]) : []),
                ]}
              />
            </div>
            <DrawerTitle className="text-[22px] font-bold leading-tight tracking-tight">{post.title}</DrawerTitle>
            <Markdown content={post.body} />
            <div className="flex flex-wrap gap-1.5">{post.tags.map((t) => <span key={t} className="text-[13px] font-medium text-primary">#{t}</span>)}</div>
            <ActionBar post={post} className="-ml-2.5 border-b border-border/70 pb-2" />

            <h2 className="text-[13px] font-medium uppercase tracking-wide text-muted-foreground">{t("comments")} · {comments.length}</h2>
            <div className="space-y-3">
              {comments.length === 0 && <p className="text-[14px] text-muted-foreground">{t("comments.empty")}</p>}
              {comments.map((c) => <CommentRow key={c.id} c={c} mine={c.author.id === meId} />)}
            </div>

            <form onSubmit={(e) => { e.preventDefault(); submit(); }} className="flex items-end gap-2 pt-1">
              <input
                value={text} onChange={(e) => setText(e.target.value)} placeholder={t("comment.ph")} enterKeyHint="send" maxLength={2000}
                className="h-11 flex-1 rounded-full bg-card px-4 text-[16px] outline-none placeholder:text-muted-foreground"
              />
              <Button type="submit" size="icon-lg" disabled={!text.trim() || sending} noHaptic aria-label={t("comment.send")}><Send className="size-[18px]" /></Button>
            </form>
          </div>
        )}
      </DrawerContent>
      <ConfirmDialog open={confirmDelete} onOpenChange={setConfirmDelete} title={t("post.delete.title")} description={t("post.delete.desc")} confirmLabel={t("common.delete")} onConfirm={del} />
      {post && mine && <ComposerSheet key={post.id} open={editing} editing={post} onClose={() => setEditing(false)} />}
    </Drawer>
  );
}
