"use client";
import { MediaGallery } from "@/components/media/media-gallery";
import { Input } from "@/components/ui/input";
import { errorText } from "@/lib/error-text";
import { useState } from "react";
import { BadgeCheck, Bookmark, Copy, MoreHorizontal, Pencil, Send, Share2, Trash2 } from "@/components/icons";
import { useEffect } from "react";
import { Skeleton } from "@/components/ui/skeleton";
import { toast } from "sonner";
import { Drawer, DrawerContent, DrawerTitle } from "@/components/kit/drawer";
import { Button } from "@/components/ui/button";
import { Markdown } from "@/components/markdown/markdown";
import { useBackButton } from "@/hooks/use-telegram-buttons";
import { DropdownMenu, type MenuEntry } from "@/components/kit/menu";
import { useConfirm } from "@/components/confirm-provider";
import { Textarea } from "@/components/ui/textarea";
import { useChannelText, useT } from "@/i18n";
import { postLink, sharePost } from "@/lib/share";
import { timeAgo } from "@/lib/time";
import { haptic } from "@/lib/haptics";
import type { Comment } from "@/lib/types";
import { useCommunity } from "@/store/community-store";
import { ActionBar } from "./post-card";
import { Avatar } from "@/components/kit/avatar";
import { ComposerSheet } from "./composer-sheet";

const err = (e: unknown) => toast.error(errorText(e));

