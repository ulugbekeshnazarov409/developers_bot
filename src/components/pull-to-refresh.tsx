"use client";
import { useRef, useState } from "react";
import { animate, motion, useMotionValue, useTransform } from "motion/react";
import { ArrowDown } from "@/components/icons";
import { Spinner } from "@/components/ui/spinner";
import { haptic } from "@/lib/haptics";
import { useT } from "@/i18n";

const THRESHOLD = 72;

/** Scroll container with iOS-style pull-to-refresh (touch + framer-motion spring release). */
export function PullToRefresh({ onRefresh, children, className }: { onRefresh: () => Promise<unknown>; children: React.ReactNode; className?: string }) {
  const { t } = useT();
  const ref = useRef<HTMLDivElement>(null);
  const start = useRef<number | null>(null);
  const armed = useRef(false);
  const y = useMotionValue(0);
  const rotate = useTransform(y, [0, THRESHOLD], [0, 180]);
  const opacity = useTransform(y, [0, 24, THRESHOLD], [0, 0.6, 1]);
  const [state, setState] = useState<"idle" | "ready" | "loading">("idle");

  const onTouchStart = (e: React.TouchEvent) => { start.current = ref.current && ref.current.scrollTop <= 0 && state !== "loading" ? e.touches[0].clientY : null; armed.current = false; };
  const onTouchMove = (e: React.TouchEvent) => {
    if (start.current === null) return;
    const dy = e.touches[0].clientY - start.current;
    if (dy <= 0) { y.set(0); return; }
    y.set(Math.min(dy * 0.5, THRESHOLD * 1.5)); // rubber-band
    const ready = y.get() >= THRESHOLD;
    if (ready !== armed.current) { armed.current = ready; haptic.impact("light"); setState(ready ? "ready" : "idle"); }
  };
  const onTouchEnd = async () => {
    if (start.current === null) return;
    start.current = null;
    if (armed.current) {
      setState("loading");
      animate(y, THRESHOLD * 0.7, { type: "spring", stiffness: 400, damping: 30 });
      await onRefresh().catch(() => null);
      haptic.notify("success");
    }
    armed.current = false;
    setState("idle");
    animate(y, 0, { type: "spring", stiffness: 400, damping: 32 });
  };

  return (
    <div ref={ref} onTouchStart={onTouchStart} onTouchMove={onTouchMove} onTouchEnd={onTouchEnd} className={className}>
      <motion.div style={{ height: y, opacity }} className="flex items-end justify-center overflow-hidden text-[length:calc(0.8125rem*var(--fs-scale))] text-subtle">
        <span className="flex items-center gap-2 pb-2">
          {state === "loading" ? <Spinner /> : <motion.span style={{ rotate }}><ArrowDown className="size-4" /></motion.span>}
          {state === "loading" ? t("feed.refreshing") : state === "ready" ? t("feed.release") : t("feed.pull")}
        </span>
      </motion.div>
      {children}
    </div>
  );
}
