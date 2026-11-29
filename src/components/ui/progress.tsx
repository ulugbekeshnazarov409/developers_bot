"use client";
import { Progress as P } from "@base-ui/react/progress";
import { cn } from "@/lib/utils";

function Progress({ className, ...props }: React.ComponentProps<typeof P.Root>) {
  return (
    <P.Root className={cn("w-full", className as string)} {...props}>
      <P.Track className="h-1.5 w-full overflow-hidden rounded-full bg-primary/15">
        <P.Indicator className="h-full rounded-full bg-primary transition-[width] duration-500 ease-out" />
      </P.Track>
    </P.Root>
  );
}
export { Progress };
