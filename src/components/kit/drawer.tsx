"use client";
import {
  Drawer as UiDrawer, DrawerClose, DrawerContent as UiDrawerContent, DrawerSwipeHandle, DrawerTitle, DrawerTrigger,
} from "@/components/ui/drawer";
import { cn } from "@/lib/utils";

/** App bottom sheet = official shadcn Drawer (swipe to dismiss) with a swipe handle. */
function Drawer(props: React.ComponentProps<typeof UiDrawer>) {
  return <UiDrawer {...props} />;
}

/**
 * shadcn DrawerContent constrained to a phone-width column, Telegram-viewport aware, with a scrolling body and
 * safe-area padding at the bottom.
 */
function DrawerContent({ className, children, ...props }: React.ComponentProps<typeof UiDrawerContent>) {
  return (
    <UiDrawerContent
      className={cn(
        "mx-auto w-full max-w-[480px] [--drawer-content-max-height:calc(var(--tg-vh,100dvh)*0.9)] pb-[calc(var(--tg-safe-bottom,0px)+env(safe-area-inset-bottom,0px))]",
        className as string,
      )}
      {...props}
    >
      <DrawerSwipeHandle className="pt-2" />
      <div className="min-h-0 flex-1 overflow-y-auto overscroll-contain">{children}</div>
    </UiDrawerContent>
  );
}

export { Drawer, DrawerTrigger, DrawerClose, DrawerTitle, DrawerContent };
