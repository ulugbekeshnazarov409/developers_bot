"use client";
import { useEffect, useMemo, useRef, useState } from "react";
import dynamic from "next/dynamic";
import { toast } from "sonner";
import { ArrowLeft, Check, FileText, HelpCircle, Loader2, MessagesSquare } from "@/components/icons";
import { TagInput } from "@/components/composer/tag-input";
import { Select } from "@/components/kit/select";
import { useTelegram } from "@/components/telegram-provider";
import { Button } from "@/components/ui/button";
import { Sheet, SheetContent, SheetDescription, SheetTitle } from "@/components/ui/sheet";
import { Skeleton } from "@/components/ui/skeleton";
import { useMainButton, useBackButton } from "@/hooks/use-telegram-buttons";
import { useClosingConfirmation } from "@/hooks/use-telegram-extras";
import { useChannelText, useT } from "@/i18n";
import { loadDraft, saveDraft } from "@/lib/draft";
import { errorText } from "@/lib/error-text";
import { haptic } from "@/lib/haptics";
import type { Post, PostKind } from "@/lib/types";
import { cn } from "@/lib/utils";
import { useCommunity } from "@/store/community-store";
import { useUi } from "@/store/ui-store";
import { ChannelIcon } from "./channel-icon";

const RichEditor = dynamic(() => import("@/components/editor/rich-editor").then((m) => m.RichEditor), {
  ssr: false,
  loading: () => <Skeleton className="mt-3 h-40 w-full" />,
});

const TITLE_MAX = 120;
type Props = { open: boolean; onClose: () => void; onCreated?: (id: string) => void; editing?: Post; presetChannel?: string | null };
type DraftState = "idle" | "saving" | "saved";

/**
 * Full-screen publishing surface (create, or edit when `editing` is set).
 * One form column: type → category → title → Markdown editor → tags, with the publish action pinned to the
 * bottom — Telegram's native MainButton inside the Mini App, a sticky shadcn Button elsewhere.
 */
