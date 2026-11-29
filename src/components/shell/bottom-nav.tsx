"use client";
import Link from "next/link";
import { useState } from "react";
import { motion } from "motion/react";
import { Ellipsis, Plus } from "lucide-react";
import { cn } from "@/lib/utils";
import { haptic } from "@/lib/haptics";
import { useT } from "@/i18n";
import { BOTTOM_LEFT, NAV, type NavItem } from "@/lib/nav";
import { useUi } from "@/store/ui-store";
import { MoreSheet } from "./more-sheet";
import { UnreadDot, useIsActive } from "./nav-parts";

function Tab({ item }: { item: NavItem }) {
  const { t } = useT();
  const active = useIsActive(item);
  const Icon = item.icon;
  return (
    <Link
      href={item.href} prefetch aria-current={active ? "page" : undefined} onClick={() => !active && haptic.selection()}
      className={cn("relative flex min-h-12 flex-1 flex-col items-center justify-center gap-1 outline-none", active ? "text-foreground" : "text-subtle")}
    >
      <span className="relative">
        <Icon className="size-[22px]" strokeWidth={active ? 2.3 : 1.7} />
        {item.id === "notifications" && <UnreadDot className="absolute -right-2 -top-1.5" />}
      </span>
      <span className={cn("text-[length:calc(0.625rem*var(--fs-scale))] leading-none", active ? "font-semibold" : "font-medium")}>{t(item.key)}</span>
      {active && <motion.span layoutId="bottom-active" className="absolute inset-x-5 top-0 h-0.5 rounded-b-full bg-foreground" transition={{ type: "spring", stiffness: 500, damping: 40 }} />}
    </Link>
  );
}

/** Docked mobile bar: Home · Explore · Create · Notifications · More (every other section lives in "More"). */
export function BottomNav() {
  const { t } = useT();
  const openComposer = useUi((s) => s.openComposer);
  const [more, setMore] = useState(false);
  return (
    <>
      <nav className="hairline-t relative z-30 flex shrink-0 bg-background/90 pb-[calc(var(--tg-safe-bottom,0px)+env(safe-area-inset-bottom,0px))] backdrop-blur-xl lg:hidden" aria-label={t("nav.sections")}>
        {BOTTOM_LEFT.map((it) => <Tab key={it.id} item={it} />)}
        <div className="flex flex-1 items-center justify-center">
          <motion.button
            type="button" aria-label={t("nav.create")} whileTap={{ scale: 0.92 }} onClick={() => { haptic.impact("medium"); openComposer(); }}
            className="grid size-10 place-items-center rounded-lg bg-primary text-primary-foreground outline-none focus-visible:ring-2 focus-visible:ring-ring"
          >
            <Plus className="size-5" strokeWidth={2.6} />
          </motion.button>
        </div>
        <Tab item={NAV.notifications} />
        <button type="button" onClick={() => { haptic.selection(); setMore(true); }} aria-label={t("nav.more")} className="relative flex min-h-12 flex-1 flex-col items-center justify-center gap-1 text-subtle outline-none">
          <Ellipsis className="size-[22px]" strokeWidth={1.8} />
          <span className="text-[length:calc(0.625rem*var(--fs-scale))] font-medium leading-none">{t("nav.more")}</span>
        </button>
      </nav>
      <MoreSheet open={more} onClose={() => setMore(false)} />
    </>
  );
}
