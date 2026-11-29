"use client";
import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { AnimatePresence, motion } from "motion/react";
import { ArrowLeft, Check, Loader2, Zap, Code2, ShieldCheck } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Progress } from "@/components/ui/progress";
import { Cell, Section } from "@/components/ui/cell";
import { AppShell } from "@/components/app-shell";
import { MainAction } from "@/components/main-action";
import { useTelegram } from "@/components/telegram-provider";
import { useBackButton } from "@/hooks/use-telegram-buttons";
import { Chip } from "./choice";
import { GOALS, LEVELS, ROLES, STACK } from "@/lib/onboarding-data";
import { LANGS, useT, type Key } from "@/i18n";
import { haptic } from "@/lib/haptics";
import { api } from "@/lib/api";
import { emptyProfile, useApp, type Profile } from "@/store/app-store";
import { TabsBar } from "@/components/ui/tabs";
import { Logo } from "@/components/logo";

const LAST = 4; // 0 welcome · 1 about · 2 stack · 3 level+goals · 4 setup
const toggle = (arr: string[], v: string) => (arr.includes(v) ? arr.filter((x) => x !== v) : [...arr, v]);

function Heading({ title, sub }: { title: string; sub: string }) {
  return (
    <div className="mb-6 space-y-1.5 px-1">
      <h1 className="text-balance text-[length:calc(1.75rem*var(--fs-scale))] font-bold leading-[1.15] tracking-tight">{title}</h1>
      <p className="text-[length:calc(0.9375rem*var(--fs-scale))] leading-snug text-muted-foreground">{sub}</p>
    </div>
  );
}

