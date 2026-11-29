"use client";
import { motion } from "motion/react";
import { Check } from "lucide-react";
import { cn } from "@/lib/utils";
import { haptic } from "@/lib/haptics";

export function Chip({ label, selected, onClick, compact }: { label: string; selected: boolean; onClick: () => void; compact?: boolean }) {
  return (
    <motion.button
      type="button"
      whileTap={{ scale: 0.93 }}
      onClick={() => { haptic.selection(); onClick(); }}
      aria-pressed={selected}
      className={cn(
        "inline-flex shrink-0 items-center gap-1.5 whitespace-nowrap rounded-md border font-medium outline-none transition-colors focus-visible:ring-2 focus-visible:ring-ring", compact ? "h-8 px-3 text-[length:calc(0.84375rem*var(--fs-scale))]" : "h-10 px-4 text-[length:calc(0.9375rem*var(--fs-scale))]",
        selected ? "border-primary bg-primary text-primary-foreground" : "border-border bg-surface text-text-2 hover:bg-secondary hover:text-foreground",
      )}
    >
      {selected && !compact && <Check className="size-3.5" strokeWidth={3} />}
      {label}
    </motion.button>
  );
}
