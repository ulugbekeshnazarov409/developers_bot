import * as React from "react";
import { cn } from "@/lib/utils";

function Badge({ className, ...props }: React.ComponentProps<"span">) {
  return (
    <span
      data-slot="badge"
      className={cn("inline-flex items-center gap-1 rounded-full border bg-card/70 px-2.5 py-0.5 text-xs font-medium text-muted-foreground backdrop-blur", className)}
      {...props}
    />
  );
}
export { Badge };