export function Onboarding() {
  const router = useRouter();
  const { user } = useTelegram();
  const { t, lang } = useT();
  const setLanguage = useApp((s) => s.setLanguage);
  const complete = useApp((s) => s.completeOnboarding);
  const opt = (kind: string, id: string, f: "l" | "d") => t(`${kind}.${id}.${f}` as Key);
  const [step, setStep] = useState(0);
  const [dir, setDir] = useState(1);
  const [draft, setDraft] = useState<Partial<Profile>>({});
  const set = (patch: Partial<Profile>) => setDraft((x) => ({ ...x, ...patch }));

  // Defaults come from the Telegram profile; user edits (draft) win. Language lives in the app store (drives the UI).
  const p: Profile = { ...emptyProfile, name: user?.first_name ?? "", ...draft, language: lang };

  const canNext =
    step === 1 ? p.name.trim().length > 1 && !!p.role :
    step === 2 ? p.stack.length > 0 :
    step === 3 ? p.goals.length > 0 : true;

  const go = (d: number) => { setDir(d); setStep((s) => Math.min(LAST, Math.max(0, s + d))); };
  const back = step > 0 && step < LAST ? () => go(-1) : null;
  const nativeBack = useBackButton(back);

  const ctaText = step === 0 ? t("ob.start") : step === 3 ? t("ob.finish") : t("ob.next");

  return (
    <AppShell>
      <div className="mx-auto flex h-full w-full min-w-0 max-w-xl flex-col">
      <header className="flex h-14 shrink-0 items-center gap-2 px-3">
        {!nativeBack && (
          <Button variant="ghost" size="icon" aria-label={t("ob.back")} onClick={() => go(-1)} className={back ? "" : "pointer-events-none opacity-0"}>
            <ArrowLeft />
          </Button>
        )}
        {step > 0 && step < LAST ? (
          <div className="flex flex-1 items-center gap-1.5 px-2">
            {[1, 2, 3].map((i) => (
              <span key={i} className="h-0.5 flex-1 overflow-hidden rounded-full bg-border">
                <motion.span className="block h-full rounded-full bg-foreground" initial={false} animate={{ width: i <= step ? "100%" : "0%" }} transition={{ duration: 0.4, ease: [0.22, 1, 0.36, 1] }} />
              </span>
            ))}
          </div>
        ) : <div className="flex-1" />}
        {step > 0 && step < LAST && (
          <button onClick={() => { haptic.impact("light"); setDir(1); setStep(LAST); }} className="px-2 text-[length:calc(0.875rem*var(--fs-scale))] font-medium text-text-2 hover:text-foreground">
            {t("ob.skip")}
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
            {step === 0 && <Welcome lang={lang} onLang={setLanguage} />}

            {step === 1 && (
              <div>
                <Heading title={t("ob.about.title")} sub={t("ob.about.sub")} />
                <div className="space-y-5">
                  <Section title={t("ob.name")}>
                    <div className="p-1.5">
                      <Input autoFocus aria-label={t("ob.name")} placeholder={t("ob.name.ph")} value={p.name} onChange={(e) => set({ name: e.target.value })} className="h-11 ring-0 focus-visible:ring-0" />
                    </div>
                  </Section>
                  <Section title={t("ob.role")}>
                    {ROLES.map((r) => (
                      <Cell key={r.id} icon={r.icon && <r.icon className="size-5" />} title={opt("role", r.id, "l")} subtitle={opt("role", r.id, "d")} selectable selected={p.role === r.id} onClick={() => set({ role: r.id })} />
                    ))}
                  </Section>
                </div>
              </div>
            )}

            {step === 2 && (
              <div>
                <Heading title={t("ob.stack.title")} sub={t("ob.stack.sub")} />
                <div className="flex flex-wrap gap-2">
                  {STACK.map((s) => <Chip key={s} label={s} selected={p.stack.includes(s)} onClick={() => set({ stack: toggle(p.stack, s) })} />)}
                </div>
                <p className="mt-5 px-1 text-[length:calc(0.8125rem*var(--fs-scale))] text-muted-foreground">{t("ob.selected")} <span className="font-semibold text-foreground">{p.stack.length}</span></p>
              </div>
            )}

            {step === 3 && (
              <div>
                <Heading title={t("ob.level.title")} sub={t("ob.level.sub")} />
                <div className="space-y-5">
                  <div>
                    <TabsBar layoutId="level-pill" items={LEVELS.map((l) => ({ id: l.id, label: opt("level", l.id, "l") }))} value={p.level} onChange={(level) => set({ level })} />
                    <p className="px-4 pt-1.5 text-[length:calc(0.8125rem*var(--fs-scale))] text-muted-foreground">{opt("level", p.level, "d")}</p>
                  </div>
                  <Section title={t("ob.goals")}>
                    {GOALS.map((g) => (
                      <Cell key={g.id} icon={g.icon && <g.icon className="size-5" />} title={opt("goal", g.id, "l")} subtitle={opt("goal", g.id, "d")} selectable selected={p.goals.includes(g.id)} onClick={() => set({ goals: toggle(p.goals, g.id) })} />
                    ))}
                  </Section>
                </div>
              </div>
            )}

            {step === LAST && <Finish profile={p} onDone={async () => { await api("/me", { method: "PUT", json: p }).catch(() => null); complete(p); router.replace("/home"); }} />}
          </motion.div>
        </AnimatePresence>
      </div>

      {step < LAST && <MainAction text={ctaText} disabled={!canNext} onClick={() => go(1)} />}
      </div>
    </AppShell>
  );
}

function Welcome({ lang, onLang }: { lang: string; onLang: (l: string) => void }) {
  const { t } = useT();
  const feats = [
    { icon: <Code2 className="size-[18px]" />, t: t("ob.welcome.f1.t"), s: t("ob.welcome.f1.s") },
    { icon: <Zap className="size-[18px]" />, t: t("ob.welcome.f2.t"), s: t("ob.welcome.f2.s") },
    { icon: <ShieldCheck className="size-[18px]" />, t: t("ob.welcome.f3.t"), s: t("ob.welcome.f3.s") },
  ];
  return (
    <div className="flex flex-col pt-2">
      <TabsBar layoutId="lang-pill" className="mb-10 w-full max-w-[300px] self-center" items={LANGS} value={lang} onChange={onLang} />
      <Logo className="mb-5" />
      <motion.h1 key={lang} initial={{ opacity: 0, y: 6 }} animate={{ opacity: 1, y: 0 }} className="t-display text-balance !text-[length:calc(1.875rem*var(--fs-scale)*var(--hs))] leading-[1.1]">{t("ob.welcome.title")}</motion.h1>
      <p className="mt-3 max-w-[34ch] text-[length:calc(0.9375rem*var(--fs-scale))] text-text-2">{t("ob.welcome.sub")}</p>
      <Section className="mt-8 w-full">
        {feats.map((f, i) => (
          <motion.div key={f.t} initial={{ opacity: 0, y: 6 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.1 + i * 0.06 }}>
            <Cell icon={f.icon} title={f.t} subtitle={f.s} />
          </motion.div>
        ))}
      </Section>
    </div>
  );
}

function Finish({ profile, onDone }: { profile: Profile; onDone: () => void }) {
  const { t } = useT();
  const tasks = [t("ob.task1"), t("ob.task2"), t("ob.task3"), t("ob.task4")];
  const [done, setDone] = useState(0);
  const ready = done >= tasks.length;

  useEffect(() => {
    if (ready) { haptic.notify("success"); const id = setTimeout(onDone, 1400); return () => clearTimeout(id); }
    const id = setTimeout(() => { haptic.impact("soft"); setDone((d) => d + 1); }, 750);
    return () => clearTimeout(id);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [done]);

  return (
    <div className="flex flex-col items-center pt-12 text-center">
      <div className="relative mb-6">
        <motion.div animate={ready ? { scale: [1, 1.12, 1] } : {}} transition={{ duration: 0.45 }} className="grid size-14 place-items-center rounded-lg bg-primary text-primary-foreground">
          {ready ? <Check className="size-7" strokeWidth={2.6} /> : <Loader2 className="size-6 animate-spin" />}
        </motion.div>
      </div>
      <h1 className="t-display">{ready ? t("ob.ready", { name: profile.name || "—" }) : t("ob.setting")}</h1>
      <p className="mt-1.5 text-[length:calc(0.9375rem*var(--fs-scale))] text-muted-foreground">{ready ? t("ob.moving") : t("ob.adapting")}</p>
      <Progress value={(done / tasks.length) * 100} className="mt-8 max-w-[260px]" />
      <Section className="mt-8 w-full text-left">
        {tasks.map((label, i) => (
          <Cell
            key={label}
            title={label}
            className={i <= done ? "" : "opacity-40"}
            trailing={i < done ? <motion.span initial={{ scale: 0 }} animate={{ scale: 1 }} transition={{ type: "spring", stiffness: 500, damping: 15 }}><Check className="size-[18px] text-success" strokeWidth={3} /></motion.span> : i === done ? <Loader2 className="size-[18px] animate-spin text-muted-foreground" /> : null}
          />
        ))}
      </Section>
    </div>
  );
}
