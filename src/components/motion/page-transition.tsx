"use client";
import { motion } from "motion/react";
import { usePathname } from "next/navigation";
import { EASE } from "./reveal";

/** Every route change fades/slides the new screen in. Motion leaves `transform: none` at rest, so fixed overlays inside stay viewport-anchored. */
export function PageTransition({ children }: { children: React.ReactNode }) {
  const path = usePathname();
  return (
    <motion.div key={path} className="flex min-h-0 flex-1 flex-col" initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.34, ease: EASE }}>
      {children}
    </motion.div>
  );
}
