"use client";
import Link from "next/link";
import { useState } from "react";
import { motion } from "motion/react";
import { Ellipsis, Plus } from "@/components/icons";
import { cn } from "@/lib/utils";
import { haptic } from "@/lib/haptics";
import { useT } from "@/i18n";
import { BOTTOM_LEFT, NAV, type NavItem } from "@/lib/nav";
import { useUi } from "@/store/ui-store";
import { MoreSheet } from "./more-sheet";
import { UnreadDot, markPending, usePendingReset, useIsActive } from "./nav-parts";

/**
 * One tab = one hit area: the icon and its label share a container, so hover, press and the active
 * state affect both together. A pill morphs behind the pair; the icon switches to its filled glyph.
 */
const tabCls = "group relative flex min-h-[52px] min-w-0 flex-1 items-center justify-center outline-none";
const innerCls = "relative flex max-w-full flex-col items-center gap-0.5 rounded-[calc(var(--radius)*1.25)] px-2.5 py-1.5 transition-colors duration-150";
const label = "relative max-w-[4.5rem] truncate whitespace-nowrap text-[length:calc(0.65625rem*var(--fs-scale))] leading-none";

function Tab({ item }: { item: NavItem }) {
  const { t } = useT();
  const active = useIsActive(item);
  const Icon = active ? item.activeIcon : item.icon;
  return (
    <Link href={item.href} prefetch aria-current={active ? "page" : undefined} onClick={() => { if (!active) { markPending(item.href); haptic.selection(); } }} className={cn(tabCls, "focus-visible:[&>span]:ring-2 focus-visible:[&>span]:ring-ring")}>
      <span className={cn(innerCls, active ? "text-foreground" : "text-subtle group-hover:bg-secondary group-hover:text-foreground group-active:scale-95")}>
        {active && <motion.span layoutId="bottom-pill" className="absolute inset-0 rounded-[inherit] border border-border bg-secondary" transition={{ type: "spring", stiffness: 520, damping: 40 }} />}
        <span className="relative">
          <Icon className="size-[22px]" />
          {item.id === "notifications" && <UnreadDot className="absolute -right-2 -top-1.5" />}
        </span>
        <span className={cn(label, active ? "font-semibold" : "font-medium")}>{t(item.short ?? item.key)}</span>
      </span>
    </Link>
  );
}

export function BottomNav() {
  const { t } = useT();
  const openComposer = useUi((s) => s.openComposer);
  const [more, setMore] = useState(false);
  usePendingReset();
  return (
    <>
      <div className="hairline-t relative z-30 shrink-0 bg-background/90 pb-[calc(var(--tg-safe-bottom,0px)+env(safe-area-inset-bottom,0px))] backdrop-blur-xl md:hidden">
        <nav className="flex" aria-label={t("nav.sections")}>
          {BOTTOM_LEFT.map((it) => <Tab key={it.id} item={it} />)}
          <div className="relative flex flex-1 items-center justify-center">
            <motion.button
              type="button" aria-label={t("nav.create")} whileTap={{ scale: 0.9 }} onClick={() => { haptic.impact("medium"); openComposer(); }}
              className="grid size-11 place-items-center rounded-lg bg-primary text-primary-foreground outline-none transition-opacity hover:opacity-90 focus-visible:ring-2 focus-visible:ring-ring"
            >
              <Plus className="size-5" />
            </motion.button>
          </div>
          <Tab item={NAV.notifications} />
          <button type="button" onClick={() => { haptic.selection(); setMore(true); }} aria-label={t("nav.more")} aria-haspopup="dialog" className={cn(tabCls, "focus-visible:[&>span]:ring-2 focus-visible:[&>span]:ring-ring")}>
            <span className={cn(innerCls, "text-subtle group-hover:bg-secondary group-hover:text-foreground group-active:scale-95", more && "bg-secondary text-foreground")}>
              <Ellipsis className="size-[22px]" />
              <span className={cn(label, "font-medium")}>{t("nav.s.more")}</span>
            </span>
          </button>
        </nav>
      </div>
      <MoreSheet open={more} onClose={() => setMore(false)} />
    </>
  );
}
