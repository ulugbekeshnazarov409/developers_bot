"use client";
import { motion } from "motion/react";

/**
 * Re-mounts on every navigation inside (app). Opacity only: animating blur/transform on a full-screen
 * layer janks on mid-range phones, and the tab bar must feel instant.
 */
export default function Template({ children }: { children: React.ReactNode }) {
  return (
    <motion.div className="flex min-h-0 flex-1 flex-col" initial={{ opacity: 0.4 }} animate={{ opacity: 1 }} transition={{ duration: 0.12, ease: "easeOut" }}>
      {children}
    </motion.div>
  );
}
