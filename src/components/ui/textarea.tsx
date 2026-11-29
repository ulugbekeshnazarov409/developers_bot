import * as React from "react";
import { cn } from "@/lib/utils";

function Textarea({ className, ...props }: React.ComponentProps<"textarea">) {
  return (
    <textarea
      data-slot="textarea"
      className={cn(
        "w-full resize-none rounded-md border border-border bg-surface px-3 py-2.5 text-[length:calc(0.9375rem*var(--fs-scale))] leading-snug outline-none transition-colors placeholder:text-subtle hover:border-border-strong focus-visible:border-foreground/50 focus-visible:ring-2 focus-visible:ring-ring disabled:opacity-50",
        className,
      )}
      {...props}
    />
  );
}
export { Textarea };