function CommentRow({ c, mine, solution, canSolve, postId }: { c: Comment; mine: boolean; solution: boolean; canSolve: boolean; postId: string }) {
  const { t } = useT();
  const { editComment, removeComment, solve } = useCommunity();
  const [editing, setEditing] = useState(false);
  const [text, setText] = useState(c.body);

  const save = () => {
    if (!text.trim()) return;
    editComment(c.id, text.trim()).then(() => setEditing(false)).catch(err);
  };

  return (
    <div className="flex gap-3">
      <Avatar name={c.author.name} id={c.author.id} src={c.author.photoUrl ?? undefined} className="size-8 text-[length:calc(0.8125rem*var(--fs-scale))]" />
      <div className={`min-w-0 flex-1 rounded-lg border bg-card px-3.5 py-2.5 ${solution ? "border-emerald-500/60" : ""}`}>
        <p className="flex flex-wrap items-center gap-x-1.5 text-[length:calc(0.84375rem*var(--fs-scale))] font-semibold">{c.author.name} <span className="font-normal text-muted-foreground">· {timeAgo(c.createdAt)}</span>
          {solution && <span className="ml-auto flex items-center gap-1 rounded-full bg-emerald-500/15 px-2 py-0.5 text-[length:calc(0.71875rem*var(--fs-scale))] font-semibold text-emerald-600 dark:text-emerald-400"><BadgeCheck className="size-3.5" /> {t("solution.badge")}</span>}
        </p>
        {editing ? (
          <div className="mt-1.5 space-y-2">
            <Textarea value={text} onChange={(e) => setText(e.target.value)} rows={2} className="rounded-xl bg-secondary px-3.5 py-3 text-[length:calc(0.9375rem*var(--fs-scale))] ring-0" />
            <div className="flex gap-2"><Button size="sm" onClick={save}>{t("post.save")}</Button><Button size="sm" variant="ghost" onClick={() => { setEditing(false); setText(c.body); }}>{t("common.cancel")}</Button></div>
          </div>
        ) : (
          <div className="mt-0.5"><Markdown content={c.body} /></div>
        )}
        {(mine || canSolve) && !editing && (
          <div className="mt-1 flex flex-wrap gap-x-3 text-[length:calc(0.8125rem*var(--fs-scale))] font-medium text-muted-foreground">
            {canSolve && <button onClick={() => solve(postId, solution ? null : c.id)} className="text-emerald-600 active:opacity-60 dark:text-emerald-400">{solution ? t("solution.unmark") : t("solution.mark")}</button>}
            {mine && <>
            <button onClick={() => setEditing(true)} className="active:opacity-60">{t("post.edit")}</button>
            <button onClick={() => removeComment(c.id).catch(err)} className="text-destructive active:opacity-60">{t("post.delete")}</button>
            </>}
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
  const cStatus = useCommunity((s) => (postId ? s.commentsStatus[postId] : undefined));
  const loadComments = useCommunity((s) => s.loadComments);
  const meId = useCommunity((s) => s.me?.id);
  const isAdmin = useCommunity((s) => s.me?.isAdmin);
  const { addComment, removePost, toggleSave } = useCommunity();
  const [text, setText] = useState("");
  const [sending, setSending] = useState(false);
  const [editing, setEditing] = useState(false);
  const confirm = useConfirm();
  useBackButton(postId && !editing ? onClose : null);
  useEffect(() => { if (postId) loadComments(postId); }, [postId, loadComments]);

  const mine = !!post && post.author.id === meId;

  const submit = () => {
    if (!postId || !text.trim() || sending) return;
    setSending(true);
    addComment(postId, text.trim())
      .then(() => { setText(""); haptic.notify("success"); })
      .catch(err)
      .finally(() => setSending(false));
  };

  const askDelete = async () => {
    if (!post) return;
    const ok = await confirm({ title: t("post.delete.title"), description: t("post.delete.desc"), confirmLabel: t("common.delete") });
    if (ok) removePost(post.id).then(() => { haptic.notify("warning"); onClose(); }).catch(err);
  };

  return (
    <Drawer open={!!postId} onOpenChange={(o) => { if (!o) onClose(); }}>
      <DrawerContent readProgress>
        {post && (
          <div className="selectable space-y-4 px-4 pb-4 pt-2">
            <div className="flex items-center gap-3">
              <Avatar name={post.author.name} id={post.author.id} src={post.author.photoUrl ?? undefined} className="size-11" />
              <div className="min-w-0 flex-1">
                <p className="truncate text-[length:calc(1.0rem*var(--fs-scale))] font-semibold leading-tight">{post.author.name}</p>
                <p className="truncate text-[length:calc(0.8125rem*var(--fs-scale))] text-muted-foreground">{channel ? chText.name(channel.id, channel.name) : ""} · {timeAgo(post.createdAt)}</p>
              </div>
              <DropdownMenu
                trigger={<Button variant="secondary" size="icon" aria-label={t("post.menu")}><MoreHorizontal className="size-[18px]" /></Button>}
                items={[
                  { label: t("post.share"), icon: <Share2 className="size-4" />, onSelect: () => sharePost(post.id, post.title) },
                  { label: t("post.copyLink"), icon: <Copy className="size-4" />, onSelect: () => { navigator.clipboard?.writeText(postLink(post.id)); toast.success(t("ed.copied")); } },
                  { label: post.saved ? t("post.unsave") : t("post.save"), icon: <Bookmark className="size-4" />, onSelect: () => toggleSave(post.id) },
                  ...(mine || isAdmin ? ([{ type: "separator" }] as MenuEntry[]) : []),
                  ...(mine ? ([{ label: t("post.edit"), icon: <Pencil className="size-4" />, onSelect: () => setEditing(true) }] as MenuEntry[]) : []),
                  ...(mine || isAdmin ? ([{ label: t("post.delete"), icon: <Trash2 className="size-4" />, destructive: true, onSelect: () => askDelete() }] as MenuEntry[]) : []),
                ]}
              />
            </div>
            <DrawerTitle className="text-[length:calc(1.375rem*var(--fs-scale))] font-bold leading-tight tracking-tight">{post.title}</DrawerTitle>
            <Markdown content={post.body} />
            <MediaGallery media={post.media} />
            <div className="flex flex-wrap gap-1.5">{post.tags.map((t) => <span key={t} className="text-[length:calc(0.8125rem*var(--fs-scale))] font-medium text-primary">#{t}</span>)}</div>
            <ActionBar post={post} className="-ml-2.5 border-b border-border/70 pb-2" />

            <h2 className="text-[length:calc(0.8125rem*var(--fs-scale))] font-medium uppercase tracking-wide text-muted-foreground">{t("comments")} · {post.commentCount}</h2>
            <div className="space-y-3">
              {cStatus !== "ready" && <div className="space-y-2"><Skeleton className="h-16 w-full rounded-lg" /><Skeleton className="h-12 w-4/5 rounded-lg" /></div>}
              {cStatus === "ready" && comments.length === 0 && <p className="text-[length:calc(0.875rem*var(--fs-scale))] text-muted-foreground">{t("comments.empty")}</p>}
              {cStatus === "ready" && comments.map((c) => <CommentRow key={c.id} c={c} postId={post.id} mine={c.author.id === meId} solution={post.solvedCommentId === c.id} canSolve={mine} />)}
            </div>

            <form onSubmit={(e) => { e.preventDefault(); submit(); }} className="flex items-end gap-2 pt-1">
              <Input
                value={text} onChange={(e) => setText(e.target.value)} placeholder={t("comment.ph")} aria-label={t("comment.ph")} enterKeyHint="send" maxLength={2000}
                className="h-11 flex-1"
              />
              <Button type="submit" size="icon-lg" disabled={!text.trim() || sending} noHaptic aria-label={t("comment.send")}><Send className="size-[18px]" /></Button>
            </form>
          </div>
        )}
      </DrawerContent>
      {post && mine && <ComposerSheet key={post.id} open={editing} editing={post} onClose={() => setEditing(false)} />}
    </Drawer>
  );
}
