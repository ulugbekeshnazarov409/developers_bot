"use client";
import { Slider as S } from "@base-ui/react/slider";
import { cn } from "@/lib/utils";

/** Single-thumb slider (Base UI). `onValueCommit` fires on release; `onValueChange` while dragging. */
function Slider({ value, onValueChange, min, max, step, label, className, format }: {
  value: number; onValueChange: (v: number) => void; min: number; max: number; step: number; label: string; className?: string; format?: (v: number) => string;
}) {
  return (
    <S.Root value={value} min={min} max={max} step={step} onValueChange={(v) => onValueChange(Array.isArray(v) ? v[0] : (v as number))} className={cn("w-full", className)}>
      <div className="mb-1 flex items-baseline justify-between">
        <S.Label className="text-[length:calc(0.8125rem*var(--fs-scale))] font-medium">{label}</S.Label>
        <span className="font-mono text-[length:calc(0.75rem*var(--fs-scale))] tabular-nums text-text-2">{format ? format(value) : value}</span>
      </div>
      <S.Control className="flex h-6 w-full touch-none select-none items-center">
        <S.Track className="relative h-1 w-full rounded-full bg-secondary ring-1 ring-border">
          <S.Indicator className="rounded-full bg-foreground" />
          <S.Thumb aria-label={label} className="size-4 rounded-full border border-border-strong bg-background shadow-sm outline-none transition-transform focus-visible:ring-2 focus-visible:ring-ring active:scale-110" />
        </S.Track>
      </S.Control>
    </S.Root>
  );
}
export { Slider };
