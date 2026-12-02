"use client";
import { useCallback, useEffect, useRef, useState, useSyncExternalStore } from "react";
import { useRouter } from "next/navigation";
import { AnimatePresence, MotionConfig, motion } from "motion/react";
import { toast } from "sonner";
import { ArrowLeft } from "lucide-react";
import { Button } from "@/components/ui/button";
import { AppShell } from "@/components/app-shell";
import { MainAction } from "@/components/main-action";
import { useTelegram } from "@/components/telegram-provider";
import { useBackButton } from "@/hooks/use-telegram-buttons";
import { useT } from "@/i18n";
import { haptic } from "@/lib/haptics";
import { api } from "@/lib/api";
import type { Me } from "@/lib/types";
import { emptyProfile, useApp, type Profile } from "@/store/app-store";
import { useOnboarding } from "@/store/onboarding-store";
import { StepProgress } from "./step-progress";
import { StepWelcome } from "./step-welcome";
import { StepAbout } from "./step-about";
import { StepTech } from "./step-tech";
import { StepExperience } from "./step-experience";
import { StepPrepare } from "./step-prepare";

const PREPARE = 4; // 0 welcome · 1 about · 2 technologies · 3 experience & goals · 4 preparing
const STEPS = 4; // progress segments (steps 1–4)
const SKIPPABLE = new Set([2, 3]);

/** Fields persisted to the server at the end of each step so progress survives a new device, not just this WebView. */
const checkpoint = (step: number, d: ReturnType<typeof useOnboarding.getState>["draft"], language: string): Record<string, unknown> =>
  step === 1 ? { name: d.name.trim(), role: d.directions[0], directions: d.directions, headline: d.headline.trim(), language, onboardingStep: 2 }
  : step === 2 ? { stack: d.stack, onboardingStep: 3 }
  : step === 3 ? { level: d.level, goals: d.goals, onboardingStep: 4 }
  : {};

