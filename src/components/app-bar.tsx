"use client";
import { motion } from "motion/react";
import { cn } from "@/lib/utils";

/** Compact (48px) sticky top bar — replaces the old tall page headers. */
export function AppBar({ title, leading, actions, className }: { title: React.ReactNode; leading?: React.ReactNode; actions?: React.ReactNode; className?: string }) {
  return (
    <header className={cn("relative z-20 flex h-12 shrink-0 items-center gap-2 border-b border-border/50 bg-background/70 px-3 backdrop-blur-xl", className)}>
      {leading}
      <motion.h1 key={typeof title === "string" ? title : undefined} initial={{ opacity: 0, y: 4 }} animate={{ opacity: 1, y: 0 }} className="min-w-0 flex-1 truncate text-[17px] font-semibold tracking-tight">
        {title}
      </motion.h1>
      <div className="flex shrink-0 items-center gap-1">{actions}</div>
    </header>
  );
}

/** Round icon button used in the app bar. */
export function BarButton({ children, label, onClick, className }: { children: React.ReactNode; label: string; onClick?: () => void; className?: string }) {
  return (
    <motion.button
      type="button" aria-label={label} whileTap={{ scale: 0.86 }} onClick={onClick}
      className={cn("relative grid size-9 place-items-center rounded-full text-foreground outline-none transition-colors active:bg-secondary", className)}
    >
      {children}
    </motion.button>
  );
}
