"use client";
import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { AnimatePresence, motion } from "motion/react";
import { ArrowLeft, Check, Loader2, Sparkles, Zap, Code2, ShieldCheck } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Progress } from "@/components/ui/progress";
import { Segmented } from "@/components/ui/segmented";
import { Cell, Section } from "@/components/ui/cell";
import { AppShell } from "@/components/app-shell";
import { MainAction } from "@/components/main-action";
import { useTelegram } from "@/components/telegram-provider";
import { useBackButton } from "@/hooks/use-telegram-buttons";
import { Chip } from "./choice";
import { GOALS, LANGUAGES, LEVELS, ROLES, STACK, TONES } from "@/lib/onboarding-data";
import { haptic } from "@/lib/haptics";
import { api } from "@/lib/api";
import { emptyProfile, useApp, type Profile } from "@/store/app-store";

const LAST = 5; // 0 welcome · 1 about · 2 stack · 3 level+goals · 4 prefs · 5 setup
const toggle = (arr: string[], v: string) => (arr.includes(v) ? arr.filter((x) => x !== v) : [...arr, v]);

function Heading({ title, sub }: { title: string; sub: string }) {
  return (
    <div className="mb-6 space-y-1.5 px-1">
      <h1 className="text-balance text-[28px] font-bold leading-[1.15] tracking-tight">{title}</h1>
      <p className="text-[15px] leading-snug text-muted-foreground">{sub}</p>
    </div>
  );
}

export function Onboarding() {
  const router = useRouter();
  const { user } = useTelegram();
  const complete = useApp((s) => s.completeOnboarding);
  const [step, setStep] = useState(0);
  const [dir, setDir] = useState(1);
  const [draft, setDraft] = useState<Partial<Profile>>({});
  const set = (patch: Partial<Profile>) => setDraft((x) => ({ ...x, ...patch }));

  // Defaults come from the Telegram profile; user edits (draft) win.
  const tgLang = ["uz", "ru", "en"].includes(user?.language_code ?? "") ? user!.language_code! : emptyProfile.language;
  const p: Profile = { ...emptyProfile, name: user?.first_name ?? "", language: tgLang, ...draft };

  const canNext =
    step === 1 ? p.name.trim().length > 1 && !!p.role :
    step === 2 ? p.stack.length > 0 :
    step === 3 ? p.goals.length > 0 : true;

  const go = (d: number) => { setDir(d); setStep((s) => Math.min(LAST, Math.max(0, s + d))); };
  const back = step > 0 && step < LAST ? () => go(-1) : null;
  const nativeBack = useBackButton(back);

  const ctaText = step === 0 ? "Boshlash" : step === 4 ? "Yakunlash" : "Davom etish";

  return (
    <AppShell>
      <header className="flex h-14 shrink-0 items-center gap-2 px-3">
        {!nativeBack && (
          <Button variant="ghost" size="icon" aria-label="Orqaga" onClick={() => go(-1)} className={back ? "" : "pointer-events-none opacity-0"}>
            <ArrowLeft />
          </Button>
        )}
        {step > 0 && step < LAST ? (
          <div className="flex flex-1 items-center gap-1.5 px-2">
            {[1, 2, 3, 4].map((i) => (
              <span key={i} className="h-1 flex-1 overflow-hidden rounded-full bg-primary/15">
                <motion.span className="block h-full rounded-full bg-primary" initial={false} animate={{ width: i <= step ? "100%" : "0%" }} transition={{ duration: 0.4, ease: [0.22, 1, 0.36, 1] }} />
              </span>
            ))}
          </div>
        ) : <div className="flex-1" />}
        {step > 0 && step < LAST && (
          <button onClick={() => { haptic.impact("light"); setDir(1); setStep(LAST); }} className="px-2 text-[15px] font-medium text-primary">
            O&apos;tkazish
          </button>
        )}
      </header>

      <div className="relative flex-1 overflow-y-auto overscroll-contain px-4 pb-6">
        <AnimatePresence mode="wait" custom={dir}>
          <motion.div
            key={step}
            initial={{ opacity: 0, x: dir * 32 }}
            animate={{ opacity: 1, x: 0 }}
            exit={{ opacity: 0, x: dir * -32 }}
            transition={{ duration: 0.25, ease: [0.22, 1, 0.36, 1] }}
          >
            {step === 0 && <Welcome />}

            {step === 1 && (
              <div>
                <Heading title="O'zingiz haqingizda" sub="Ismingiz va asosiy yo'nalishingiz." />
                <div className="space-y-5">
                  <Section title="Ism">
                    <div className="p-1.5">
                      <Input autoFocus aria-label="Ism" placeholder="Masalan, Ulugbek" value={p.name} onChange={(e) => set({ name: e.target.value })} className="h-11 ring-0 focus-visible:ring-0" />
                    </div>
                  </Section>
                  <Section title="Yo'nalish">
                    {ROLES.map((r) => (
                      <Cell key={r.id} icon={r.icon && <r.icon className="size-5" />} title={r.label} subtitle={r.description} selectable selected={p.role === r.id} onClick={() => set({ role: r.id })} />
                    ))}
                  </Section>
                </div>
              </div>
            )}

            {step === 2 && (
              <div>
                <Heading title="Qaysi texnologiyalar?" sub="Bir nechtasini tanlang — javoblar shunga moslashadi." />
                <div className="flex flex-wrap gap-2">
                  {STACK.map((s) => <Chip key={s} label={s} selected={p.stack.includes(s)} onClick={() => set({ stack: toggle(p.stack, s) })} />)}
                </div>
                <p className="mt-5 px-1 text-[13px] text-muted-foreground">Tanlandi: <span className="font-semibold text-foreground">{p.stack.length}</span></p>
              </div>
            )}

            {step === 3 && (
              <div>
                <Heading title="Daraja va maqsadlar" sub="Bot sizga qanday yordam bersin?" />
                <div className="space-y-5">
                  <div>
                    <Segmented items={LEVELS} value={p.level} onChange={(level) => set({ level })} />
                    <p className="px-4 pt-1.5 text-[13px] text-muted-foreground">{LEVELS.find((l) => l.id === p.level)?.description}</p>
                  </div>
                  <Section title="Maqsadlar">
                    {GOALS.map((g) => (
                      <Cell key={g.id} icon={g.icon && <g.icon className="size-5" />} title={g.label} subtitle={g.description} selectable selected={p.goals.includes(g.id)} onClick={() => set({ goals: toggle(p.goals, g.id) })} />
                    ))}
                  </Section>
                </div>
              </div>
            )}

            {step === 4 && (
              <div>
                <Heading title="Javob uslubi" sub="Buni keyinroq sozlamalardan o'zgartirasiz." />
                <div className="space-y-5">
                  <Section title="Uslub">
                    {TONES.map((t) => <Cell key={t.id} title={t.label} subtitle={t.description} selectable selected={p.tone === t.id} onClick={() => set({ tone: t.id })} />)}
                  </Section>
                  <div>
                    <h2 className="px-4 pb-1.5 text-[13px] font-medium uppercase tracking-wide text-muted-foreground">Til</h2>
                    <Segmented items={LANGUAGES} value={p.language} onChange={(language) => set({ language })} />
                  </div>
                </div>
              </div>
            )}

            {step === LAST && <Finish profile={p} onDone={async () => { await api("/me", { method: "PUT", json: p }).catch(() => null); complete(p); router.replace("/feed"); }} />}
          </motion.div>
        </AnimatePresence>
      </div>

      {step < LAST && <MainAction text={ctaText} disabled={!canNext} onClick={() => go(1)} />}
    </AppShell>
  );
}

