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

export function TabBar() {
  const path = usePathname();
  const { t } = useT();
  return (
    <nav className="relative flex shrink-0 border-t border-border/60 bg-card/85 pb-[calc(var(--tg-safe-bottom,0px)+env(safe-area-inset-bottom,0px))] backdrop-blur-xl">
      {TABS.map(({ href, key, icon: Icon }) => {
        const active = path === href;
        return (
          <Link
            key={href} href={href} prefetch aria-current={active ? "page" : undefined}
            onClick={() => !active && haptic.selection()}
            className={cn("relative flex flex-1 flex-col items-center gap-0.5 pb-1.5 pt-2.5 text-[11px] font-medium outline-none transition-colors", active ? "text-primary" : "text-muted-foreground")}
          >
            {active && <motion.span layoutId="tab-indicator" className="absolute inset-x-3 top-0 h-[3px] rounded-b-full bg-primary" transition={{ type: "spring", stiffness: 500, damping: 34 }} />}
            <motion.span whileTap={{ scale: 0.82 }} animate={{ y: active ? -1 : 0, scale: active ? 1.1 : 1 }} transition={{ type: "spring", stiffness: 500, damping: 18 }}>
              <Icon className="size-6" strokeWidth={active ? 2.4 : 1.9} />
            </motion.span>
            {t(key)}
          </Link>
        );
      })}
    </nav>
  );
}
