"use client";
import { cn } from "@/lib/utils";

/** Settings group: overline title + hairline-separated rows. */
export function Group({ title, hint, children, className }: { title?: string; hint?: string; children: React.ReactNode; className?: string }) {
  return (
    <section className={cn("space-y-2", className)}>
      {title && <h2 className="t-overline px-1">{title}</h2>}
      <div className="surface divide-y divide-border overflow-hidden rounded-lg">{children}</div>
      {hint && <p className="t-meta px-1">{hint}</p>}
    </section>
  );
}

/** A labelled control row. `stack` puts the control under the label (sliders, segmented controls). */
export function Row({ label, hint, children, stack }: { label: string; hint?: string; children: React.ReactNode; stack?: boolean }) {
  return (
    <div className={cn("px-3.5 py-3", stack ? "space-y-2.5" : "flex items-center justify-between gap-4")}>
      <div className="min-w-0"><p className="text-[length:calc(0.875rem*var(--fs-scale))] font-medium leading-tight">{label}</p>{hint && <p className="t-meta mt-0.5">{hint}</p>}</div>
      <div className={cn(stack ? "" : "shrink-0")}>{children}</div>
    </div>
  );
}
