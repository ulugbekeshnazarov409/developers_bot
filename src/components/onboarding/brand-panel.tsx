"use client";
import { motion } from "motion/react";
import { Logo } from "@/components/logo";
import { Sparkles } from "lucide-react";
import type { Profile } from "@/store/app-store";

const LINES = [
  { c: "text-fuchsia-400", t: "const bot = await devbot.connect({" },
  { c: "text-sky-400", t: "  stack: profile.stack," },
  { c: "text-emerald-400", t: "  style: profile.tone," },
  { c: "text-amber-300", t: "});" },
];

export function BrandPanel({ profile, step }: { profile: Profile; step: number }) {
  return (
    <aside className="relative hidden overflow-hidden border-r bg-sidebar lg:flex lg:w-[44%] lg:flex-col lg:justify-between lg:p-12">
      <div className="bg-grid pointer-events-none absolute inset-0" />
      <motion.div
        aria-hidden
        animate={{ x: [0, 40, -20, 0], y: [0, -30, 30, 0] }}
        transition={{ duration: 18, repeat: Infinity, ease: "easeInOut" }}
        className="pointer-events-none absolute -left-24 top-1/3 size-[420px] rounded-full bg-primary/25 blur-[110px]"
      />
      <motion.div
        aria-hidden
        animate={{ x: [0, -50, 20, 0], y: [0, 40, -20, 0] }}
        transition={{ duration: 22, repeat: Infinity, ease: "easeInOut" }}
        className="pointer-events-none absolute -right-24 bottom-0 size-[380px] rounded-full bg-fuchsia-500/20 blur-[110px]"
      />

      <Logo className="relative" />

      <div className="relative space-y-8">
        <div className="space-y-4">
          <h2 className="text-balance text-4xl font-semibold leading-[1.1] tracking-tight xl:text-5xl">
            Senior muhandis kabi o&apos;ylaydigan <span className="bg-gradient-to-r from-primary to-fuchsia-500 bg-clip-text text-transparent">AI hamkor</span>
          </h2>
          <p className="max-w-md text-[15px] leading-relaxed text-muted-foreground">
            Kodingizni tushunadi, arxitekturangizga mos javob beradi va sizning uslubingizga moslashadi.
          </p>
        </div>

        <div className="overflow-hidden rounded-2xl border bg-card/70 shadow-2xl backdrop-blur">
          <div className="flex items-center gap-1.5 border-b px-4 py-3">
            <span className="size-2.5 rounded-full bg-red-400/80" />
            <span className="size-2.5 rounded-full bg-amber-400/80" />
            <span className="size-2.5 rounded-full bg-emerald-400/80" />
            <span className="ml-3 font-mono text-xs text-muted-foreground">devbot.config.ts</span>
          </div>
          <div className="space-y-1 p-5 font-mono text-[13px] leading-relaxed">
            {LINES.map((l, i) => (
              <motion.div
                key={i}
                initial={{ opacity: 0, x: -8 }}
                animate={{ opacity: 1, x: 0 }}
                transition={{ delay: 0.4 + i * 0.15 }}
                className={`${l.c} whitespace-pre`}
              >
                {l.t}
              </motion.div>
            ))}
            <div className="mt-3 flex flex-wrap items-center gap-2 border-t pt-3 font-sans">
              <Sparkles className="size-3.5 text-primary" />
              <span className="text-xs text-muted-foreground">{profile.name ? `Salom, ${profile.name}` : "Profil sozlanmoqda"}</span>
              {profile.stack.slice(0, 4).map((s) => (
                <motion.span key={s} layout initial={{ scale: 0.7, opacity: 0 }} animate={{ scale: 1, opacity: 1 }} className="rounded-md bg-primary/15 px-2 py-0.5 text-[11px] font-medium text-primary">
                  {s}
                </motion.span>
              ))}
            </div>
          </div>
        </div>
      </div>

      <div className="relative flex items-center gap-1.5">
        {Array.from({ length: 6 }).map((_, i) => (
          <span key={i} className={`h-1 rounded-full transition-all duration-500 ${i <= step ? "w-8 bg-primary" : "w-4 bg-border"}`} />
        ))}
      </div>
    </aside>
  );
}
