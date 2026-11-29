"use client";
import * as React from "react";
import { Input as BaseInput } from "@base-ui/react/input";
import { cn } from "@/lib/utils";

function Input({ className, ...props }: React.ComponentProps<typeof BaseInput>) {
  return (
    <BaseInput
      data-slot="input"
      className={cn(
        "h-10 w-full min-w-0 rounded-md border border-border bg-surface px-3 text-[length:calc(0.9375rem*var(--fs-scale))] outline-none transition-colors placeholder:text-subtle hover:border-border-strong focus-visible:border-foreground/50 focus-visible:ring-2 focus-visible:ring-ring disabled:opacity-50",
        className as string,
      )}
      {...props}
    />
  );
}
export { Input };
