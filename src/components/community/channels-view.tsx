"use client";
import { CalendarDays, Check, MapPin, Users } from "lucide-react";
import { motion } from "motion/react";
import { Button } from "@/components/ui/button";
import { useChannelText, useT } from "@/i18n";
import { gradientCss } from "@/lib/channel-theme";
import { shortDate } from "@/lib/time";
import { haptic } from "@/lib/haptics";
import { useCommunity } from "@/store/community-store";
import { ChannelIcon } from "./channel-icon";
import { PageHeader } from "./page-header";

const stagger = { show: { transition: { staggerChildren: 0.06 } } };
const pop = { hidden: { opacity: 0, y: 18, scale: 0.95 }, show: { opacity: 1, y: 0, scale: 1, transition: { type: "spring" as const, stiffness: 360, damping: 28 } } };

export function ChannelsView() {
  const { t, lang } = useT();
  const chText = useChannelText();
  const { channels, events, toggleJoin, toggleRsvp } = useCommunity();
  const joinedCount = channels.filter((c) => c.joined).length;

  return (
    <>
      <PageHeader title={t("ch.title")} subtitle={t("ch.sub")} />
      <div className="flex-1 space-y-7 overflow-y-auto overscroll-contain pb-8">
        {/* Events: snap carousel of ticket cards */}
        <section>
          <h2 className="px-5 pb-2 text-[13px] font-medium uppercase tracking-wide text-muted-foreground">{t("ch.events")}</h2>
          {events.length === 0 && <p className="px-5 text-[14px] text-muted-foreground">{t("ch.noEvents")}</p>}
          <motion.div variants={stagger} initial="hidden" animate="show" className="flex snap-x snap-mandatory gap-3 overflow-x-auto px-4 pb-2 [scrollbar-width:none]">
            {events.map((e, i) => {
              const grad = gradientCss(["general", "ai", "mobile", "showcase"][i % 4], 150);
              return (
                <motion.div variants={pop} key={e.id} className="relative w-[78%] shrink-0 snap-center overflow-hidden rounded-[1.5rem] p-4 text-white shadow-lg" style={{ background: grad }}>
                  <span aria-hidden className="absolute -right-8 -top-8 size-32 rounded-full bg-white/20 blur-2xl" />
                  <span aria-hidden className="absolute -bottom-10 left-1/3 size-28 rounded-full bg-black/15 blur-2xl" />
                  <div className="relative flex items-start justify-between">
                    <div className="rounded-2xl bg-white/20 px-3 py-1.5 text-center backdrop-blur">
                      <CalendarDays className="mx-auto size-4" />
                      <p className="text-[12px] font-bold leading-tight">{shortDate(e.date, lang)}</p>
                    </div>
                    <span className="flex items-center gap-1 rounded-full bg-black/20 px-2.5 py-1 text-[12px] font-semibold backdrop-blur"><Users className="size-3.5" /> {e.going}</span>
                  </div>
                  <h3 className="relative mt-4 line-clamp-2 text-[19px] font-bold leading-tight tracking-tight">{e.title}</h3>
                  <p className="relative mt-1 flex items-center gap-1 text-[13px] text-white/85"><MapPin className="size-3.5 shrink-0" /> <span className="truncate">{e.place}</span></p>
                  <Button
                    size="sm" noHaptic onClick={() => { haptic.notify(e.rsvp ? "warning" : "success"); toggleRsvp(e.id); }}
                    className={`relative mt-4 w-full ${e.rsvp ? "bg-white/25 text-white hover:bg-white/30" : "bg-white text-black hover:bg-white/90"}`}
                  >
                    {e.rsvp ? <><Check className="size-4" /> {t("ch.goingYes")}</> : t("ch.going")}
                  </Button>
                </motion.div>
              );
            })}
          </motion.div>
        </section>

        {/* Channels: bento grid */}
        <section className="px-4">
          <h2 className="px-1 pb-2 text-[13px] font-medium uppercase tracking-wide text-muted-foreground">{t("ch.all")}</h2>
          <motion.div variants={stagger} initial="hidden" animate="show" className="grid grid-cols-2 gap-3">
            {channels.map((c, i) => {
              const wide = i === 0 || i === 3; // bento rhythm: some tiles span both columns
              return (
                <motion.button
                  variants={pop} key={c.id} type="button" whileTap={{ scale: 0.97 }}
                  onClick={() => { haptic.selection(); toggleJoin(c.id); }}
                  className={`card-surface relative overflow-hidden rounded-[1.375rem] p-4 text-left outline-none ${wide ? "col-span-2" : ""}`}
                >
                  <span aria-hidden className="absolute -right-5 -top-5 size-24 rounded-full opacity-25 blur-xl" style={{ background: gradientCss(c.id) }} />
                  <div className="relative flex items-start justify-between">
                    <span className="grid size-11 place-items-center rounded-2xl text-white shadow-md" style={{ background: gradientCss(c.id) }}>
                      <ChannelIcon id={c.id} className="size-[22px]" />
                    </span>
                    <motion.span
                      key={String(c.joined)} initial={{ scale: 0.7 }} animate={{ scale: 1 }} transition={{ type: "spring", stiffness: 500, damping: 16 }}
                      className={`flex items-center gap-1 rounded-full px-2.5 py-1 text-[12px] font-semibold ${c.joined ? "bg-emerald-500/15 text-emerald-600 dark:text-emerald-400" : "bg-primary/12 text-primary"}`}
                    >
                      {c.joined ? <><Check className="size-3" strokeWidth={3} /> {t("ch.joinedBadge")}</> : t("ch.join")}
                    </motion.span>
                  </div>
                  <h3 className="relative mt-3 text-[17px] font-bold tracking-tight">{chText.name(c.id, c.name)}</h3>
                  <p className="relative mt-0.5 line-clamp-2 text-[13px] leading-snug text-muted-foreground">{chText.desc(c.id, c.description)}</p>
                  <p className="relative mt-2.5 flex items-center gap-1 text-[12px] font-medium text-muted-foreground"><Users className="size-3.5" /> {t("ch.members", { n: c.members })}</p>
                </motion.button>
              );
            })}
          </motion.div>
          <p className="px-2 pt-3 text-[13px] text-muted-foreground">{t("ch.footer", { n: joinedCount })}</p>
        </section>
      </div>
    </>
  );
}
