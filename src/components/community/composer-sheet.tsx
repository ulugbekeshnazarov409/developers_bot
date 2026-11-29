"use client";
import { useState } from "react";
import { toast } from "sonner";
import { Drawer, DrawerContent, DrawerTitle } from "@/components/ui/drawer";
import { Input } from "@/components/ui/input";
import { Chip } from "@/components/onboarding/choice";
import { MainAction } from "@/components/main-action";
import { useBackButton } from "@/hooks/use-telegram-buttons";
import { ApiError } from "@/lib/api";
import { haptic } from "@/lib/haptics";
import type { Post } from "@/lib/types";
import { useCommunity } from "@/store/community-store";

type Props = { open: boolean; onClose: () => void; onCreated?: (id: string) => void; editing?: Post };

/** Create a post, or edit one when `editing` is provided. */
export function ComposerSheet({ open, onClose, onCreated, editing }: Props) {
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
      toast.error(e instanceof ApiError ? e.message : "Tarmoq xatosi");
    } finally { setBusy(false); }
  };

  return (
    <Drawer open={open} onOpenChange={(o) => !o && onClose()}>
      <DrawerContent>
        <div className="space-y-5 px-4 pb-2 pt-2">
          <DrawerTitle className="text-[22px] font-bold tracking-tight">{editing ? "Postni tahrirlash" : "Yangi post"}</DrawerTitle>

          <div className="space-y-2">
            <p className="px-1 text-[13px] font-medium uppercase tracking-wide text-muted-foreground">Kanal</p>
            <div className="flex flex-wrap gap-2">
              {channels.filter((c) => c.joined || c.id === channelId).map((c) => (
                <Chip key={c.id} label={c.name} selected={channelId === c.id} onClick={() => setChannelId(c.id)} />
              ))}
            </div>
          </div>

          <Input aria-label="Sarlavha" placeholder="Sarlavha" value={title} onChange={(e) => setTitle(e.target.value)} maxLength={120} />
          <textarea
            aria-label="Matn" placeholder="Fikringiz yoki savolingiz... Kod uchun ``` ishlating." value={body} onChange={(e) => setBody(e.target.value)} rows={6} maxLength={8000}
            className="w-full resize-none rounded-xl bg-card px-4 py-3 text-[16px] leading-snug outline-none ring-1 ring-border placeholder:text-muted-foreground focus-visible:ring-2 focus-visible:ring-primary"
          />
          <Input aria-label="Teglar" placeholder="Teglar: react, hooks" value={tags} onChange={(e) => setTags(e.target.value)} />
        </div>
        {open && <MainAction text={editing ? "Saqlash" : "Nashr qilish"} disabled={!valid} loading={busy} onClick={submit} />}
      </DrawerContent>
    </Drawer>
  );
}
