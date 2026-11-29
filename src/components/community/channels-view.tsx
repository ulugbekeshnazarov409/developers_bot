"use client";
import { useMemo, useState } from "react";
import { CalendarDays, Check, MapPin, Plus, Search, Users } from "lucide-react";
import { AnimatePresence, motion } from "motion/react";
import { AppBar, BarButton } from "@/components/app-bar";
import { Button } from "@/components/ui/button";
import { Cell, Section } from "@/components/ui/cell";
import { useChannelText, useT } from "@/i18n";
import { gradientCss } from "@/lib/channel-theme";
import { shortDate } from "@/lib/time";
import { haptic } from "@/lib/haptics";
import { useCommunity } from "@/store/community-store";
import { useUi } from "@/store/ui-store";
import { ChannelIcon } from "./channel-icon";

const stagger = { show: { transition: { staggerChildren: 0.05 } } };
const pop = { hidden: { opacity: 0, y: 14, scale: 0.96 }, show: { opacity: 1, y: 0, scale: 1, transition: { type: "spring" as const, stiffness: 380, damping: 28 } } };

export function ChannelsView() {
  const { t, lang } = useT();
  const chText = useChannelText();
  const { channels, events, toggleRsvp } = useCommunity();
  const { openChannel, setChannelEditor } = useUi.getState();
  const [q, setQ] = useState("");

  const needle = q.trim().toLowerCase();
  const filtered = useMemo(() => channels.filter((c) => !needle || `${chText.name(c.id, c.name)} ${chText.desc(c.id, c.description)}`.toLowerCase().includes(needle)), [channels, needle, chText]);
  const mine = filtered.filter((c) => c.joined);
  const discover = filtered.filter((c) => !c.joined);
  const ownsAny = channels.some((c) => c.mine);

  return (
    <>
      <AppBar title={t("ch.title")} actions={<BarButton label={t("chx.new")} onClick={() => setChannelEditor("new")}><Plus className="size-5" /></BarButton>} />
      <div className="flex-1 space-y-5 overflow-y-auto overscroll-contain px-4 pb-6 pt-3">
        <label className="card-surface flex h-10 items-center gap-2 rounded-xl px-3 text-muted-foreground">
          <Search className="size-4" />
          <input value={q} onChange={(e) => setQ(e.target.value)} placeholder={t("chx.search")} className="h-full min-w-0 flex-1 bg-transparent text-[16px] text-foreground outline-none placeholder:text-muted-foreground" />
        </label>

        {/* How channels work — shown until the user owns one */}
        {!ownsAny && !needle && (
          <motion.button
            initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} whileTap={{ scale: 0.98 }} onClick={() => setChannelEditor("new")}
            className="flex w-full items-center gap-3 rounded-2xl bg-gradient-to-br from-primary/15 to-fuchsia-500/15 p-3.5 text-left ring-1 ring-primary/20"
          >
            <span className="grid size-10 shrink-0 place-items-center rounded-xl bg-primary text-primary-foreground"><Plus className="size-5" /></span>
            <span className="min-w-0"><span className="block text-[15px] font-semibold">{t("chx.new")}</span><span className="block text-[13px] leading-snug text-muted-foreground">{t("chx.hint")}</span></span>
          </motion.button>
        )}

        {!needle && events.length > 0 && (
          <section>
            <h2 className="px-1 pb-2 text-[13px] font-medium uppercase tracking-wide text-muted-foreground">{t("ch.events")}</h2>
            <motion.div variants={stagger} initial="hidden" animate="show" className="-mx-4 flex snap-x snap-mandatory gap-3 overflow-x-auto px-4 pb-1 [scrollbar-width:none]">
              {events.map((e, i) => (
                <motion.div variants={pop} key={e.id} className="relative w-[72%] shrink-0 snap-center overflow-hidden rounded-2xl p-3.5 text-white shadow-md" style={{ background: gradientCss(["general", "ai", "mobile", "showcase"][i % 4], 150) }}>
                  <span aria-hidden className="absolute -right-6 -top-6 size-24 rounded-full bg-white/20 blur-xl" />
                  <div className="relative flex items-center justify-between text-[12px] font-semibold">
                    <span className="flex items-center gap-1 rounded-full bg-black/20 px-2 py-0.5 backdrop-blur"><CalendarDays className="size-3.5" /> {shortDate(e.date, lang)}</span>
                    <span className="flex items-center gap-1"><Users className="size-3.5" /> {e.going}</span>
                  </div>
                  <h3 className="relative mt-2 line-clamp-1 text-[17px] font-bold tracking-tight">{e.title}</h3>
                  <p className="relative flex items-center gap-1 text-[12.5px] text-white/85"><MapPin className="size-3.5 shrink-0" /><span className="truncate">{e.place}</span></p>
                  <Button size="sm" noHaptic onClick={() => { haptic.notify(e.rsvp ? "warning" : "success"); toggleRsvp(e.id); }} className={`relative mt-2.5 w-full ${e.rsvp ? "bg-white/25 text-white hover:bg-white/30" : "bg-white text-black hover:bg-white/90"}`}>
                    {e.rsvp ? <><Check className="size-4" /> {t("ch.goingYes")}</> : t("ch.going")}
                  </Button>
                </motion.div>
              ))}
            </motion.div>
          </section>
        )}

        {mine.length > 0 && (
          <Section title={t("chx.mine")}>
            {mine.map((c) => (
              <Cell key={c.id} icon={<ChannelIcon id={c.id} className="size-5" />} title={chText.name(c.id, c.name)} subtitle={`${t("ch.members", { n: c.members })} · ${t("chx.posts", { n: c.posts })}`} chevron onClick={() => openChannel(c.id)} />
            ))}
          </Section>
        )}

        {discover.length > 0 && (
          <section>
            <h2 className="px-1 pb-2 text-[13px] font-medium uppercase tracking-wide text-muted-foreground">{t("chx.discover")}</h2>
            <motion.div variants={stagger} initial="hidden" animate="show" className="grid grid-cols-2 gap-2.5">
              <AnimatePresence initial={false}>
                {discover.map((c) => (
                  <motion.button
                    variants={pop} key={c.id} layout type="button" whileTap={{ scale: 0.97 }} onClick={() => { haptic.selection(); openChannel(c.id); }}
                    className="card-surface relative overflow-hidden rounded-2xl p-3.5 text-left outline-none"
                  >
                    <span aria-hidden className="absolute -right-5 -top-5 size-20 rounded-full opacity-25 blur-xl" style={{ background: gradientCss(c.id) }} />
                    <span className="relative grid size-10 place-items-center rounded-xl text-white shadow" style={{ background: gradientCss(c.id) }}><ChannelIcon id={c.id} className="size-5" /></span>
                    <h3 className="relative mt-2.5 truncate text-[15.5px] font-bold tracking-tight">{chText.name(c.id, c.name)}</h3>
                    <p className="relative mt-0.5 line-clamp-2 min-h-[2.4em] text-[12.5px] leading-snug text-muted-foreground">{chText.desc(c.id, c.description)}</p>
                    <p className="relative mt-2 flex items-center gap-1 text-[12px] font-medium text-muted-foreground"><Users className="size-3.5" /> {c.members}</p>
                  </motion.button>
                ))}
              </AnimatePresence>
            </motion.div>
          </section>
        )}

        {filtered.length === 0 && <p className="py-16 text-center text-[15px] text-muted-foreground">{t("chx.empty")}</p>}
      </div>
    </>
  );
}
