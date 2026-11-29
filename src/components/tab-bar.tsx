"use client";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { motion } from "motion/react";
import { Hash, Newspaper, Sparkles, UserRound, Users, type LucideIcon } from "lucide-react";
import { cn } from "@/lib/utils";
import { haptic } from "@/lib/haptics";
import { useT, type Key } from "@/i18n";

const TABS: { href: string; key: Key; icon: LucideIcon }[] = [
  { href: "/feed", key: "nav.feed", icon: Newspaper },
  { href: "/channels", key: "nav.channels", icon: Hash },
  { href: "/members", key: "nav.members", icon: Users },
  { href: "/chat", key: "nav.ai", icon: Sparkles },
  { href: "/profile", key: "nav.profile", icon: UserRound },
];

/** Floating frosted-glass tab bar with a morphing active pill. */
export function TabBar() {
  const path = usePathname();
  const { t } = useT();
  return (
    <div className="shrink-0 px-3 pb-[calc(0.625rem+var(--tg-safe-bottom,0px)+env(safe-area-inset-bottom,0px))] pt-1">
      <nav className="glass relative flex rounded-[1.75rem] p-1.5">
        {TABS.map(({ href, key, icon: Icon }) => {
          const active = path === href;
          return (
            <Link
              key={href} href={href} prefetch aria-current={active ? "page" : undefined} aria-label={t(key)}
              onClick={() => !active && haptic.selection()}
              className={cn("relative flex flex-1 flex-col items-center gap-0.5 rounded-[1.3rem] py-2 text-[10.5px] font-semibold outline-none transition-colors", active ? "text-primary" : "text-muted-foreground")}
            >
              {active && (
                <motion.span layoutId="tab-pill" className="absolute inset-0 rounded-[1.3rem] bg-primary/14 ring-1 ring-primary/20" transition={{ type: "spring", stiffness: 480, damping: 34 }} />
              )}
              <motion.span className="relative" whileTap={{ scale: 0.8 }} animate={{ y: active ? -1 : 0, scale: active ? 1.08 : 1 }} transition={{ type: "spring", stiffness: 520, damping: 18 }}>
                <Icon className="size-[22px]" strokeWidth={active ? 2.4 : 1.9} />
              </motion.span>
              <span className="relative">{t(key)}</span>
            </Link>
          );
        })}
      </nav>
    </div>
  );
}
