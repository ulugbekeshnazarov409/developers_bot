"use client";
import { useState } from "react";
import { toast } from "sonner";
import { Drawer, DrawerContent, DrawerTitle } from "@/components/kit/drawer";
import { ChipRow } from "@/components/kit/chip-row";
import { MainAction } from "@/components/main-action";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { useBackButton } from "@/hooks/use-telegram-buttons";
import { useT, type Key } from "@/i18n";
import { ApiError } from "@/lib/api";
import { errorText } from "@/lib/error-text";
import { haptic } from "@/lib/haptics";
import type { CommunityEvent, EventKind } from "@/lib/types";
import { useCommunity } from "@/store/community-store";

const KINDS: EventKind[] = ["meetup", "workshop", "hackathon", "online", "community"];

/** `datetime-local` works in local time without a zone; convert both ways explicitly. */
const toLocalInput = (ts: number) => { const d = new Date(ts); d.setMinutes(d.getMinutes() - d.getTimezoneOffset()); return d.toISOString().slice(0, 16); };
const defaultDate = () => { const d = new Date(Date.now() + 7 * 24 * 3600_000); d.setHours(19, 0, 0, 0); return d.getTime(); };

function Form({ editing, onDone }: { editing?: CommunityEvent; onDone: (e?: CommunityEvent) => void }) {
  const { t } = useT();
  const { createEvent, updateEvent } = useCommunity();
  const [title, setTitle] = useState(editing?.title ?? "");
  const [place, setPlace] = useState(editing?.place ?? "");
  const [date, setDate] = useState(toLocalInput(editing?.date ?? defaultDate()));
  const [kind, setKind] = useState<EventKind>(editing?.kind ?? "meetup");
  const [description, setDescription] = useState(editing?.description ?? "");
  const [busy, setBusy] = useState(false);
  const ts = new Date(date).getTime();
  const valid = title.trim().length >= 3 && place.trim().length >= 2 && Number.isFinite(ts);

  const submit = async () => {
    if (!valid) return;
    setBusy(true);
    const input = { title: title.trim(), place: place.trim(), date: ts, kind, description: description.trim() };
    try {
      if (editing) { await updateEvent(editing.id, input); onDone({ ...editing, ...input }); }
      else onDone(await createEvent(input));
      haptic.notify("success");
      toast.success(editing ? t("common.saved") : t("evx.created"));
    } catch (e) {
      haptic.notify("error");
      toast.error(e instanceof ApiError && e.message === "event limit reached" ? t("evx.limit") : e instanceof ApiError && e.message === "date in the past" ? t("evx.past") : errorText(e));
    } finally { setBusy(false); }
  };

  return (
    <>
      <div className="space-y-4 px-4 pb-3 pt-2">
        <DrawerTitle className="t-display">{editing ? t("evx.edit") : t("evx.new")}</DrawerTitle>
        <div className="space-y-1.5">
          <Label htmlFor="ev-title">{t("evx.title")}</Label>
          <Input id="ev-title" value={title} onChange={(e) => setTitle(e.target.value)} maxLength={120} placeholder={t("evx.titlePh")} />
        </div>
        <div className="space-y-1.5">
          <Label>{t("evx.kind")}</Label>
          <ChipRow className="-mx-4" label={t("evx.kind")} value={kind} onChange={(v) => setKind(v as EventKind)} items={KINDS.map((k) => ({ id: k, label: t(`ev.kind.${k}` as Key) }))} />
        </div>
        <div className="grid gap-4 sm:grid-cols-2">
          <div className="space-y-1.5">
            <Label htmlFor="ev-date">{t("evx.date")}</Label>
            <Input id="ev-date" type="datetime-local" value={date} onChange={(e) => setDate(e.target.value)} />
          </div>
          <div className="space-y-1.5">
            <Label htmlFor="ev-place">{t("evx.place")}</Label>
            <Input id="ev-place" value={place} onChange={(e) => setPlace(e.target.value)} maxLength={120} placeholder={kind === "online" ? "Google Meet / Zoom" : t("evx.placePh")} />
          </div>
        </div>
        <div className="space-y-1.5">
          <Label htmlFor="ev-desc">{t("evx.desc")}</Label>
          <Textarea id="ev-desc" value={description} onChange={(e) => setDescription(e.target.value)} rows={4} maxLength={600} placeholder={t("evx.descPh")} />
        </div>
      </div>
      <MainAction text={editing ? t("post.save") : t("evx.create")} disabled={!valid} loading={busy} onClick={submit} />
    </>
  );
}

/** Create (`mode === "new"`) or edit an event. */
export function EventEditorSheet({ mode, editing, onClose, onSaved }: { mode: "new" | "edit" | null; editing?: CommunityEvent; onClose: () => void; onSaved?: (e: CommunityEvent) => void }) {
  useBackButton(mode ? onClose : null);
  return (
    <Drawer open={!!mode} onOpenChange={(o) => !o && onClose()}>
      <DrawerContent>{mode && <Form key={editing?.id ?? "new"} editing={mode === "edit" ? editing : undefined} onDone={(e) => { if (e) onSaved?.(e); onClose(); }} />}</DrawerContent>
    </Drawer>
  );
}
