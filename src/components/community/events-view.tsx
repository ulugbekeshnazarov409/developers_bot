"use client";
import { Reveal } from "@/components/motion/reveal";
import { EmptyState } from "@/components/kit/empty-state";
import { ListSkeleton } from "@/components/skeletons";
import { useEffect, useState } from "react";
import { CalendarDays, Clock, MapPin, Pencil, Plus, Trash2, Users } from "@/components/icons";
import { toast } from "sonner";
import { useConfirm } from "@/components/confirm-provider";
import { errorText } from "@/lib/error-text";
import { EventEditorSheet } from "./event-editor-sheet";
import { AppBar, BarButton } from "@/components/app-bar";
import { Badge } from "@/components/ui/badge";
import { gradientCss } from "@/lib/channel-theme";
import { Button } from "@/components/ui/button";
import { Drawer, DrawerContent, DrawerTitle } from "@/components/kit/drawer";
import { ChipRow } from "@/components/kit/chip-row";
import { useBackButton } from "@/hooks/use-telegram-buttons";
import { useT, type Key } from "@/i18n";
import { api } from "@/lib/api";
import { haptic } from "@/lib/haptics";
import type { CommunityEvent } from "@/lib/types";
import { useCommunity } from "@/store/community-store";

type Tab = "upcoming" | "past" | "mine";

function DateBlock({ ts, lang, id }: { ts: number; lang: "uz" | "en" | "ru"; id: string }) {
  const d = new Date(ts);
  return (
    <div className="chan-tile grid size-14 shrink-0 place-items-center rounded-2xl border border-border bg-secondary text-center leading-none" style={{ "--g": gradientCss(id) } as React.CSSProperties}>
      <div>
        <p className="font-mono text-[length:calc(0.625rem*var(--fs-scale))] uppercase opacity-80">{d.toLocaleDateString(lang === "uz" ? "uz-UZ" : lang, { month: "short" }).replace(".", "")}</p>
        <p className="t-display mt-0.5 leading-none tabular-nums">{d.getDate()}</p>
      </div>
    </div>
  );
}

