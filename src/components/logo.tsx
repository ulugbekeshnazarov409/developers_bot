import { cn } from "@/lib/utils";

/** DevBot mark: a monochrome terminal prompt in a bordered square. */
export function Logo({ className, text = true }: { className?: string; text?: boolean }) {
  return (
    <div className={cn("flex items-center gap-2.5", className)}>
      <span aria-hidden className="grid size-7 place-items-center rounded-md bg-primary font-mono text-[length:calc(0.8125rem*var(--fs-scale))] font-bold leading-none text-primary-foreground">&gt;_</span>
      {text && <span className="heading text-[length:calc(1rem*var(--fs-scale))] font-semibold tracking-tight">DevBot</span>}
    </div>
  );
}