export function ComposerSheet({ open, onClose, onCreated, editing, presetChannel }: Props) {
  const { t } = useT();
  const chText = useChannelText();
  const { inTelegram } = useTelegram();
  const channels = useCommunity((s) => s.channels);
  const posts = useCommunity((s) => s.posts);
  const { addPost, editPost } = useCommunity();
  const [channelId, setChannelId] = useState(editing?.channelId ?? presetChannel ?? "qa");
  const [title, setTitle] = useState(editing?.title ?? "");
  const [body, setBody] = useState(editing?.body ?? "");
  const [tags, setTags] = useState<string[]>(editing?.tags ?? []);
  const [kind, setKind] = useState<PostKind>(editing?.kind ?? "discussion");
  const [busy, setBusy] = useState(false);
  const [draft, setDraft] = useState<DraftState>("idle");
  const [toolbar, setToolbar] = useState<HTMLDivElement | null>(null);
  useBackButton(open ? onClose : null);

  // Unsaved text → Telegram asks before closing; drafts sync via Telegram CloudStorage.
  const dirty = open && (title.trim().length > 0 || body.trim().length > 0);
  useClosingConfirmation(dirty);
  const restored = useRef(false);
  useEffect(() => {
    if (!open || editing || restored.current) return;
    restored.current = true;
    loadDraft().then((d) => { if (d) { setTitle(d.title); setBody(d.body); setTags(d.tags); if (!presetChannel) setChannelId(d.channelId); } });
  }, [open, editing, presetChannel]);
  useEffect(() => {
    if (!open || editing || !(title || body)) return;
    const pending = setTimeout(() => setDraft("saving"), 0);
    const id = setTimeout(() => { saveDraft({ channelId, title, body, tags }); setDraft("saved"); }, 700);
    return () => { clearTimeout(pending); clearTimeout(id); };
  }, [open, editing, channelId, title, body, tags]);

  const suggestions = useMemo(() => {
    const count = new Map<string, number>();
    posts.forEach((p) => p.tags.forEach((x) => count.set(x, (count.get(x) ?? 0) + 1)));
    return [...count.entries()].sort((a, b) => b[1] - a[1]).slice(0, 12).map(([x]) => x);
  }, [posts]);

  const channelItems = [...channels].sort((a, b) => Number(b.joined) - Number(a.joined))
    .map((c) => ({ value: c.id, label: chText.name(c.id, c.name), icon: <ChannelIcon id={c.id} className="size-4" /> }));
  // A preset/draft/default channel may not exist on this server (deleted, different seed) → fall back to a real one.
  const known = channels.some((c) => c.id === channelId);
  const targetChannel = known || !channels.length ? channelId : (channels.find((c) => c.joined) ?? channels[0]).id;

  const needTitle = Math.max(0, 5 - title.trim().length);
  const needBody = Math.max(0, 10 - body.trim().length);
  const valid = needTitle === 0 && needBody === 0 && body.length <= 8000;
  const hint = needTitle ? t("composer.needTitle", { n: needTitle }) : needBody ? t("composer.needBody", { n: needBody }) : t("composer.ready");

  const submit = async () => {
    if (busy || !valid) { if (!valid) { haptic.notify("error"); toast.warning(hint); } return; }
    setBusy(true);
    const input = { channelId: targetChannel, title: title.trim(), body: body.trim(), tags, kind };
    try {
      if (editing) await editPost(editing.id, input);
      else {
        const p = await addPost(input);
        setTitle(""); setBody(""); setTags([]); saveDraft(null); setDraft("idle");
        onCreated?.(p.id);
      }
      haptic.notify("success");
      toast.success(editing ? t("composer.updated") : t("composer.published"));
      onClose();
    } catch (e) {
      haptic.notify("error");
      toast.error(errorText(e));
    } finally { setBusy(false); }
  };

  const label = editing ? t("post.save") : t("composer.publish");
  const kinds = [
    { value: "discussion", label: t("kind.discussion"), icon: <MessagesSquare /> },
    { value: "question", label: t("kind.question"), icon: <HelpCircle /> },
    { value: "article", label: t("kind.article"), icon: <FileText /> },
  ];
  const KindIcon = kind === "question" ? HelpCircle : kind === "article" ? FileText : MessagesSquare;
  const chip = "h-8 rounded-md w-auto min-w-0 max-w-[62%] gap-1.5 border-transparent bg-muted pl-2 pr-1.5 text-[13px] font-medium dark:bg-muted dark:hover:bg-accent";

  return (
    <Sheet open={open} onOpenChange={(o) => !o && onClose()}>
      <SheetContent
        side="bottom" showCloseButton={false}
        className="top-0 h-[var(--tg-vh,100dvh)] gap-0 border-0 bg-background p-0 md:inset-x-auto md:top-[4vh] md:left-1/2 md:h-[92vh] md:w-full md:max-w-2xl md:-translate-x-1/2 md:rounded-t-xl md:border"
      >
        <header className="flex h-12 shrink-0 items-center gap-2 px-4">
          {!inTelegram && <Button variant="ghost" size="icon-sm" className="-ml-1.5" aria-label={t("composer.close")} onClick={onClose}><ArrowLeft /></Button>}
          <SheetTitle className="min-w-0 flex-1 truncate text-[15px] font-semibold">{editing ? t("composer.edit") : t("composer.new")}</SheetTitle>
          <SheetDescription className="sr-only">{t("composer.kindHint")}</SheetDescription>
          {!editing && draft !== "idle" && (
            <span aria-live="polite" className="flex shrink-0 items-center gap-1 text-xs text-muted-foreground">
              {draft === "saving" ? <Loader2 className="size-3 animate-spin" /> : <Check className="size-3" />}
              {draft === "saving" ? t("composer.draftSaving") : t("composer.draftSaved")}
            </span>
          )}
        </header>

        <div className="min-h-0 flex-1 overflow-y-auto overscroll-contain">
          <div className="mx-auto w-full max-w-2xl px-4 pb-6">
            {/* where & what: two compact chips instead of stacked full-width fields */}
            <div className="flex items-center gap-2">
              <Select aria-label={t("composer.category")} items={channelItems} value={targetChannel} onValueChange={setChannelId} className={chip}
                leading={<ChannelIcon id={targetChannel} className="size-4" />} />
              <Select aria-label={t("composer.kindHint")} items={kinds} value={kind} onValueChange={(v) => setKind(v as PostKind)} className={chip}
                leading={<KindIcon className="size-4 text-muted-foreground" />} />
            </div>

            <div className="relative mt-4">
              <textarea
                rows={1} aria-label={t("composer.title")} placeholder={t("composer.titlePh")} value={title} maxLength={TITLE_MAX} enterKeyHint="next"
                onChange={(e) => setTitle(e.target.value.replace(/\n/g, " "))}
                onKeyDown={(e) => { if (e.key === "Enter") { e.preventDefault(); (e.currentTarget.closest("[data-slot=sheet-content]")?.querySelector(".ProseMirror") as HTMLElement | null)?.focus(); } }}
                className="block w-full resize-none bg-transparent text-[length:calc(1.375rem*var(--fs-scale))] font-semibold leading-snug tracking-[-0.015em] outline-none [field-sizing:content] placeholder:text-muted-foreground/70"
              />
              {title.length > TITLE_MAX - 30 && <span className={cn("absolute right-0 -bottom-4 text-[11px] tabular-nums text-muted-foreground", title.length >= TITLE_MAX && "text-destructive")}>{title.length}/{TITLE_MAX}</span>}
            </div>

            <RichEditor value={body} onChange={setBody} toolbarHost={toolbar} className="mt-3" />

            <div className="mt-2 border-t border-border pt-3">
              <TagInput value={tags} onChange={setTags} suggestions={suggestions} />
            </div>
          </div>
        </div>

        {/* formatting bar docked above the keyboard / publish area */}
        <div ref={setToolbar} className="shrink-0 border-t border-border" />

        {/* Inside Telegram the native MainButton is the publish action (disabled until the form is valid). */}
        {open && <NativePublish text={label} onClick={submit} disabled={!valid} loading={busy} />}
        <footer className={cn("shrink-0 border-t border-border bg-background px-4", inTelegram ? "pb-[calc(var(--tg-safe-bottom,0px)+env(safe-area-inset-bottom,0px))]" : "pb-[calc(0.75rem+var(--tg-safe-bottom,0px)+env(safe-area-inset-bottom,0px))]")}>
          <div className="flex h-8 items-center justify-between gap-3 text-xs">
            <p aria-live="polite" className={cn("truncate", valid ? "text-foreground" : "text-muted-foreground")}>{valid && <Check className="mr-1 inline size-3.5 align-[-2px]" />}{hint}</p>
            <span className={cn("shrink-0 tabular-nums text-muted-foreground", body.length > 7200 && "text-destructive")}>{body.length.toLocaleString()} / 8 000</span>
          </div>
          {!inTelegram && (
            <Button size="lg" className="h-11 w-full text-[15px]" disabled={!valid || busy} onClick={submit}>
              {busy && <Loader2 className="animate-spin" />}{label}
            </Button>
          )}
        </footer>
      </SheetContent>
    </Sheet>
  );
}

/** Mounted only while the composer is open, so it never fights other screens for Telegram's single MainButton. */
function NativePublish(props: { text: string; onClick: () => void; disabled: boolean; loading: boolean }) {
  useMainButton(props);
  return null;
}

/** App-wide composer opened from the "+" button. */
export function GlobalComposer() {
  const open = useUi((s) => s.composerOpen);
  const channel = useUi((s) => s.composerChannel);
  const { closeComposer, openPost } = useUi.getState();
  return <ComposerSheet key={channel ?? "any"} open={open} presetChannel={channel} onClose={closeComposer} onCreated={openPost} />;
}
