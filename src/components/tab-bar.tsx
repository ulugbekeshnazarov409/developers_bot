"use client";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { Hash, Newspaper, Sparkles, UserRound, Users, type LucideIcon } from "lucide-react";
import { cn } from "@/lib/utils";
import { haptic } from "@/lib/haptics";

const TABS: { href: string; label: string; icon: LucideIcon }[] = [
  { href: "/feed", label: "Feed", icon: Newspaper },
  { href: "/channels", label: "Kanallar", icon: Hash },
  { href: "/members", label: "A'zolar", icon: Users },
  { href: "/chat", label: "AI", icon: Sparkles },
  { href: "/profile", label: "Profil", icon: UserRound },
];

export function TabBar() {
  const path = usePathname();
  return (
    <nav className="flex shrink-0 border-t border-border/60 bg-card/90 pb-[calc(var(--tg-safe-bottom,0px)+env(safe-area-inset-bottom,0px))] backdrop-blur-xl">
      {TABS.map(({ href, label, icon: Icon }) => {
        const active = path === href;
        return (
          <Link
            key={href} href={href} prefetch aria-current={active ? "page" : undefined}
            onClick={() => !active && haptic.selection()}
            className={cn("flex flex-1 flex-col items-center gap-0.5 pb-1.5 pt-2 text-[11px] font-medium outline-none transition-colors active:opacity-60", active ? "text-primary" : "text-muted-foreground")}
          >
            <Icon className={cn("size-6 transition-transform", active && "scale-110")} strokeWidth={active ? 2.4 : 1.9} />
            {label}
          </Link>
        );
      })}
    </nav>
  );
}
