"use client";
import { motion } from "motion/react";

/** One easing curve for the whole app: quick out, long soft settle (iOS-like). */
export const EASE = [0.22, 1, 0.36, 1] as const;

/**
 * Soft entrance for list items: fades up 12px, staggered by `index` (capped so long lists never wait).
 * Respects the app's motion preference through the root MotionConfig.
 */
export function Reveal({ index = 0, children, className }: { index?: number; children: React.ReactNode; className?: string }) {
  return (
    <motion.div className={className} initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.42, ease: EASE, delay: Math.min(index, 8) * 0.045 }}>
      {children}
    </motion.div>
  );
}
