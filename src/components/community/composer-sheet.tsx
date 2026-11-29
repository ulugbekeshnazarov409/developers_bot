"use client";
import { useState } from "react";
import { toast } from "sonner";
import { Drawer, DrawerContent, DrawerTitle } from "@/components/ui/drawer";
import { Input } from "@/components/ui/input";
import { Chip } from "@/components/onboarding/choice";
import { MainAction } from "@/components/main-action";
import { useBackButton } from "@/hooks/use-telegram-buttons";
import { ApiError } from "@/lib/api";
import { Textarea } from "@/components/ui/textarea";
import { tNow, useChannelText, useT } from "@/i18n";
import { haptic } from "@/lib/haptics";
import type { Post } from "@/lib/types";
import { useCommunity } from "@/store/community-store";

type Props = { open: boolean; onClose: () => void; onCreated?: (id: string) => void; editing?: Post };

/** Create a post, or edit one when `editing` is provided. */
export function ComposerSheet({ open, onClose, onCreated, editing }: Props) {
  const { t } = useT();
  const chText = useChannelText();
  const channels = useCommunity((s) => s.channels);
  const { addPost, editPost } = useCommunity();
  const [channelId, setChannelId] = useState(editing?.channelId ?? "qa");
  const [title, setTitle] = useState(editing?.title ?? "");
  const [body, setBody] = useState(editing?.body ?? "");
  const [tags, setTags] = useState(editing?.tags.join(", ") ?? "");
  const [busy, setBusy] = useState(false);
  useBackButton(open ? onClose : null);

  const valid = title.trim().length >= 5 && body.trim().length >= 10;
  const submit = async () => {
    if (!valid || busy) return;
    setBusy(true);
    const input = {
      channelId, title: title.trim(), body: body.trim(),
      tags: tags.split(/[,\s]+/).map((t) => t.replace(/^#/, "").toLowerCase()).filter(Boolean).slice(0, 4),
    };
    try {
      if (editing) await editPost(editing.id, input);
      else {
        const p = await addPost(input);
        setTitle(""); setBody(""); setTags("");
        onCreated?.(p.id);
      }
      haptic.notify("success");
      onClose();
    } catch (e) {
      haptic.notify("error");
      toast.error(e instanceof ApiError ? e.message : tNow("err.network"));
    } finally { setBusy(false); }
  };

  return (
    <Drawer open={open} onOpenChange={(o) => !o && onClose()}>
      <DrawerContent>
        <div className="space-y-5 px-4 pb-2 pt-2">
          <DrawerTitle className="text-[22px] font-bold tracking-tight">{editing ? t("composer.edit") : t("composer.new")}</DrawerTitle>

          <div className="space-y-2">
            <p className="px-1 text-[13px] font-medium uppercase tracking-wide text-muted-foreground">{t("composer.channel")}</p>
            <div className="flex flex-wrap gap-2">
              {channels.filter((c) => c.joined || c.id === channelId).map((c) => (
                <Chip key={c.id} label={chText.name(c.id, c.name)} selected={channelId === c.id} onClick={() => setChannelId(c.id)} />
              ))}
            </div>
          </div>

          <Input aria-label={t("composer.title")} placeholder={t("composer.title")} value={title} onChange={(e) => setTitle(e.target.value)} maxLength={120} />
          <Textarea
            aria-label="Body" placeholder={t("composer.body")} value={body} onChange={(e) => setBody(e.target.value)} rows={6} maxLength={8000}
          />
          <Input aria-label="Tags" placeholder={t("composer.tags")} value={tags} onChange={(e) => setTags(e.target.value)} />
        </div>
        {open && <MainAction text={editing ? t("post.save") : t("composer.publish")} disabled={!valid} loading={busy} onClick={submit} />}
      </DrawerContent>
    </Drawer>
  );
}
