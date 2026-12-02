"use client";
import { errorText } from "@/lib/error-text";
import { useState } from "react";
import { toast } from "sonner";
import { Hash } from "@/components/icons";
import { Drawer, DrawerContent, DrawerTitle } from "@/components/kit/drawer";
import { Input } from "@/components/ui/input";
import { Popover } from "@/components/kit/popover";
import { Textarea } from "@/components/ui/textarea";
import { MainAction } from "@/components/main-action";
import { EmojiPicker } from "@/components/editor/emoji-picker";
import { useBackButton } from "@/hooks/use-telegram-buttons";
import { useT } from "@/i18n";
import { ApiError } from "@/lib/api";
import { haptic } from "@/lib/haptics";
import type { Channel } from "@/lib/types";
import { useCommunity } from "@/store/community-store";
import { useUi } from "@/store/ui-store";

function Form({ editing, onClose }: { editing?: Channel; onClose: () => void }) {
  const { t } = useT();
  const { createChannel, updateChannel } = useCommunity();
  const [name, setName] = useState(editing?.name ?? "");
  const [description, setDescription] = useState(editing?.description ?? "");
  const [emoji, setEmoji] = useState(editing?.emoji ?? "");
  const [busy, setBusy] = useState(false);

  const submit = async () => {
    setBusy(true);
    try {
      if (editing) await updateChannel(editing.id, { name: name.trim(), description: description.trim(), emoji });
      else {
        const c = await createChannel({ name: name.trim(), description: description.trim(), emoji: emoji || undefined });
        useUi.getState().openChannel(c.id);
      }
      haptic.notify("success");
      onClose();
    } catch (e) {
      haptic.notify("error");
      toast.error(e instanceof ApiError ? (e.message === "name taken" ? t("chx.taken") : e.message === "channel limit reached" ? t("chx.limit") : errorText(e)) : errorText(e));
    } finally { setBusy(false); }
  };

  return (
    <>
      <div className="space-y-4 px-4 pb-3 pt-2">
        <DrawerTitle className="t-display">{editing ? t("chx.edit") : t("chx.new")}</DrawerTitle>
        {!editing && <p className="t-meta">{t("chx.hint")}</p>}
        <div className="flex items-center gap-3">
          <Popover
            side="bottom" align="start"
            trigger={
              <button type="button" aria-label={t("chx.emoji")} className="grid size-12 shrink-0 place-items-center rounded-md border border-border bg-secondary text-[length:calc(1.5rem*var(--fs-scale))] outline-none hover:bg-accent focus-visible:ring-2 focus-visible:ring-ring">
                {emoji || <Hash className="size-6" />}
              </button>
            }
          >
            {(close) => <EmojiPicker onPick={(e) => { setEmoji(e); close(); }} />}
          </Popover>
          <Input aria-label={t("chx.name")} placeholder={t("chx.name")} value={name} onChange={(e) => setName(e.target.value)} maxLength={32} className="flex-1" />
        </div>
        <Textarea aria-label={t("chx.desc")} placeholder={t("chx.desc")} value={description} onChange={(e) => setDescription(e.target.value)} rows={3} maxLength={160} />
      </div>
      <MainAction text={editing ? t("post.save") : t("chx.create")} disabled={name.trim().length < 2} loading={busy} onClick={submit} />
    </>
  );
}

/** Create ("new") or edit (channel id) form, driven by the global UI store. */
export function ChannelEditorSheet() {
  const mode = useUi((s) => s.channelEditor);
  const close = () => useUi.getState().setChannelEditor(null);
  const editing = useCommunity((s) => s.channels.find((c) => c.id === mode));
  useBackButton(mode ? close : null);
  return (
    <Drawer open={!!mode} onOpenChange={(o) => !o && close()}>
      <DrawerContent>{mode && <Form key={mode} editing={editing} onClose={close} />}</DrawerContent>
    </Drawer>
  );
}
