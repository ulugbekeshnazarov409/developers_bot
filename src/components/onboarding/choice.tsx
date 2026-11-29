"use client";
import { motion } from "motion/react";
import { Check } from "lucide-react";
import { cn } from "@/lib/utils";
import type { Option } from "@/lib/onboarding-data";

export function OptionCard({ option, selected, onClick, compact }: { option: Option; selected: boolean; onClick: () => void; compact?: boolean }) {
  const Icon = option.icon;
  return (
    <motion.button
      type="button"
      whileTap={{ scale: 0.98 }}
      onClick={onClick}
      aria-pressed={selected}
      className={cn(
        "group relative flex w-full items-center gap-3.5 rounded-2xl border bg-card/60 p-4 text-left transition-colors hover:border-primary/40 hover:bg-accent/50",
        selected && "border-primary bg-accent/70 ring-[3px] ring-primary/20",
      )}
    >
      {Icon && (
        <span className={cn("grid size-10 shrink-0 place-items-center rounded-xl bg-secondary text-muted-foreground transition-colors", selected && "bg-primary text-primary-foreground")}>
          <Icon className="size-5" />
        </span>
      )}
      <span className="min-w-0 flex-1">
        <span className="block text-[15px] font-medium leading-tight">{option.label}</span>
        {option.description && !compact && <span className="mt-1 block text-[13px] leading-snug text-muted-foreground">{option.description}</span>}
      </span>
      <span className={cn("grid size-5 shrink-0 place-items-center rounded-full border transition-all", selected ? "border-primary bg-primary text-primary-foreground" : "opacity-60")}>
        {selected && <Check className="size-3" strokeWidth={3} />}
      </span>
    </motion.button>
  );
}

export function Chip({ label, selected, onClick }: { label: string; selected: boolean; onClick: () => void }) {
  return (
    <motion.button
      type="button"
      layout
      whileTap={{ scale: 0.95 }}
      onClick={onClick}
      aria-pressed={selected}
      className={cn(
        "inline-flex items-center gap-1.5 rounded-full border bg-card/60 px-4 py-2 text-sm font-medium transition-colors hover:border-primary/40",
        selected && "border-primary bg-primary text-primary-foreground hover:border-primary",
      )}
    >
      {selected && <Check className="size-3.5" strokeWidth={3} />}
      {label}
    </motion.button>
  );
}
