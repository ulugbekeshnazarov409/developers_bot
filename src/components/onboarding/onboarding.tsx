"use client";
import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { AnimatePresence, motion } from "motion/react";
import { ArrowLeft, ArrowRight, Check, Loader2, Sparkles } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Progress } from "@/components/ui/progress";
import { Logo } from "@/components/logo";
import { BrandPanel } from "./brand-panel";
import { Chip, OptionCard } from "./choice";
import { GOALS, LANGUAGES, LEVELS, ROLES, STACK, TONES } from "@/lib/onboarding-data";
import { emptyProfile, useApp, type Profile } from "@/store/app-store";

const TOTAL = 6; // 0 welcome · 1 about · 2 stack · 3 level+goals · 4 prefs · 5 setup

const toggle = (arr: string[], v: string) => (arr.includes(v) ? arr.filter((x) => x !== v) : [...arr, v]);

function Heading({ title, sub }: { title: string; sub: string }) {
  return (
    <div className="mb-8 space-y-2">
      <h1 className="text-balance text-3xl font-semibold tracking-tight sm:text-4xl">{title}</h1>
      <p className="text-[15px] text-muted-foreground">{sub}</p>
    </div>
  );
}

export function Onboarding() {
  const router = useRouter();
  const complete = useApp((s) => s.completeOnboarding);
  const [step, setStep] = useState(0);
  const [dir, setDir] = useState(1);
  const [p, setP] = useState<Profile>(emptyProfile);
  const set = (patch: Partial<Profile>) => setP((x) => ({ ...x, ...patch }));

  const canNext =
    step === 1 ? p.name.trim().length > 1 && !!p.role :
    step === 2 ? p.stack.length > 0 :
    step === 3 ? p.goals.length > 0 : true;

  const go = (d: number) => { setDir(d); setStep((s) => Math.min(TOTAL - 1, Math.max(0, s + d))); };

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Enter" && canNext && step < 5 && !(e.target instanceof HTMLButtonElement)) go(1);
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  });

  return (
    <div className="flex min-h-dvh">
      <BrandPanel profile={p} step={step} />

      <main className="relative flex flex-1 flex-col">
        <header className="flex items-center justify-between px-6 py-5 sm:px-10">
          <Logo className="lg:invisible" />
          {step > 0 && step < 5 && (
            <button onClick={() => go(5 - step)} className="text-sm text-muted-foreground transition-colors hover:text-foreground">
              O&apos;tkazib yuborish
            </button>
          )}
        </header>

        {step > 0 && step < 5 && (
          <div className="px-6 sm:px-10">
            <div className="mx-auto max-w-xl">
              <div className="mb-2 flex justify-between text-xs text-muted-foreground">
                <span>Qadam {step} / 4</span><span>{Math.round((step / 4) * 100)}%</span>
              </div>
              <Progress value={(step / 4) * 100} />
            </div>
          </div>
        )}

        <div className="flex flex-1 items-center justify-center px-6 py-8 sm:px-10">
          <div className="w-full max-w-xl">
            <AnimatePresence mode="wait" custom={dir}>
              <motion.div
                key={step}
                custom={dir}
                initial={{ opacity: 0, x: dir * 40, filter: "blur(6px)" }}
                animate={{ opacity: 1, x: 0, filter: "blur(0px)" }}
                exit={{ opacity: 0, x: dir * -40, filter: "blur(6px)" }}
                transition={{ duration: 0.28, ease: [0.22, 1, 0.36, 1] }}
              >
                {step === 0 && (
                  <div className="space-y-8">
                    <div className="inline-flex items-center gap-2 rounded-full border bg-card/70 px-3.5 py-1.5 text-xs font-medium text-muted-foreground backdrop-blur">
                      <Sparkles className="size-3.5 text-primary" /> AI developer assistant
                    </div>
                    <div className="space-y-4">
                      <h1 className="text-balance text-4xl font-semibold leading-[1.08] tracking-tight sm:text-5xl">
                        Xush kelibsiz!<br />Keling, <span className="bg-gradient-to-r from-primary to-fuchsia-500 bg-clip-text text-transparent">DevBot</span>ni sizga moslaymiz
                      </h1>
                      <p className="max-w-md text-base leading-relaxed text-muted-foreground">
                        4 ta qisqa savol — 1 daqiqadan kam. Shundan so&apos;ng bot sizning stack, daraja va uslubingizga mos javob beradi.
                      </p>
                    </div>
                    <ul className="space-y-3 text-sm">
                      {["Stack'ingizga mos kod va misollar", "Darajangizga mos tushuntirish", "Debug, review va arxitektura yordamchisi"].map((t) => (
                        <li key={t} className="flex items-center gap-3">
                          <span className="grid size-5 place-items-center rounded-full bg-primary/15 text-primary"><Check className="size-3" strokeWidth={3} /></span>
                          {t}
                        </li>
                      ))}
                    </ul>
                  </div>
                )}

                {step === 1 && (
                  <div>
                    <Heading title="O'zingiz haqingizda" sub="Ismingiz va asosiy yo'nalishingizni tanlang." />
                    <div className="space-y-6">
                      <div className="space-y-2">
                        <label htmlFor="name" className="text-sm font-medium">Ismingiz</label>
                        <Input id="name" autoFocus placeholder="Masalan, Ulugbek" value={p.name} onChange={(e) => set({ name: e.target.value })} />
                      </div>
                      <div className="space-y-2">
                        <span className="text-sm font-medium">Yo&apos;nalish</span>
                        <div className="grid gap-3 sm:grid-cols-2">
                          {ROLES.map((r) => <OptionCard key={r.id} option={r} selected={p.role === r.id} onClick={() => set({ role: r.id })} />)}
                        </div>
                      </div>
                    </div>
                  </div>
                )}

                {step === 2 && (
                  <div>
                    <Heading title="Qaysi texnologiyalar bilan ishlaysiz?" sub="Bir nechtasini tanlang — javoblar shunga moslashadi." />
                    <div className="flex flex-wrap gap-2.5">
                      {STACK.map((s) => <Chip key={s} label={s} selected={p.stack.includes(s)} onClick={() => set({ stack: toggle(p.stack, s) })} />)}
                    </div>
                    <p className="mt-5 text-sm text-muted-foreground">Tanlandi: <span className="font-medium text-foreground">{p.stack.length}</span></p>
                  </div>
                )}

                {step === 3 && (
                  <div>
                    <Heading title="Daraja va maqsadlar" sub="Bot sizga qanday yordam bersin?" />
                    <div className="space-y-6">
                      <div className="grid grid-cols-3 gap-2 rounded-2xl border bg-card/60 p-1.5">
                        {LEVELS.map((l) => (
                          <button
                            key={l.id}
                            onClick={() => set({ level: l.id })}
                            className={`rounded-xl px-3 py-2.5 text-sm font-medium transition-all ${p.level === l.id ? "bg-primary text-primary-foreground shadow-md" : "text-muted-foreground hover:text-foreground"}`}
                          >
                            {l.label}
                          </button>
                        ))}
                      </div>
                      <p className="-mt-3 text-xs text-muted-foreground">{LEVELS.find((l) => l.id === p.level)?.description}</p>
                      <div className="grid gap-3 sm:grid-cols-2">
                        {GOALS.map((g) => <OptionCard key={g.id} option={g} selected={p.goals.includes(g.id)} onClick={() => set({ goals: toggle(p.goals, g.id) })} />)}
                      </div>
                    </div>
                  </div>
                )}

                {step === 4 && (
                  <div>
                    <Heading title="Javob uslubi" sub="Bot qanday gaplashsin? Buni keyinroq o'zgartirishingiz mumkin." />
                    <div className="space-y-6">
                      <div className="space-y-3">
                        {TONES.map((t) => <OptionCard key={t.id} option={t} selected={p.tone === t.id} onClick={() => set({ tone: t.id })} />)}
                      </div>
                      <div className="space-y-2">
                        <span className="text-sm font-medium">Til</span>
                        <div className="flex gap-2.5">
                          {LANGUAGES.map((l) => <Chip key={l.id} label={l.label} selected={p.language === l.id} onClick={() => set({ language: l.id })} />)}
                        </div>
                      </div>
                    </div>
                  </div>
                )}

                {step === 5 && <Finish profile={p} onDone={() => { complete(p); router.replace("/chat"); }} />}
              </motion.div>
            </AnimatePresence>
          </div>
        </div>

        {step < 5 && (
          <footer className="border-t bg-background/70 px-6 py-4 backdrop-blur sm:px-10">
            <div className="mx-auto flex max-w-xl items-center justify-between">
              <Button variant="ghost" onClick={() => go(-1)} className={step === 0 ? "invisible" : ""}>
                <ArrowLeft /> Orqaga
              </Button>
              <Button size="lg" disabled={!canNext} onClick={() => go(1)}>
                {step === 0 ? "Boshlash" : step === 4 ? "Yakunlash" : "Davom etish"} <ArrowRight />
              </Button>
            </div>
          </footer>
        )}
      </main>
    </div>
  );
}

