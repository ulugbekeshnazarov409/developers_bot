"use client";
import { useEffect, useState } from "react";
import { Check, Clock, MapPin, Users } from "@/components/icons";
import { AppBar } from "@/components/app-bar";
import { Badge } from "@/components/ui/badge";
import { gradientCss } from "@/lib/channel-theme";
import { Button } from "@/components/ui/button";
import { Drawer, DrawerContent, DrawerTitle } from "@/components/kit/drawer";
import { Skeleton } from "@/components/ui/skeleton";
import { UnderlineTabs } from "@/components/kit/tabs";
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
    <div className="chan-tile grid size-14 shrink-0 place-items-center rounded-lg border border-border bg-secondary text-center leading-none" style={{ "--g": gradientCss(id) } as React.CSSProperties}>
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
  const [tab, setTab] = useState<Tab>("upcoming");
  const [past, setPast] = useState<CommunityEvent[] | null>(null);
  const [selected, setSelected] = useState<string | null>(null);
  useBackButton(selected ? () => setSelected(null) : null);

  useEffect(() => {
    if (tab !== "past" || past) return;
    api<CommunityEvent[]>("/events?scope=past").then(setPast).catch(() => setPast([]));
  }, [tab, past]);

  const rows = tab === "upcoming" ? upcoming : tab === "mine" ? upcoming.filter((e) => e.rsvp) : past;
  const current = [...upcoming, ...(past ?? [])].find((e) => e.id === selected);

  return (
    <>
      <AppBar title={t("ev.title")} />
      <UnderlineTabs layoutId="ev-tabs" value={tab} onChange={(v) => setTab(v as Tab)} items={[{ id: "upcoming", label: t("ev.upcoming") }, { id: "past", label: t("ev.past") }, { id: "mine", label: t("ev.mine"), count: upcoming.filter((e) => e.rsvp).length || undefined }]} />
      <div className="mx-auto min-h-0 w-full max-w-[var(--feed-w)] flex-1 overflow-y-auto overscroll-contain">
        {!rows && <div className="space-y-3 p-4">{[0, 1, 2].map((i) => <Skeleton key={i} className="h-20 w-full" />)}</div>}
        {rows?.map((e) => (
          <div key={e.id} className="post-row hairline-b px-4 py-4 transition-colors hover:bg-secondary/50">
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
            {tab !== "past" && <Button size="sm" className="mt-3 w-full" variant={e.rsvp ? "secondary" : "default"} onClick={() => { haptic.notify(e.rsvp ? "warning" : "success"); toggleRsvp(e.id); }}>{e.rsvp ? <><Check className="size-4" />{t("ch.goingYes")}</> : t("ch.going")}</Button>}
          </div>
        ))}
        {rows && rows.length === 0 && <p className="px-6 py-16 text-center text-text-2">{t("ev.none")}</p>}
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
              {!(past ?? []).some((e) => e.id === current.id) && <Button size="lg" className="w-full" variant={current.rsvp ? "secondary" : "default"} onClick={() => toggleRsvp(current.id)}>{current.rsvp ? t("ch.goingYes") : t("ch.going")}</Button>}
            </div>
          )}
        </DrawerContent>
      </Drawer>
    </>
  );
}
