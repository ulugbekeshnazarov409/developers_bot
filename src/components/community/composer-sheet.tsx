"use client";
import { MediaPicker } from "@/components/composer/media-picker";
import { useEffect, useMemo, useRef, useState } from "react";
import dynamic from "next/dynamic";
import { toast } from "sonner";
import { AlertCircle, ArrowLeft, Check, Copy, Ellipsis, Hash, Layers, Paperclip, Send, Trash2 as Trash, Type } from "@/components/icons";
import { CategoryPicker } from "@/components/composer/category-picker";
import { KindSwitch } from "@/components/composer/kind-switch";
import { ModeTabs, type EditorMode } from "@/components/composer/mode-tabs";
import { TagInput } from "@/components/composer/tag-input";
import { AiTagButton } from "@/components/ai/ai-tag-button";
import { TitleField } from "@/components/composer/title-field";
import { useDraftAutosave, type SaveStatus } from "@/components/composer/use-draft-autosave";
import { useTyping, useVisualViewport } from "@/components/composer/use-viewport";
import { useConfirm } from "@/components/confirm-provider";
import { DropdownMenu } from "@/components/kit/menu";
import { useTelegram } from "@/components/telegram-provider";
import { Button } from "@/components/ui/button";
import { Sheet, SheetContent, SheetDescription, SheetTitle } from "@/components/ui/sheet";
import { Skeleton } from "@/components/ui/skeleton";
import { Spinner } from "@/components/ui/spinner";
import { useBackButton } from "@/hooks/use-telegram-buttons";
import { useClosingConfirmation } from "@/hooks/use-telegram-extras";
import { useT } from "@/i18n";
import { loadDraft } from "@/lib/draft";
import { errorText } from "@/lib/error-text";
import { haptic } from "@/lib/haptics";
import type { Post, PostKind, PostMedia } from "@/lib/types";
import { cn } from "@/lib/utils";
import { useCommunity } from "@/store/community-store";
import { useUi } from "@/store/ui-store";
import type { BodyHandle } from "@/components/editor/rich-editor";

const RichEditor = dynamic(() => import("@/components/editor/rich-editor").then((m) => m.RichEditor), {
  ssr: false,
  loading: () => <Skeleton className="h-56 w-full rounded-lg bg-muted" />,
});

const BODY_MAX = 8000;
type Props = { open: boolean; onClose: () => void; onCreated?: (id: string) => void; editing?: Post; presetChannel?: string | null };

/** Autosave status in the header — reflects what storage actually confirmed. */
function SaveIndicator({ status, savedAt, onRetry }: { status: SaveStatus; savedAt: number | null; onRetry: () => void }) {
  const { t, lang } = useT();
  if (status === "idle") return null;
  const time = savedAt ? new Date(savedAt).toLocaleTimeString(lang, { hour: "2-digit", minute: "2-digit" }) : "";
  const map = {
    pending: { icon: <span className="size-1.5 rounded-full bg-text-3" />, text: t("composer.unsaved"), cls: "text-text-3" },
    saving: { icon: <Spinner className="size-3" />, text: t("composer.saving"), cls: "text-text-2" },
    saved: { icon: <Check className="size-3" />, text: t("composer.savedAt", { time }), cls: "text-primary" },
    error: { icon: <AlertCircle className="size-3" />, text: t("composer.saveError"), cls: "text-destructive" },
  }[status];
  const Tag = status === "error" ? "button" : "span";
  return (
    <Tag aria-live="polite" {...(status === "error" ? { type: "button" as const, onClick: onRetry } : {})} className={cn("flex shrink-0 items-center gap-1.5 text-[11px] font-medium tabular-nums", map.cls)}>
      {map.icon}<span className="max-[340px]:sr-only">{map.text}</span>
    </Tag>
  );
}

/**
 * Full-screen editorial composer (create, or edit when `editing` is set).
 * Header (back · title · autosave · menu) → post type → category → headline → mode tabs → writing canvas → tags,
 * with the formatting toolbar and the publish row docked at the bottom, above the keyboard and the safe area.
 */
