"use client";
import { useMemo } from "react";
import { motion } from "motion/react";

const COLORS = ["#3390ec", "#8774e1", "#f472b6", "#34d399", "#fbbf24", "#fb7185"];

/** One-shot confetti burst (pure motion, no canvas). Pieces are deterministic per `seed`. */
export function Confetti({ count = 36, seed = 1 }: { count?: number; seed?: number }) {
  const pieces = useMemo(() => {
    const r = (i: number, k: number) => { const x = Math.sin(seed * 12.9898 + i * 78.233 + k * 37.719) * 43758.5453; return x - Math.floor(x); };
    return Array.from({ length: count }, (_, i) => ({
      id: i, angle: r(i, 1) * Math.PI * 2, dist: 90 + r(i, 2) * 170, rot: r(i, 3) * 720 - 360,
      color: COLORS[i % COLORS.length], w: 6 + r(i, 4) * 6, h: 8 + r(i, 5) * 8, delay: r(i, 6) * 0.12,
    }));
  }, [count, seed]);

  return (
    <div aria-hidden className="pointer-events-none absolute inset-0 grid place-items-center overflow-visible">
      {pieces.map((p) => (
        <motion.span
          key={p.id}
          className="absolute rounded-[2px]"
          style={{ width: p.w, height: p.h, background: p.color }}
          initial={{ x: 0, y: 0, opacity: 1, rotate: 0, scale: 0.4 }}
          animate={{ x: Math.cos(p.angle) * p.dist, y: Math.sin(p.angle) * p.dist + 60, opacity: 0, rotate: p.rot, scale: 1 }}
          transition={{ duration: 1.2, delay: p.delay, ease: [0.16, 1, 0.3, 1] }}
        />
      ))}
    </div>
  );
}
