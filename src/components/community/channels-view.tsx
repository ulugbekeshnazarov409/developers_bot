"use client";
import { CalendarDays, MapPin } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Cell, Section } from "@/components/ui/cell";
import { CHANNELS, EVENTS } from "@/lib/community-data";
import { shortDate } from "@/lib/time";
import { haptic } from "@/lib/haptics";
import { useCommunity } from "@/store/community-store";
import { ChannelIcon } from "./channel-icon";
import { PageHeader } from "./page-header";

export function ChannelsView() {
  const { joined, rsvp, toggleJoin, toggleRsvp } = useCommunity();

  return (
    <>
      <PageHeader title="Kanallar" subtitle="Qiziqishlaringiz bo'yicha qo'shiling" />
      <div className="flex-1 space-y-6 overflow-y-auto overscroll-contain px-4 pb-24">
        <Section title="Tadbirlar">
          {EVENTS.map((e) => {
            const going = rsvp.includes(e.id);
            return (
              <div key={e.id} className="flex items-center gap-3.5 px-4 py-3">
                <span className="grid size-12 shrink-0 place-items-center rounded-xl bg-primary/12 text-center leading-none text-primary">
                  <span><CalendarDays className="mx-auto mb-0.5 size-4" /><span className="text-[11px] font-semibold">{shortDate(e.date)}</span></span>
                </span>
                <div className="min-w-0 flex-1">
                  <p className="truncate text-[16px] font-medium leading-tight">{e.title}</p>
                  <p className="mt-0.5 flex items-center gap-1 truncate text-[13px] text-muted-foreground"><MapPin className="size-3" /> {e.place} · {e.going + (going ? 1 : 0)} kishi</p>
                </div>
                <Button size="sm" variant={going ? "secondary" : "default"} onClick={() => { haptic.notify(going ? "warning" : "success"); toggleRsvp(e.id); }}>
                  {going ? "Boraman ✓" : "Boraman"}
                </Button>
              </div>
            );
          })}
        </Section>

        <Section title="Barcha kanallar" footer={`Siz ${joined.length} ta kanalga a'zosiz`}>
          {CHANNELS.map((c) => {
            const isIn = joined.includes(c.id);
            return (
              <Cell
                key={c.id}
                icon={<ChannelIcon id={c.id} className="size-5" />}
                title={c.name}
                subtitle={`${c.members + (isIn ? 1 : 0)} a'zo · ${c.description}`}
                selected={isIn}
                trailing={
                  <Button size="sm" variant={isIn ? "secondary" : "default"} onClick={() => { haptic.selection(); toggleJoin(c.id); }}>
                    {isIn ? "A'zosiz" : "Qo'shilish"}
                  </Button>
                }
              />
            );
          })}
        </Section>
      </div>
    </>
  );
}
