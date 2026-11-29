"use client";
import { useState } from "react";
import { Drawer, DrawerContent, DrawerTitle } from "@/components/ui/drawer";
import { Input } from "@/components/ui/input";
import { Chip } from "@/components/onboarding/choice";
import { MainAction } from "@/components/main-action";
import { useBackButton } from "@/hooks/use-telegram-buttons";
import { CHANNELS } from "@/lib/community-data";
import { haptic } from "@/lib/haptics";
import { useCommunity } from "@/store/community-store";

export function ComposerSheet({ open, onClose, onCreated }: { open: boolean; onClose: () => void; onCreated: (id: string) => void }) {
  const joined = useCommunity((s) => s.joined);
  const addPost = useCommunity((s) => s.addPost);
  const [channelId, setChannelId] = useState("qa");
  const [title, setTitle] = useState("");
  const [body, setBody] = useState("");
  const [tags, setTags] = useState("");
  useBackButton(open ? onClose : null);

  const valid = title.trim().length >= 5 && body.trim().length >= 10;
  const submit = () => {
    if (!valid) return;
    const id = addPost({
      channelId, title: title.trim(), body: body.trim(),
      tags: tags.split(/[,\s]+/).map((t) => t.replace(/^#/, "").toLowerCase()).filter(Boolean).slice(0, 4),
    });
    haptic.notify("success");
    setTitle(""); setBody(""); setTags("");
    onClose();
    onCreated(id);
  };

  return (
    <Drawer open={open} onOpenChange={(o) => !o && onClose()}>
      <DrawerContent>
        <div className="space-y-5 px-4 pb-2 pt-2">
          <DrawerTitle className="text-[22px] font-bold tracking-tight">Yangi post</DrawerTitle>

          <div className="space-y-2">
            <p className="px-1 text-[13px] font-medium uppercase tracking-wide text-muted-foreground">Kanal</p>
            <div className="flex flex-wrap gap-2">
              {CHANNELS.filter((c) => joined.includes(c.id) || c.id === channelId).map((c) => (
                <Chip key={c.id} label={c.name} selected={channelId === c.id} onClick={() => setChannelId(c.id)} />
              ))}
            </div>
          </div>

          <Input aria-label="Sarlavha" placeholder="Sarlavha" value={title} onChange={(e) => setTitle(e.target.value)} maxLength={120} />
          <textarea
            aria-label="Matn" placeholder="Fikringiz yoki savolingiz... Kod uchun ``` ishlating." value={body} onChange={(e) => setBody(e.target.value)} rows={6}
            className="w-full resize-none rounded-xl bg-card px-4 py-3 text-[16px] leading-snug outline-none ring-1 ring-border placeholder:text-muted-foreground focus-visible:ring-2 focus-visible:ring-primary"
          />
          <Input aria-label="Teglar" placeholder="Teglar: react, hooks" value={tags} onChange={(e) => setTags(e.target.value)} />
        </div>
        {open && <MainAction text="Nashr qilish" disabled={!valid} onClick={submit} />}
      </DrawerContent>
    </Drawer>
  );
}
