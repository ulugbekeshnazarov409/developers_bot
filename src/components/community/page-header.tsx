"use client";
import { motion } from "motion/react";

export function PageHeader({ title, subtitle, action }: { title: string; subtitle?: string; action?: React.ReactNode }) {
  return (
    <header className="flex shrink-0 items-end justify-between gap-3 px-5 pb-3 pt-4">
      <div className="min-w-0">
        <motion.h1 key={title} initial={{ opacity: 0, x: -8 }} animate={{ opacity: 1, x: 0 }} className="text-[30px] font-bold leading-none tracking-tight">{title}</motion.h1>
        {subtitle && <p className="mt-1.5 text-[14px] text-muted-foreground">{subtitle}</p>}
      </div>
      {action}
    </header>
  );
}
