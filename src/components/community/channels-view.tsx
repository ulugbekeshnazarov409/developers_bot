"use client";
import { CalendarDays, MapPin } from "lucide-react";
import { motion } from "motion/react";
import { Button } from "@/components/ui/button";
import { Cell, Section } from "@/components/ui/cell";
import { useChannelText, useT } from "@/i18n";
import { shortDate } from "@/lib/time";
import { haptic } from "@/lib/haptics";
import { useCommunity } from "@/store/community-store";
import { ChannelIcon } from "./channel-icon";
import { PageHeader } from "./page-header";

const stagger = { show: { transition: { staggerChildren: 0.05 } } };
const item = { hidden: { opacity: 0, y: 14 }, show: { opacity: 1, y: 0, transition: { type: "spring" as const, stiffness: 380, damping: 30 } } };

export function ChannelsView() {
  const { t, lang } = useT();
  const chText = useChannelText();
  const { channels, events, toggleJoin, toggleRsvp } = useCommunity();
  const joinedCount = channels.filter((c) => c.joined).length;

  return (
    <>
      <PageHeader title={t("ch.title")} subtitle={t("ch.sub")} />
      <div className="flex-1 space-y-6 overflow-y-auto overscroll-contain px-4 pb-24">
        <Section title={t("ch.events")}>
          {events.length === 0 && <Cell title={t("ch.noEvents")} />}
          <motion.div variants={stagger} initial="hidden" animate="show" className="[&>*+*]:border-t [&>*+*]:border-border/70">
            {events.map((e) => (
              <motion.div variants={item} key={e.id} className="flex items-center gap-3.5 px-4 py-3">
                <span className="grid size-12 shrink-0 place-items-center rounded-xl bg-primary/12 text-center leading-none text-primary">
                  <span><CalendarDays className="mx-auto mb-0.5 size-4" /><span className="text-[11px] font-semibold">{shortDate(e.date, lang)}</span></span>
                </span>
                <div className="min-w-0 flex-1">
                  <p className="truncate text-[16px] font-medium leading-tight">{e.title}</p>
                  <p className="mt-0.5 flex items-center gap-1 truncate text-[13px] text-muted-foreground"><MapPin className="size-3 shrink-0" /> {e.place} · {t("ch.people", { n: e.going })}</p>
                </div>
                <Button size="sm" variant={e.rsvp ? "secondary" : "default"} onClick={() => { haptic.notify(e.rsvp ? "warning" : "success"); toggleRsvp(e.id); }}>
                  {e.rsvp ? t("ch.goingYes") : t("ch.going")}
                </Button>
              </motion.div>
            ))}
          </motion.div>
        </Section>

        <Section title={t("ch.all")} footer={t("ch.footer", { n: joinedCount })}>
          <motion.div variants={stagger} initial="hidden" animate="show" className="[&>*+*]:border-t [&>*+*]:border-border/70">
            {channels.map((c) => (
              <motion.div variants={item} key={c.id}>
                <Cell
                  icon={<ChannelIcon id={c.id} className="size-5" />}
                  title={chText.name(c.id, c.name)}
                  subtitle={`${t("ch.members", { n: c.members })} · ${chText.desc(c.id, c.description)}`}
                  selected={c.joined}
                  trailing={
                    <Button size="sm" variant={c.joined ? "secondary" : "default"} onClick={() => { haptic.selection(); toggleJoin(c.id); }}>
                      {c.joined ? t("ch.joined") : t("ch.join")}
                    </Button>
                  }
                />
              </motion.div>
            ))}
          </motion.div>
        </Section>
      </div>
    </>
  );
}
