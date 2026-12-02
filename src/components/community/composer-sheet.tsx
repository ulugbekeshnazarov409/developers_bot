"use client";
import { useEffect, useMemo, useRef, useState } from "react";
import dynamic from "next/dynamic";
import { toast } from "sonner";
import { ArrowLeft, Check, Loader2 } from "@/components/icons";
import { TagInput } from "@/components/composer/tag-input";
import { Select } from "@/components/kit/select";
import { TabsBar } from "@/components/kit/tabs";
import { useTelegram } from "@/components/telegram-provider";
import { Button } from "@/components/ui/button";
import { InputGroup, InputGroupAddon, InputGroupInput, InputGroupText } from "@/components/ui/input-group";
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
  loading: () => <Skeleton className="h-56 w-full rounded-lg" />,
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
    .map((c) => ({ value: c.id, label: chText.name(c.id, c.name), icon: <ChannelIcon id={c.id} className="size-5" /> }));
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

  return (
    <Sheet open={open} onOpenChange={(o) => !o && onClose()}>
      <SheetContent
        side="bottom" showCloseButton={false}
        className="top-0 h-[var(--tg-vh,100dvh)] gap-0 border-0 bg-background p-0 md:inset-x-auto md:top-[4vh] md:left-1/2 md:h-[92vh] md:w-full md:max-w-2xl md:-translate-x-1/2 md:rounded-t-xl md:border"
      >
        <header className="flex h-12 shrink-0 items-center gap-1 border-b border-border px-2">
          {!inTelegram && <Button variant="ghost" size="icon" aria-label={t("composer.close")} onClick={onClose}><ArrowLeft /></Button>}
          <div className={cn("min-w-0 flex-1", inTelegram && "pl-2")}>
            <SheetTitle className="truncate text-base font-semibold leading-tight">{editing ? t("composer.edit") : t("composer.new")}</SheetTitle>
            <SheetDescription className="sr-only">{t("composer.kindHint")}</SheetDescription>
          </div>
          {!editing && draft !== "idle" && (
            <span aria-live="polite" className="flex shrink-0 items-center gap-1 pr-2 text-xs text-muted-foreground">
              {draft === "saving" ? <Loader2 className="size-3 animate-spin" /> : <Check className="size-3" />}
              {draft === "saving" ? t("composer.draftSaving") : t("composer.draftSaved")}
            </span>
          )}
        </header>

        <div className="min-h-0 flex-1 overflow-y-auto overscroll-contain">
          <div className="mx-auto w-full max-w-2xl space-y-3 px-4 py-3">
            <TabsBar aria-label={t("composer.kindHint")} items={[{ id: "discussion", label: t("kind.discussion") }, { id: "question", label: t("kind.question") }, { id: "article", label: t("kind.article") }]} value={kind} onChange={(v) => setKind(v as PostKind)} />

            <Select
              aria-label={t("composer.category")} items={channelItems} value={targetChannel} onValueChange={setChannelId}
              leading={<ChannelIcon id={targetChannel} className="size-5" />}
            />

            <InputGroup>
              <InputGroupInput
                aria-label={t("composer.title")} placeholder={t("composer.titlePh")} value={title} maxLength={TITLE_MAX}
                onChange={(e) => setTitle(e.target.value)} enterKeyHint="next" className="font-medium"
              />
              <InputGroupAddon align="inline-end"><InputGroupText className={cn("tabular-nums text-xs", title.length > TITLE_MAX - 10 && "text-destructive")}>{title.length}/{TITLE_MAX}</InputGroupText></InputGroupAddon>
            </InputGroup>

            <RichEditor value={body} onChange={setBody} />

            <TagInput value={tags} onChange={setTags} suggestions={suggestions} />
          </div>
        </div>

        {/* Inside Telegram the native MainButton is the publish action (disabled until the form is valid). */}
        {open && <NativePublish text={label} onClick={submit} disabled={!valid} loading={busy} />}
        <footer className="shrink-0 border-t border-border bg-background px-4 pb-[calc(0.75rem+var(--tg-safe-bottom,0px)+env(safe-area-inset-bottom,0px))] pt-2.5">
          <p aria-live="polite" className={cn("text-center text-xs", valid ? "text-primary" : "text-muted-foreground", !inTelegram && "mb-2")}>{hint}</p>
          {!inTelegram && (
            <Button size="lg" className="w-full" disabled={!valid || busy} onClick={submit}>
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
