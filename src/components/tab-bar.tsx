"use client";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { motion } from "motion/react";
import { Hash, Newspaper, Plus, UserRound, Users, type LucideIcon } from "lucide-react";
import { cn } from "@/lib/utils";
import { haptic } from "@/lib/haptics";
import { useT, type Key } from "@/i18n";
import { useUi } from "@/store/ui-store";

type Tab = { href: string; key: Key; icon: LucideIcon };
const LEFT: Tab[] = [{ href: "/feed", key: "nav.feed", icon: Newspaper }, { href: "/channels", key: "nav.channels", icon: Hash }];
const RIGHT: Tab[] = [{ href: "/members", key: "nav.members", icon: Users }, { href: "/profile", key: "nav.profile", icon: UserRound }];

function TabLink({ tab, active }: { tab: Tab; active: boolean }) {
  const { t } = useT();
  const Icon = tab.icon;
  return (
    <Link
      href={tab.href} prefetch aria-current={active ? "page" : undefined}
      onClick={() => !active && haptic.selection()}
      className={cn("group flex flex-1 flex-col items-center gap-1 pb-1.5 pt-2 outline-none", active ? "text-primary" : "text-muted-foreground")}
    >
      {/* Material-3 style: a pill glides behind the active icon */}
      <span className="relative grid h-7 w-14 place-items-center">
        {active && <motion.span layoutId="tab-pill" className="absolute inset-0 rounded-full bg-primary/15" transition={{ type: "spring", stiffness: 500, damping: 34 }} />}
        <motion.span className="relative" whileTap={{ scale: 0.8 }} animate={{ scale: active ? 1.06 : 1 }} transition={{ type: "spring", stiffness: 520, damping: 18 }}>
          <Icon className="size-[22px]" strokeWidth={active ? 2.4 : 1.8} {...(active ? { fill: "currentColor", fillOpacity: 0.16 } : {})} />
        </motion.span>
      </span>
      <span className={cn("text-[11px] leading-none", active ? "font-semibold" : "font-medium")}>{t(tab.key)}</span>
    </Link>
  );
}

/** Docked tab bar with a raised centre "create" action. */
export function TabBar() {
  const path = usePathname();
  const { t } = useT();
  const openComposer = useUi((s) => s.openComposer);
  return (
    <nav className="relative z-30 flex shrink-0 items-stretch border-t border-border/60 bg-card/85 pb-[calc(var(--tg-safe-bottom,0px)+env(safe-area-inset-bottom,0px))] backdrop-blur-xl">
      {LEFT.map((tab) => <TabLink key={tab.href} tab={tab} active={path === tab.href} />)}
      <div className="relative flex flex-1 justify-center">
        <motion.button
          type="button" aria-label={t("nav.create")} whileTap={{ scale: 0.88, rotate: 90 }} transition={{ type: "spring", stiffness: 500, damping: 22 }}
          onClick={() => { haptic.impact("medium"); openComposer(); }}
          className="absolute -top-6 grid size-14 place-items-center rounded-full bg-gradient-to-br from-primary to-fuchsia-500 text-primary-foreground shadow-lg shadow-primary/40 ring-[5px] ring-background outline-none"
        >
          <Plus className="size-7" strokeWidth={2.6} />
        </motion.button>
      </div>
      {RIGHT.map((tab) => <TabLink key={tab.href} tab={tab} active={path === tab.href} />)}
    </nav>
  );
}