const TASKS = ["Profil saqlanmoqda", "Stack kontekstini yuklash", "Javob uslubi sozlanmoqda", "Workspace tayyorlanmoqda"];

function Finish({ profile, onDone }: { profile: Profile; onDone: () => void }) {
  const [done, setDone] = useState(0);
  useEffect(() => {
    if (done >= TASKS.length) { const t = setTimeout(onDone, 900); return () => clearTimeout(t); }
    const t = setTimeout(() => setDone((d) => d + 1), 750);
    return () => clearTimeout(t);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [done]);

  const ready = done >= TASKS.length;
  return (
    <div className="space-y-8 text-center sm:text-left">
      <motion.div
        animate={ready ? { scale: [1, 1.15, 1] } : {}}
        className="mx-auto grid size-16 place-items-center rounded-2xl bg-gradient-to-br from-primary to-fuchsia-500 text-primary-foreground shadow-xl shadow-primary/40 sm:mx-0"
      >
        {ready ? <Check className="size-8" strokeWidth={3} /> : <Loader2 className="size-7 animate-spin" />}
      </motion.div>
      <div className="space-y-2">
        <h1 className="text-3xl font-semibold tracking-tight sm:text-4xl">{ready ? `Tayyor, ${profile.name || "do'stim"}!` : "Sozlanmoqda..."}</h1>
        <p className="text-muted-foreground">{ready ? "Workspace'ga o'tilmoqda." : "DevBot sizga moslashmoqda."}</p>
      </div>
      <ul className="space-y-3">
        {TASKS.map((t, i) => (
          <li key={t} className={`flex items-center gap-3 text-sm transition-opacity ${i <= done ? "opacity-100" : "opacity-30"}`}>
            <span className={`grid size-5 place-items-center rounded-full ${i < done ? "bg-emerald-500 text-white" : "border"}`}>
              {i < done ? <Check className="size-3" strokeWidth={3} /> : i === done ? <Loader2 className="size-3 animate-spin" /> : null}
            </span>
            {t}
          </li>
        ))}
      </ul>
    </div>
  );
}