export function Onboarding() {
  const router = useRouter();
  const { user } = useTelegram();
  const { t, lang } = useT();
  const complete = useApp((s) => s.completeOnboarding);
  const tone = useApp((s) => s.profile.tone);
  const { step, draft, patch, setStep, seed, clear } = useOnboarding();
  const hydrated = useSyncExternalStore((cb) => useOnboarding.persist.onFinishHydration(cb), () => useOnboarding.persist.hasHydrated(), () => false);

  const [dir, setDir] = useState(1);
  const [photo, setPhoto] = useState<string | null>(user?.photo_url ?? null);
  const [prep, setPrep] = useState({ allDone: false, busy: false });
  const [finishing, setFinishing] = useState(false);
  const lock = useRef(false);
  const finishLock = useRef(false);

  // Resume: server-side progress fills in only when this device has none (new phone / cleared storage).
  useEffect(() => {
    if (!hydrated) return;
    let live = true;
    api<Me>("/me")
      .then((me) => {
        if (!live) return;
        setPhoto(me.photoUrl ?? user?.photo_url ?? null);
        const fallbackName = [user?.first_name, user?.last_name].filter(Boolean).join(" ");
        if (me.onboardingStep > 0) {
          seed(Math.min(me.onboardingStep, PREPARE), { name: me.name, directions: me.directions.length ? me.directions : me.role ? [me.role] : [], headline: me.headline, stack: me.stack, level: me.level, goals: me.goals });
        } else if (!useOnboarding.getState().draft.name) {
          patch({ name: fallbackName });
        }
      })
      .catch(() => { if (live && !useOnboarding.getState().draft.name) patch({ name: [user?.first_name, user?.last_name].filter(Boolean).join(" ") }); });
    return () => { live = false; };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [hydrated]);

  const valid = step === 1 ? draft.name.trim().length >= 2 && draft.directions.length > 0 : step === 3 ? !!draft.level : true;
  const blocking = step === PREPARE && prep.busy;

  const go = useCallback((next: number) => {
    setDir(next > step ? 1 : -1);
    setStep(Math.min(PREPARE, Math.max(0, next)));
  }, [step, setStep]);

  const advance = (skipped = false) => {
    if (lock.current || (!skipped && !valid)) return; // prevent double taps from skipping a step
    lock.current = true;
    setTimeout(() => { lock.current = false; }, 400);
    haptic.impact("light");
    if (!skipped) void api("/me", { method: "PATCH", json: checkpoint(step, draft, lang) }).catch(() => null); // local draft is the source of truth until the final save
    else void api("/me", { method: "PATCH", json: { onboardingStep: step + 1 } }).catch(() => null);
    go(step + 1);
  };

  const back = step > 0 && !blocking ? () => go(step - 1) : null;
  const nativeBack = useBackButton(back);

  const profile: Profile = { ...emptyProfile, ...draft, role: draft.directions[0] ?? "", tone, language: lang };

  const finish = async () => {
    if (finishLock.current) return;
    finishLock.current = true; setFinishing(true);
    try {
      await api("/me", { method: "PUT", json: { name: profile.name.trim(), role: profile.role, directions: profile.directions, headline: profile.headline.trim(), level: profile.level, tone: profile.tone, language: profile.language, stack: profile.stack, goals: profile.goals, onboardingStep: PREPARE, onboarded: true } });
      haptic.notify("success");
      complete(profile);
      clear();
      router.replace("/home");
    } catch {
      haptic.notify("error");
      toast.error(t("ob.p.failed"));
      finishLock.current = false; setFinishing(false);
    }
  };

  const onPrepareState = useCallback((s: { allDone: boolean; busy: boolean }) => setPrep((p) => (p.allDone === s.allDone && p.busy === s.busy ? p : s)), []);

  const cta = step === 0 ? t("ob.start") : step === PREPARE ? t("ob.open") : t("ob.next");
  const ctaDisabled = step === PREPARE ? !prep.allDone : !valid;
  const ctaAction = step === PREPARE ? finish : () => advance();

  if (!hydrated) return <AppShell className="ob-theme dark" aria-busy="true" />;

  return (
    <AppShell className="ob-theme dark">
      <MotionConfig reducedMotion="user">
        <div className="mx-auto flex h-full w-full min-w-0 max-w-xl flex-col">
          <header className="flex h-14 shrink-0 items-center gap-1 px-2">
            {!nativeBack && (
              <Button variant="ghost" size="icon" aria-label={t("ob.back")} disabled={!back} onClick={() => back?.()} className={back ? "" : "pointer-events-none opacity-0"}>
                <ArrowLeft />
              </Button>
            )}
            {step > 0 ? <StepProgress step={step} total={STEPS} label={t("ob.step", { n: step, total: STEPS })} /> : <div className="flex-1" />}
            {SKIPPABLE.has(step) ? (
              <Button variant="ghost" size="sm" className="text-text-2" onClick={() => advance(true)}>{t("ob.skip")}</Button>
            ) : step > 0 ? <span aria-hidden className="w-14" /> : null}
          </header>

          <div className="relative min-h-0 flex-1 overflow-y-auto overscroll-contain px-4 pb-6 [scrollbar-width:none]">
            <AnimatePresence mode="wait" initial={false} custom={dir}>
              <motion.div
                key={step}
                initial={{ opacity: 0, x: dir * 24 }}
                animate={{ opacity: 1, x: 0 }}
                exit={{ opacity: 0, x: dir * -24 }}
                transition={{ duration: 0.2, ease: [0.22, 1, 0.36, 1] }}
              >
                {step === 0 && <StepWelcome />}
                {step === 1 && <StepAbout draft={draft} photoUrl={photo} onChange={patch} />}
                {step === 2 && <StepTech stack={draft.stack} onChange={(stack) => patch({ stack })} />}
                {step === 3 && <StepExperience draft={draft} onChange={patch} />}
                {step === PREPARE && <StepPrepare profile={profile} onState={onPrepareState} />}
              </motion.div>
            </AnimatePresence>
          </div>

          <MainAction text={cta} disabled={ctaDisabled} loading={finishing} onClick={ctaAction} />
        </div>
      </MotionConfig>
    </AppShell>
  );
}
