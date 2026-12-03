"use client";
import { cn } from "@/lib/utils";

/** Compact segmented progress: completed · current · remaining. `step` is 1-based. */
export function StepProgress({ step, total, label }: { step: number; total: number; label: string }) {
  return (
    <div role="progressbar" aria-label={label} aria-valuemin={1} aria-valuemax={total} aria-valuenow={step} aria-valuetext={label} className="flex min-w-0 flex-1 items-center gap-1.5 px-1">
      {Array.from({ length: total }, (_, i) => (
        <span key={i} className={cn("h-1 flex-1 rounded-pill transition-colors duration-300", i + 1 < step ? "bg-foreground" : i + 1 === step ? "bg-primary" : "bg-foreground/20")} />
      ))}
    </div>
  );
}