export function EventsView() {
  const { t, lang } = useT();
  const upcoming = useCommunity((s) => s.events);
  const toggleRsvp = useCommunity((s) => s.toggleRsvp);
  const deleteEvent = useCommunity((s) => s.deleteEvent);
  const isAdmin = useCommunity((s) => !!s.me?.isAdmin);
  const confirm = useConfirm();
  const [editor, setEditor] = useState<"new" | "edit" | null>(null);
  const [tab, setTab] = useState<Tab>("upcoming");
  const [past, setPast] = useState<CommunityEvent[] | null>(null);
  const [selected, setSelected] = useState<string | null>(null);
  useBackButton(selected && !editor ? () => setSelected(null) : null);

  useEffect(() => {
    if (tab !== "past" || past) return;
    api<CommunityEvent[]>("/events?scope=past").then(setPast).catch(() => setPast([]));
  }, [tab, past]);

  const rows = tab === "upcoming" ? upcoming : tab === "mine" ? upcoming.filter((e) => e.rsvp) : past;
  const current = [...upcoming, ...(past ?? [])].find((e) => e.id === selected);
  const canManage = !!current && (current.mine || isAdmin);

  const askDelete = async () => {
    if (!current) return;
    const ok = await confirm({ title: t("evx.delete.title"), description: t("evx.delete.desc"), confirmLabel: t("common.delete") });
    if (!ok) return;
    try {
      await deleteEvent(current.id);
      setPast((p) => p?.filter((e) => e.id !== current.id) ?? null);
      setSelected(null);
      haptic.notify("warning");
    } catch (e) { toast.error(errorText(e)); }
  };

  return (
    <>
      <AppBar title={t("ev.title")} actions={<BarButton label={t("evx.new")} onClick={() => { haptic.selection(); setEditor("new"); }}><Plus className="size-5" /></BarButton>} />
      <ChipRow value={tab} onChange={(v) => setTab(v as Tab)} items={[{ id: "upcoming", label: t("ev.upcoming") }, { id: "past", label: t("ev.past") }, { id: "mine", label: t("ev.mine"), count: upcoming.filter((e) => e.rsvp).length || undefined }]} />
      <div className="mx-auto min-h-0 w-full max-w-[var(--feed-w)] flex-1 overflow-y-auto overscroll-contain">
        {!rows && <ListSkeleton rows={4} media="square" />}
        {rows?.map((e, i) => (
          <Reveal key={e.id} index={i} className="post-row hairline-b px-4 py-4 transition-colors hover:bg-secondary/50">
           <div className="flex items-start gap-3.5">
            <DateBlock ts={e.date} lang={lang} id={e.id} />
            <button onClick={() => setSelected(e.id)} className="min-w-0 flex-1 text-left outline-none focus-visible:ring-2 focus-visible:ring-ring">
              <span className="t-title line-clamp-2">{e.title}</span>
              <span className="t-meta mt-1.5 flex flex-wrap items-center gap-x-3 gap-y-1"><Badge variant="outline">{t(`ev.kind.${e.kind}` as Key)}</Badge>
                <span className="inline-flex items-center gap-1"><MapPin className="size-3" />{e.place}</span>
                <span className="inline-flex items-center gap-1"><Users className="size-3" />{t("ev.attending", { n: e.going })}</span>
              </span>
            </button>
            </div>
            {tab !== "past" && <Button size="sm" className="mt-3 h-9 w-full rounded-pill sm:w-auto" variant={e.rsvp ? "secondary" : "outline"} aria-pressed={e.rsvp} onClick={() => { haptic.notify(e.rsvp ? "warning" : "success"); toggleRsvp(e.id); }}>{e.rsvp ? t("ch.goingYes") : t("ch.going")}</Button>}
          </Reveal>
        ))}
        {rows && rows.length === 0 && <EmptyState icon={<CalendarDays />} description={t("ev.none")} action={tab !== "past" ? <Button size="sm" className="rounded-pill" onClick={() => setEditor("new")}><Plus className="size-4" />{t("evx.new")}</Button> : undefined} />}
      </div>

      <Drawer open={!!current} onOpenChange={(o) => !o && setSelected(null)}>
        <DrawerContent>
          {current && (
            <div className="space-y-4 px-4 pb-4 pt-2">
              <div><Badge variant="outline">{t(`ev.kind.${current.kind}` as Key)}</Badge><DrawerTitle className="t-display mt-2">{current.title}</DrawerTitle></div>
              <dl className="surface divide-y divide-border rounded-lg text-[length:calc(0.875rem*var(--fs-scale))]">
                <div className="flex items-center gap-3 px-3.5 py-3"><Clock className="size-4 text-text-2" /><dd>{new Intl.DateTimeFormat(lang === "uz" ? "uz-UZ" : lang === "ru" ? "ru-RU" : "en-US", { dateStyle: "full", timeStyle: "short" }).format(new Date(current.date))}</dd></div>
                <div className="flex items-center gap-3 px-3.5 py-3"><MapPin className="size-4 text-text-2" /><dd>{current.place}</dd></div>
                <div className="flex items-center gap-3 px-3.5 py-3"><Users className="size-4 text-text-2" /><dd>{t("ev.attending", { n: current.going })}</dd></div>
              </dl>
              <p className="prose-body text-text-2">{current.description || t("ev.noDescription")}</p>
              {canManage && (
                <div className="grid grid-cols-2 gap-2">
                  <Button variant="secondary" className="h-11 rounded-pill" onClick={() => setEditor("edit")}><Pencil className="size-4" />{t("evx.edit")}</Button>
                  <Button variant="destructive" className="h-11 rounded-pill" onClick={askDelete}><Trash2 className="size-4" />{t("common.delete")}</Button>
                </div>
              )}
              {!(past ?? []).some((e) => e.id === current.id) && <Button size="lg" className="w-full" variant={current.rsvp ? "secondary" : "default"} onClick={() => toggleRsvp(current.id)}>{current.rsvp ? t("ch.goingYes") : t("ch.going")}</Button>}
            </div>
          )}
        </DrawerContent>
      </Drawer>
      <EventEditorSheet mode={editor} editing={current} onClose={() => setEditor(null)}
        onSaved={(e) => { setPast((p) => p?.map((x) => (x.id === e.id ? e : x)) ?? null); if (editor === "new") { setTab("upcoming"); setSelected(null); } }} />
    </>
  );
}
