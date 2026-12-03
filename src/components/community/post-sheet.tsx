"use client";
import { MediaGallery } from "@/components/media/media-gallery";
import { Input } from "@/components/ui/input";
import { errorText } from "@/lib/error-text";
import { useState } from "react";
import { ArrowUp, BadgeCheck, Flag, Bookmark, Clock, Copy, MessageSquare, MoreHorizontal, Pencil, Share2, StarFill, StoryShare, Trash2 } from "@/components/icons";
import { Badge } from "@/components/ui/badge";
import type { Key } from "@/i18n";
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
import { useStoryShare } from "@/hooks/use-story-share";
import { TipSheet, type TipTarget } from "@/components/tips/tip-sheet";
import { PostInsights } from "@/components/ai/post-insights";
import { timeAgo } from "@/lib/time";
import { haptic } from "@/lib/haptics";
import type { Comment } from "@/lib/types";
import { useCommunity } from "@/store/community-store";
import { useUi } from "@/store/ui-store";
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
    <div className="flex gap-2.5">
      <Avatar name={c.author.name} id={c.author.id} src={c.author.photoUrl ?? undefined} className="mt-0.5 size-8 text-[length:calc(0.8125rem*var(--fs-scale))]" />
      <div className={`min-w-0 flex-1 rounded-2xl rounded-tl-md px-3.5 py-2.5 ${solution ? "bg-emerald-500/10 ring-1 ring-emerald-500/50" : "bg-secondary"}`}>
        <p className="flex flex-wrap items-center gap-x-1.5 text-[length:calc(0.84375rem*var(--fs-scale))] font-semibold">{c.author.name} <span className="font-normal text-muted-foreground">· {timeAgo(c.createdAt)}</span>
          {solution && <span className="ml-auto flex items-center gap-1 rounded-pill bg-emerald-500/15 px-2 py-0.5 text-[length:calc(0.71875rem*var(--fs-scale))] font-semibold text-emerald-600 dark:text-emerald-400"><BadgeCheck className="size-3.5" /> {t("solution.badge")}</span>}
        </p>
        {editing ? (
          <div className="mt-1.5 space-y-2">
            <Textarea value={text} onChange={(e) => setText(e.target.value)} rows={2} className="rounded-xl bg-secondary px-3.5 py-3 text-[length:calc(0.9375rem*var(--fs-scale))] ring-0" />
            <div className="flex gap-2"><Button size="sm" onClick={save}>{t("post.save")}</Button><Button size="sm" variant="ghost" onClick={() => { setEditing(false); setText(c.body); }}>{t("common.cancel")}</Button></div>
          </div>
        ) : (
          <div className="mt-0.5"><Markdown content={c.body} /></div>
        )}
        {!editing && (
          <div className="mt-1 flex flex-wrap gap-x-3 text-[length:calc(0.8125rem*var(--fs-scale))] font-medium text-muted-foreground">
            {canSolve && <button onClick={() => solve(postId, solution ? null : c.id)} className="text-emerald-600 active:opacity-60 dark:text-emerald-400">{solution ? t("solution.unmark") : t("solution.mark")}</button>}
            {mine ? <>
            <button onClick={() => setEditing(true)} className="active:opacity-60">{t("post.edit")}</button>
            <button onClick={() => removeComment(c.id).catch(err)} className="text-destructive active:opacity-60">{t("post.delete")}</button>
            </> : <button onClick={() => useUi.getState().openReport({ type: "comment", id: c.id })} className="active:opacity-60">{t("report.action")}</button>}
          </div>
        )}
      </div>
    </div>
  );
}