function Welcome() {
  return (
    <div className="flex flex-col items-center pt-6 text-center">
      <div className="relative mb-8">
        <motion.div aria-hidden animate={{ scale: [1, 1.25, 1], opacity: [0.5, 0.15, 0.5] }} transition={{ duration: 4, repeat: Infinity }} className="absolute inset-0 rounded-[2rem] bg-primary blur-2xl" />
        <motion.div animate={{ y: [0, -6, 0] }} transition={{ duration: 3.5, repeat: Infinity, ease: "easeInOut" }} className="relative grid size-24 place-items-center rounded-[2rem] bg-gradient-to-br from-primary to-fuchsia-500 text-primary-foreground shadow-2xl">
          <Sparkles className="size-11" />
        </motion.div>
      </div>
      <h1 className="text-balance text-[30px] font-bold leading-[1.12] tracking-tight">Senior muhandis kabi o&apos;ylaydigan hamkor</h1>
      <p className="mt-3 max-w-[320px] text-[15px] leading-snug text-muted-foreground">4 ta qisqa savol — bir daqiqadan kam. Bot sizning stack, daraja va uslubingizga moslashadi.</p>
      <Section className="mt-8 w-full text-left">
        <Cell icon={<Code2 className="size-5" />} title="Stack'ingizga mos kod" subtitle="TypeScript, React, Expo va boshqalar" />
        <Cell icon={<Zap className="size-5" />} title="Debug va review" subtitle="Root-cause'ni topadi, kodni yaxshilaydi" />
        <Cell icon={<ShieldCheck className="size-5" />} title="Xavfsiz" subtitle="Telegram akkauntingiz orqali kirasiz" />
      </Section>
    </div>
  );
}

const TASKS = ["Profil saqlanmoqda", "Stack kontekstini yuklash", "Javob uslubi sozlanmoqda", "Workspace tayyorlanmoqda"];

function Finish({ profile, onDone }: { profile: Profile; onDone: () => void }) {
  const [done, setDone] = useState(0);
  const ready = done >= TASKS.length;

  useEffect(() => {
    if (ready) { haptic.notify("success"); const t = setTimeout(onDone, 900); return () => clearTimeout(t); }
    const t = setTimeout(() => { haptic.impact("soft"); setDone((d) => d + 1); }, 750);
    return () => clearTimeout(t);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [done]);

  return (
    <div className="flex flex-col items-center pt-10 text-center">
      <motion.div animate={ready ? { scale: [1, 1.18, 1] } : {}} className="mb-6 grid size-20 place-items-center rounded-[1.75rem] bg-gradient-to-br from-primary to-fuchsia-500 text-primary-foreground shadow-xl">
        {ready ? <Check className="size-10" strokeWidth={3} /> : <Loader2 className="size-9 animate-spin" />}
      </motion.div>
      <h1 className="text-[28px] font-bold tracking-tight">{ready ? `Tayyor, ${profile.name || "do'stim"}!` : "Sozlanmoqda..."}</h1>
      <p className="mt-1.5 text-[15px] text-muted-foreground">{ready ? "Workspace'ga o'tilmoqda." : "DevBot sizga moslashmoqda."}</p>
      <Progress value={(done / TASKS.length) * 100} className="mt-8 max-w-[260px]" />
      <Section className="mt-8 w-full text-left">
        {TASKS.map((t, i) => (
          <Cell
            key={t}
            title={t}
            className={i <= done ? "" : "opacity-40"}
            trailing={i < done ? <Check className="size-[18px] text-emerald-500" strokeWidth={3} /> : i === done ? <Loader2 className="size-[18px] animate-spin text-muted-foreground" /> : null}
          />
        ))}
      </Section>
    </div>
  );
}
