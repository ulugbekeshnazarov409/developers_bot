"use client";
import { useId } from "react";
import { Label } from "@/components/ui/label";
import { Slider as UiSlider } from "@/components/ui/slider";
import { cn } from "@/lib/utils";

/** Labelled single-value slider over shadcn Slider, with the current value shown on the right. */
function Slider({ value, onValueChange, min, max, step, label, className, format }: {
  value: number; onValueChange: (v: number) => void; min: number; max: number; step: number; label: string; className?: string; format?: (v: number) => string;
}) {
  const id = useId();
  return (
    <div className={cn("w-full space-y-2.5", className)}>
      <div className="flex items-baseline justify-between">
        <Label id={id} className="text-[length:calc(0.8125rem*var(--fs-scale))]">{label}</Label>
        <span className="font-mono text-[length:calc(0.75rem*var(--fs-scale))] tabular-nums text-text-2">{format ? format(value) : value}</span>
      </div>
      <UiSlider aria-labelledby={id} value={[value]} min={min} max={max} step={step} onValueChange={(v) => onValueChange(Array.isArray(v) ? v[0] : (v as number))} />
    </div>
  );
}
export { Slider };
