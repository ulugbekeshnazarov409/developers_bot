"use client";
import { errorText } from "@/lib/error-text";
import { cn } from "@/lib/utils";
import { useEffect, useMemo, useRef, useState } from "react";
import { toast } from "sonner";
import { Drawer, DrawerContent, DrawerTitle } from "@/components/kit/drawer";
import { Input } from "@/components/ui/input";
import { Combobox } from "@/components/kit/combobox";
import { TagsCombobox } from "@/components/kit/combobox";
import { MainAction } from "@/components/main-action";
import dynamic from "next/dynamic";
import { Skeleton } from "@/components/ui/skeleton";

const RichEditor = dynamic(() => import("@/components/editor/rich-editor").then((m) => m.RichEditor), {
  ssr: false,
  loading: () => <Skeleton className="h-80 w-full rounded-2xl" />,
});
import { ChannelIcon } from "./channel-icon";
import { useBackButton } from "@/hooks/use-telegram-buttons";
import { haptic } from "@/lib/haptics";
import { useChannelText, useT } from "@/i18n";
import type { Post } from "@/lib/types";
import { TabsBar } from "@/components/kit/tabs";
import type { PostKind } from "@/lib/types";
import { useCommunity } from "@/store/community-store";
import { useUi } from "@/store/ui-store";
import { useClosingConfirmation } from "@/hooks/use-telegram-extras";
import { loadDraft, saveDraft } from "@/lib/draft";

type Props = { open: boolean; onClose: () => void; onCreated?: (id: string) => void; editing?: Post; presetChannel?: string | null };

/** Create a post, or edit one when `editing` is provided. Body is a WYSIWYG editor that stores pure Markdown. */
export function ComposerSheet({ open, onClose, onCreated, editing, presetChannel }: Props) {
  const { t } = useT();
  const chText = useChannelText();
  const channels = useCommunity((s) => s.channels);
  const posts = useCommunity((s) => s.posts);
  const { addPost, editPost } = useCommunity();
  const [channelId, setChannelId] = useState(editing?.channelId ?? presetChannel ?? "qa");
  const [title, setTitle] = useState(editing?.title ?? "");
  const [body, setBody] = useState(editing?.body ?? "");
  const [tags, setTags] = useState<string[]>(editing?.tags ?? []);
  const [kind, setKind] = useState<PostKind>(editing?.kind ?? "discussion");
  const [busy, setBusy] = useState(false);
  useBackButton(open ? onClose : null);

  // Unsaved text → ask Telegram to confirm before closing; drafts sync via Telegram CloudStorage.
  const dirty = open && (title.trim().length > 0 || body.trim().length > 0);
  useClosingConfirmation(dirty);
  const restored = useRef(false);
  useEffect(() => {
    if (!open || editing || restored.current) return;
    restored.current = true;
    loadDraft().then((d) => { if (d) { setTitle(d.title); setBody(d.body); setTags(d.tags); if (!presetChannel) setChannelId(d.channelId); } });
  }, [open, editing, presetChannel]);
  useEffect(() => {
    if (!open || editing) return;
    const id = setTimeout(() => saveDraft(title || body ? { channelId, title, body, tags } : null), 600);
    return () => clearTimeout(id);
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
  const valid = needTitle === 0 && needBody === 0;
  const hint = needTitle ? t("composer.needTitle", { n: needTitle }) : needBody ? t("composer.needBody", { n: needBody }) : t("composer.ready");

  const submit = async () => {
    if (busy) return;
    // The button stays tappable so it can explain itself instead of silently doing nothing.
    if (!valid) { haptic.notify("error"); toast.warning(hint); return; }
    setBusy(true);
    const input = { channelId: targetChannel, title: title.trim(), body: body.trim(), tags, kind };
    try {
      if (editing) await editPost(editing.id, input);
      else {
        const p = await addPost(input);
        setTitle(""); setBody(""); setTags([]); saveDraft(null);
        onCreated?.(p.id);
      }
      haptic.notify("success");
      onClose();
    } catch (e) {
      haptic.notify("error");
      toast.error(errorText(e));
    } finally { setBusy(false); }
  };

  return (
    <Drawer open={open} onOpenChange={(o) => !o && onClose()}>
      <DrawerContent>
        <div className="space-y-4 px-4 pb-3 pt-2">
          <DrawerTitle className="text-[length:calc(1.375rem*var(--fs-scale))] font-bold tracking-tight">{editing ? t("composer.edit") : t("composer.new")}</DrawerTitle>

          <TabsBar layoutId="kind-pill" aria-label={t("composer.kindHint")} items={[{ id: "discussion", label: t("kind.discussion") }, { id: "question", label: t("kind.question") }, { id: "article", label: t("kind.article") }]} value={kind} onChange={(v) => setKind(v as PostKind)} />
          <Combobox aria-label={t("composer.channel")} placeholder={t("composer.channelSearch")} items={channelItems} value={targetChannel} onValueChange={setChannelId} />
          <Input aria-label={t("composer.title")} placeholder={t("composer.title")} value={title} onChange={(e) => setTitle(e.target.value)} maxLength={120} className="text-[length:calc(1.0625rem*var(--fs-scale))] font-semibold" />
          <RichEditor value={body} onChange={setBody} />
          <p aria-live="polite" className={cn("-mt-2 text-[length:calc(0.8125rem*var(--fs-scale))] transition-colors", valid ? "text-primary" : "text-muted-foreground")}>{hint}</p>
          <TagsCombobox aria-label="Tags" placeholder={t("composer.tags")} empty={t("composer.tagsEmpty")} suggestions={suggestions} value={tags} onValueChange={setTags} />
        </div>
        {open && <MainAction text={editing ? t("post.save") : t("composer.publish")} loading={busy} onClick={submit} />}
      </DrawerContent>
    </Drawer>
  );
}

/** App-wide composer opened from the tab bar's centre button. */
export function GlobalComposer() {
  const open = useUi((s) => s.composerOpen);
  const channel = useUi((s) => s.composerChannel);
  const { closeComposer, openPost } = useUi.getState();
  return <ComposerSheet key={channel ?? "any"} open={open} presetChannel={channel} onClose={closeComposer} onCreated={openPost} />;
}