export function ComposerSheet({ open, onClose, onCreated, editing, presetChannel }: Props) {
  const { t } = useT();
  const confirm = useConfirm();
  const { inTelegram } = useTelegram();
  const channels = useCommunity((s) => s.channels);
  const posts = useCommunity((s) => s.posts);
  const { addPost, editPost } = useCommunity();
  const [channelId, setChannelId] = useState(editing?.channelId ?? presetChannel ?? "qa");
  const [title, setTitle] = useState(editing?.title ?? "");
  const [body, setBody] = useState(editing?.body ?? "");
  const [tags, setTags] = useState<string[]>(editing?.tags ?? []);
  const [kind, setKind] = useState<PostKind>(editing?.kind ?? "discussion");
  const [media, setMedia] = useState<PostMedia[]>([]);
  const [mode, setMode] = useState<EditorMode>("write");
  const [busy, setBusy] = useState(false);
  const [root, setRoot] = useState<HTMLElement | null>(null);
  const [dock, setDock] = useState<HTMLElement | null>(null);
  const bodyHandle = useRef<BodyHandle>(null);
  const typing = useTyping(root);
  const vv = useVisualViewport();

  // A preset/draft/default channel may not exist on this server (deleted, different seed) → fall back to a real one.
  const known = channels.some((c) => c.id === channelId);
  const targetChannel = known || !channels.length ? channelId : (channels.find((c) => c.joined) ?? channels[0]).id;

  const hasContent = title.trim().length > 0 || body.trim().length > 0 || tags.length > 0;
  const autosave = useDraftAutosave({ channelId: targetChannel, title, body, tags, kind }, open && !editing);
  const changed = !!editing && (title !== editing.title || body !== editing.body || tags.join() !== editing.tags.join() || kind !== editing.kind || targetChannel !== editing.channelId);
  // Content that isn't safely stored anywhere: a post being edited, or a draft whose last write hasn't landed.
  const atRisk = editing ? changed : hasContent && autosave.status !== "saved";
  useClosingConfirmation(open && atRisk);
  useEffect(() => {
    if (!open || !atRisk) return;
    const warn = (e: BeforeUnloadEvent) => { e.preventDefault(); };
    window.addEventListener("beforeunload", warn);
    return () => window.removeEventListener("beforeunload", warn);
  }, [open, atRisk]);

  // Restore the last draft (Telegram CloudStorage / localStorage) once per open.
  const restored = useRef(false);
  useEffect(() => {
    if (!open || editing || restored.current) return;
    restored.current = true;
    loadDraft().then((d) => {
      if (!d || !(d.title || d.body || d.tags.length)) return;
      setTitle(d.title); setBody(d.body); setTags(d.tags);
      if (d.kind) setKind(d.kind);
      if (!presetChannel) setChannelId(d.channelId);
      autosave.adopt({ channelId: presetChannel ? targetChannel : d.channelId, title: d.title, body: d.body, tags: d.tags, kind: d.kind ?? kind }, d.savedAt);
      toast(t("composer.draftRestored"));
    });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [open, editing, presetChannel]);

  const suggestions = useMemo(() => {
    const count = new Map<string, number>();
    posts.forEach((p) => p.tags.forEach((x) => count.set(x, (count.get(x) ?? 0) + 1)));
    return [...count.entries()].sort((a, b) => b[1] - a[1]).slice(0, 12).map(([x]) => x);
  }, [posts]);

  const needTitle = Math.max(0, 5 - title.trim().length);
  const needBody = Math.max(0, 10 - body.trim().length);
  const tooLong = body.length > BODY_MAX;
  const valid = needTitle === 0 && needBody === 0 && !tooLong;
  const hint = needTitle ? t("composer.needTitle", { n: needTitle }) : needBody ? t("composer.needBody", { n: needBody }) : tooLong ? t("composer.tooLong", { max: BODY_MAX.toLocaleString() }) : "";

  const requestClose = async () => {
    if (busy) return;
    if (!atRisk) { onClose(); return; }
    if (!editing && (await autosave.flush())) { toast.success(t("composer.draftSavedToast")); onClose(); return; }
    if (await confirm({ title: t("composer.leaveTitle"), description: t("composer.leaveDesc"), confirmLabel: t("composer.leaveConfirm") })) onClose();
  };
  useBackButton(open ? requestClose : null);

  const saveDraftNow = async () => {
    const ok = await autosave.flush();
    haptic.notify(ok ? "success" : "error");
    if (ok) toast.success(t("composer.draftSavedToast")); else toast.error(t("composer.draftFailed"));
  };

  const discardDraft = async () => {
    if (!(await confirm({ title: t("composer.discardTitle"), description: t("composer.discardDesc"), confirmLabel: t("composer.discard") }))) return;
    setTitle(""); setBody(""); setTags([]); setMedia([]);
    await autosave.discard();
    toast(t("composer.discarded"));
  };

  const submit = async () => {
    if (busy) return;
    if (!valid) { haptic.notify("error"); toast.warning(hint); return; }
    setBusy(true);
    const input = { channelId: targetChannel, title: title.trim(), body: body.trim(), tags, kind, ...(editing ? {} : { mediaIds: media.map((m) => m.id) }) };
    try {
      if (editing) await editPost(editing.id, input);
      else {
        const p = await addPost(input);
        setTitle(""); setBody(""); setTags([]);
        await autosave.discard();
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

  const menu = [
    { label: t("composer.copyMd"), icon: <Copy className="size-4" />, disabled: !body.trim(), onSelect: () => { navigator.clipboard?.writeText(body); toast.success(t("ed.copied")); } },
    ...(editing ? [] : [{ type: "separator" as const }, { label: t("composer.discard"), icon: <Trash className="size-4" />, destructive: true, disabled: !hasContent && autosave.status === "idle", onSelect: discardDraft }]),
  ];

  const label = editing ? t("post.save") : t("composer.publish");
  const lenCls = body.length > BODY_MAX ? "text-destructive font-medium" : body.length > BODY_MAX * 0.9 ? "text-warning" : "text-text-3";

  return (
    <Sheet open={open} onOpenChange={(o) => { if (!o) void requestClose(); }}>
      <SheetContent
        ref={setRoot} side="bottom" showCloseButton={false}
        style={vv ? { height: `min(var(--tg-vh, 100dvh), ${vv.height}px)`, top: vv.top } : undefined}
        onKeyDown={(e) => { if ((e.metaKey || e.ctrlKey) && e.key === "Enter") { e.preventDefault(); void submit(); } }}
        className="top-0 h-[var(--tg-vh,100dvh)] gap-0 border-0 bg-background p-0 md:inset-x-auto md:top-[4vh] md:left-1/2 md:h-[92vh] md:w-full md:max-w-2xl md:-translate-x-1/2 md:rounded-t-xl md:border"
      >
        <header className="flex h-12 shrink-0 items-center gap-1 border-b border-border bg-background/95 px-2 backdrop-blur">
          {!inTelegram && <Button variant="ghost" size="icon" aria-label={t("composer.close")} onClick={() => void requestClose()}><ArrowLeft /></Button>}
          <div className={cn("min-w-0 flex-1", inTelegram && "pl-2")}>
            <SheetTitle className="truncate text-[15px] font-semibold leading-tight">{editing ? t("composer.edit") : t("composer.new")}</SheetTitle>
            <SheetDescription className="sr-only">{t("composer.kindHint")}</SheetDescription>
          </div>
          {!editing && <SaveIndicator status={autosave.status} savedAt={autosave.savedAt} onRetry={() => void saveDraftNow()} />}
          <DropdownMenu
            items={menu}
            trigger={<Button variant="ghost" size="icon" aria-label={t("composer.menu")}><Ellipsis /></Button>}
          />
        </header>

        <div className="min-h-0 flex-1 overflow-y-auto overscroll-contain">
          <div className="mx-auto flex min-h-full w-full max-w-2xl flex-col gap-3 px-4 pb-6 pt-3">
            <TitleField value={title} onChange={setTitle} onEnter={() => bodyHandle.current?.focus()} />

            {/* Notion-style page properties: muted label on the left, the editable value on the right. */}
            <div className="divide-y divide-border/60 border-y border-border/60">
              <Prop icon={<Type />} label={t("composer.propType")}><KindSwitch value={kind} onChange={setKind} /></Prop>
              <Prop icon={<Layers />} label={t("composer.propChannel")}><CategoryPicker channels={channels} value={targetChannel} onChange={setChannelId} /></Prop>
              <Prop icon={<Hash />} label={t("composer.propTags")}><TagInput value={tags} onChange={setTags} suggestions={suggestions} extra={<AiTagButton title={title} body={body} known={suggestions} tags={tags} onAdd={setTags} />} /></Prop>
              {!editing && <Prop icon={<Paperclip />} label={t("composer.propMedia")}><MediaPicker value={media} onChange={setMedia} /></Prop>}
            </div>

            <div className="flex items-center justify-between border-b border-border">
              <ModeTabs value={mode} onChange={setMode} />
              <span aria-live="polite" className={cn("text-[11px] tabular-nums", lenCls)}>{body.length.toLocaleString()} / {BODY_MAX.toLocaleString()}</span>
            </div>

            <RichEditor value={body} onChange={setBody} mode={mode} dock={dock} handle={bodyHandle} />

          </div>
        </div>

        {/* Formatting toolbar mounts here (portal from the editor); hidden in preview mode. */}
        <div ref={setDock} className="shrink-0 border-t border-border bg-background empty:hidden" />
        <footer className={cn("flex shrink-0 items-center gap-2 bg-background px-4 pt-2", typing ? "pb-2" : "pb-[calc(0.625rem+var(--sab))]", !dock?.childElementCount && "border-t border-border")}>
          {!editing && (
            <Button variant="secondary" className="h-11 shrink-0 px-4" onClick={() => void saveDraftNow()} disabled={busy || !hasContent}>{t("composer.draft")}</Button>
          )}
          <Button className="h-11 flex-1 gap-2 text-[15px] font-semibold" onClick={() => void submit()} disabled={busy} aria-disabled={!valid}>
            {busy ? <Spinner /> : <Send className="size-4" />}{label}
          </Button>
        </footer>
      </SheetContent>
    </Sheet>
  );
}

/** One property row of the page header block. */
function Prop({ icon, label, children }: { icon: React.ReactNode; label: string; children: React.ReactNode }) {
  return (
    <div className="flex min-h-11 items-start gap-2 py-1.5">
      <div className="flex h-8 w-[5.5rem] shrink-0 items-center gap-2 text-[length:calc(0.8125rem*var(--fs-scale))] text-text-3 [&_svg]:size-4"><span aria-hidden>{icon}</span><span className="truncate">{label}</span></div>
      <div className="flex min-w-0 flex-1 flex-col justify-center">{children}</div>
    </div>
  );
}

/** App-wide composer opened from the "+" button. */
export function GlobalComposer() {
  const open = useUi((s) => s.composerOpen);
  const channel = useUi((s) => s.composerChannel);
  const { closeComposer, openPost } = useUi.getState();
  return <ComposerSheet key={channel ?? "any"} open={open} presetChannel={channel} onClose={closeComposer} onCreated={openPost} />;
}