export function PostSheet({ postId, onClose }: { postId: string | null; onClose: () => void }) {
  const { t } = useT();
  const toStory = useStoryShare();
  const [tip, setTip] = useState<TipTarget | null>(null);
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

  const words = post ? post.body.trim().split(/\s+/).length : 0;
  const minutes = Math.max(1, Math.round(words / 200));

  const replyBar = post && (
    <form onSubmit={(e) => { e.preventDefault(); submit(); }} className="flex shrink-0 items-center gap-2 border-t border-border bg-background px-3 py-2.5">
      <Input
        value={text} onChange={(e) => setText(e.target.value)} placeholder={t("comment.ph")} aria-label={t("comment.ph")} enterKeyHint="send" maxLength={2000}
        className="h-11 flex-1 rounded-pill border-transparent bg-secondary px-4"
      />
      <Button type="submit" size="icon-lg" className="size-11 shrink-0 rounded-pill" disabled={!text.trim() || sending} noHaptic aria-label={t("comment.send")}><ArrowUp className="size-5" /></Button>
    </form>
  );

  return (
    <Drawer open={!!postId} onOpenChange={(o) => { if (!o) onClose(); }}>
      <DrawerContent readProgress footer={replyBar}>
        {post && (
          <div className="selectable px-4 pb-6 pt-1">
            {/* author */}
            <div className="flex items-center gap-3">
              <Avatar name={post.author.name} id={post.author.id} src={post.author.photoUrl ?? undefined} className="size-11" />
              <div className="min-w-0 flex-1">
                <p className="truncate text-[length:calc(1rem*var(--fs-scale))] font-semibold leading-tight">{post.author.name}</p>
                <p className="truncate text-[length:calc(0.8125rem*var(--fs-scale))] text-muted-foreground">{[post.author.role, timeAgo(post.createdAt)].filter(Boolean).join(" · ")}</p>
              </div>
              <DropdownMenu
                trigger={<Button variant="ghost" size="icon" className="rounded-pill" aria-label={t("post.menu")}><MoreHorizontal className="size-5" /></Button>}
                items={[
                  { label: t("post.share"), icon: <Share2 className="size-4" />, onSelect: () => sharePost(post.id, post.title) },
                  { label: t("share.toStory"), icon: <StoryShare className="size-4" />, onSelect: () => toStory(post.id, post.title) },
                  { label: t("post.copyLink"), icon: <Copy className="size-4" />, onSelect: () => { navigator.clipboard?.writeText(postLink(post.id)); toast.success(t("ed.copied")); } },
                  { label: post.saved ? t("post.unsave") : t("post.save"), icon: <Bookmark className="size-4" />, onSelect: () => toggleSave(post.id) },
                  { type: "separator" },
                  ...(!mine ? ([{ label: t("report.action"), icon: <Flag className="size-4" />, onSelect: () => useUi.getState().openReport({ type: "post", id: post.id }) }] as MenuEntry[]) : []),
                  ...(mine ? ([{ label: t("post.edit"), icon: <Pencil className="size-4" />, onSelect: () => setEditing(true) }] as MenuEntry[]) : []),
                  ...(mine || isAdmin ? ([{ label: t("post.delete"), icon: <Trash2 className="size-4" />, destructive: true, onSelect: () => askDelete() }] as MenuEntry[]) : []),
                ]}
              />
            </div>

            {/* meta chips */}
            <div className="mt-4 flex flex-wrap items-center gap-1.5">
              {channel && <Badge variant="secondary" className="rounded-pill">#{chText.name(channel.id, channel.name)}</Badge>}
              {post.kind !== "discussion" && <Badge data-kind={post.kind} className="rounded-pill">{t(`kind.${post.kind}` as Key)}</Badge>}
              <span className="inline-flex items-center gap-1 text-[length:calc(0.75rem*var(--fs-scale))] text-muted-foreground"><Clock className="size-3.5" />{t("post.readMin", { n: minutes })}</span>
            </div>

            <DrawerTitle className="mt-3 text-[length:calc(1.5rem*var(--fs-scale))] font-bold leading-[1.2] tracking-tight">{post.title}</DrawerTitle>
            <div className="mt-3 text-[length:calc(1rem*var(--fs-scale))] leading-[1.65]"><Markdown content={post.body} /></div>
            {post.media.length > 0 && <MediaGallery media={post.media} className="mt-4" />}
            {post.tags.length > 0 && (
              <div className="mt-4 flex flex-wrap gap-1.5">{post.tags.map((tag) => <Badge key={tag} variant="outline" className="rounded-pill font-mono text-[11px] text-muted-foreground">#{tag}</Badge>)}</div>
            )}

            <PostInsights key={post.id} post={post} />

            <div className="mt-5 rounded-2xl border border-border bg-card px-1.5 py-1">
              <ActionBar post={post} className="w-full" />
            </div>
            {!mine && (
              <Button variant="outline" className="mt-2 h-11 w-full gap-2 rounded-2xl text-[length:calc(0.9375rem*var(--fs-scale))] font-semibold" onClick={() => setTip({ id: post.author.id, name: post.author.name, photoUrl: post.author.photoUrl ?? null, postId: post.id })}>
                <StarFill className="size-4 text-amber-500" />{t("tip.action")}
              </Button>
            )}

            {/* comments */}
            <h2 className="mt-6 flex items-center gap-2 text-[length:calc(1rem*var(--fs-scale))] font-semibold">
              <MessageSquare className="size-4 text-muted-foreground" />{t("comments")}
              <span className="rounded-pill bg-secondary px-2 py-0.5 text-xs font-medium tabular-nums text-muted-foreground">{post.commentCount}</span>
            </h2>
            <div className="mt-3 space-y-3">
              {cStatus !== "ready" && <div className="space-y-2"><Skeleton className="h-16 w-full rounded-2xl" /><Skeleton className="h-12 w-4/5 rounded-2xl" /></div>}
              {cStatus === "ready" && comments.length === 0 && <p className="rounded-2xl bg-secondary/60 px-4 py-6 text-center text-[length:calc(0.875rem*var(--fs-scale))] text-muted-foreground">{t("comments.empty")}</p>}
              {cStatus === "ready" && comments.map((c) => <CommentRow key={c.id} c={c} postId={post.id} mine={c.author.id === meId} solution={post.solvedCommentId === c.id} canSolve={mine} />)}
            </div>
          </div>
        )}
      </DrawerContent>
      <TipSheet target={tip} onClose={() => setTip(null)} />
      {post && mine && <ComposerSheet key={post.id} open={editing} editing={post} onClose={() => setEditing(false)} />}
    </Drawer>
  );
}
