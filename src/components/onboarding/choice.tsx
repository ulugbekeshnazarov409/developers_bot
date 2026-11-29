"use client";
import { motion } from "motion/react";
import { Check } from "lucide-react";
import { cn } from "@/lib/utils";
import { haptic } from "@/lib/haptics";

export function Chip({ label, selected, onClick }: { label: string; selected: boolean; onClick: () => void }) {
  return (
    <motion.button
      type="button"
      whileTap={{ scale: 0.93 }}
      onClick={() => { haptic.selection(); onClick(); }}
      aria-pressed={selected}
      className={cn(
        "inline-flex h-10 shrink-0 items-center gap-1.5 whitespace-nowrap rounded-full px-4 text-[15px] font-medium outline-none transition-colors",
        selected ? "bg-primary text-primary-foreground" : "bg-card text-foreground active:bg-secondary",
      )}
    >
      {selected && <Check className="size-3.5" strokeWidth={3} />}
      {label}
    </motion.button>
  );
}
