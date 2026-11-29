"use client";
import { Progress as P } from "radix-ui";
import { cn } from "@/lib/utils";

function Progress({ className, value, ...props }: React.ComponentProps<typeof P.Root>) {
  return (
    <P.Root className={cn("relative h-1.5 w-full overflow-hidden rounded-full bg-secondary", className)} value={value} {...props}>
      <P.Indicator
        className="h-full w-full rounded-full bg-gradient-to-r from-primary to-fuchsia-500 transition-transform duration-500 ease-out"
        style={{ transform: `translateX(-${100 - (value || 0)}%)` }}
      />
    </P.Root>
  );
}
export { Progress };
