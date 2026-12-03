"use client";
import {
  Drawer as UiDrawer, DrawerClose, DrawerContent as UiDrawerContent, DrawerSwipeHandle, DrawerTitle, DrawerTrigger,
} from "@/components/ui/drawer";
import { useState } from "react";
import { Progress } from "@/components/ui/progress";
import { cn } from "@/lib/utils";

/** App bottom sheet = official shadcn Drawer (swipe to dismiss) with a swipe handle. */
function Drawer(props: React.ComponentProps<typeof UiDrawer>) {
  return <UiDrawer {...props} />;
}

/**
 * shadcn DrawerContent constrained to a phone-width column, Telegram-viewport aware, with a scrolling body and
 * safe-area padding at the bottom.
 */
/** `readProgress` adds a thin reading-progress bar (scroll position of the body) under the swipe handle. */
function DrawerContent({ className, children, readProgress, footer, ...props }: React.ComponentProps<typeof UiDrawerContent> & { readProgress?: boolean; /** pinned under the scrolling body (e.g. a reply bar) */ footer?: React.ReactNode }) {
  const [pct, setPct] = useState(0);
  return (
    <UiDrawerContent
      className={cn(
        "mx-auto w-full max-w-[480px] [--drawer-content-max-height:calc(var(--tg-vh,100dvh)*0.9)] pb-[calc(var(--tg-safe-bottom,0px)+env(safe-area-inset-bottom,0px))]",
        className as string,
      )}
      {...props}
    >
      <DrawerSwipeHandle className="pt-2" />
      {readProgress && <Progress value={pct} aria-hidden className="block h-0.5 shrink-0 [&_[data-slot=progress-track]]:h-0.5 [&_[data-slot=progress-track]]:rounded-none [&_[data-slot=progress-track]]:bg-transparent" />}
      <div
        className="min-h-0 flex-1 overflow-y-auto overscroll-contain"
        onScroll={readProgress ? (e) => { const el = e.currentTarget; const max = el.scrollHeight - el.clientHeight; setPct(max > 0 ? Math.round((el.scrollTop / max) * 100) : 0); } : undefined}
      >{children}</div>
      {footer}
    </UiDrawerContent>
  );
}

export { Drawer, DrawerTrigger, DrawerClose, DrawerTitle, DrawerContent };
