"use client";
import { Tooltip as T } from "radix-ui";
import { cn } from "@/lib/utils";

function TooltipProvider(props: React.ComponentProps<typeof T.Provider>) {
  return <T.Provider delayDuration={200} {...props} />;
}
function Tooltip(props: React.ComponentProps<typeof T.Root>) { return <T.Root {...props} />; }
function TooltipTrigger(props: React.ComponentProps<typeof T.Trigger>) { return <T.Trigger {...props} />; }
function TooltipContent({ className, sideOffset = 6, ...props }: React.ComponentProps<typeof T.Content>) {
  return (
    <T.Portal>
      <T.Content
        sideOffset={sideOffset}
        className={cn("z-50 rounded-md bg-foreground px-2.5 py-1 text-xs text-background animate-in fade-in-0 zoom-in-95", className)}
        {...props}
      />
    </T.Portal>
  );
}
export { Tooltip, TooltipTrigger, TooltipContent, TooltipProvider };
