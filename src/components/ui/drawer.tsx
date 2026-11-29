"use client";
import { Drawer as D } from "@base-ui/react/drawer";
import { cn } from "@/lib/utils";

const Drawer = D.Root;
const DrawerTrigger = D.Trigger;
const DrawerClose = D.Close;
const DrawerTitle = D.Title;

/** Bottom sheet with swipe-to-dismiss, safe-area aware. */
function DrawerContent({ className, children, ...props }: React.ComponentProps<typeof D.Popup>) {
  return (
    <D.Portal>
      <D.Backdrop className="fixed inset-0 z-40 min-h-dvh bg-black/50 opacity-[calc(1-var(--drawer-swipe-progress))] transition-opacity duration-300 data-[ending-style]:opacity-0 data-[starting-style]:opacity-0 data-[swiping]:duration-0" />
      <D.Viewport className="fixed inset-0 z-50 flex items-end justify-center">
        <D.Popup
          className={cn(
            "-mb-12 flex max-h-[calc(var(--tg-vh,100dvh)*0.88+3rem)] w-full max-w-[480px] flex-col rounded-t-[1.75rem] bg-background pb-[calc(3rem+var(--tg-safe-bottom,0px)+env(safe-area-inset-bottom,0px))] outline-none transition-transform duration-[450ms] ease-[cubic-bezier(0.32,0.72,0,1)] [transform:translateY(var(--drawer-swipe-movement-y))] data-[ending-style]:[transform:translateY(calc(100%-3rem+2px))] data-[starting-style]:[transform:translateY(calc(100%-3rem+2px))] data-[swiping]:select-none data-[swiping]:duration-0",
            className as string,
          )}
          {...props}
        >
          <div className="mx-auto mb-1 mt-2.5 h-1 w-9 shrink-0 rounded-full bg-muted-foreground/30" />
          <D.Content className="min-h-0 flex-1 overflow-y-auto overscroll-contain">{children}</D.Content>
        </D.Popup>
      </D.Viewport>
    </D.Portal>
  );
}
export { Drawer, DrawerTrigger, DrawerClose, DrawerTitle, DrawerContent };
