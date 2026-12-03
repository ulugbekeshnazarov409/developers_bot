"use client";
import { useEffect, useState } from "react";
import { AnimatePresence, motion } from "motion/react";
import { toast } from "sonner";
import { Check, Monitor, Moon, Sun } from "@/components/icons";
import { Drawer, DrawerContent, DrawerTitle } from "@/components/kit/drawer";
import { Slider } from "@/components/kit/slider";
import { EASE } from "@/components/motion/reveal";
import { RadiusControl } from "@/components/settings/appearance-section";
import { Button } from "@/components/ui/button";
import { useT, type Key } from "@/i18n";
import { loadFont } from "@/lib/font-loader";
import { haptic } from "@/lib/haptics";
import type { Prefs } from "@/lib/prefs-schema";
import { transitionTheme } from "@/lib/theme";
import { cn } from "@/lib/utils";
import { usePrefs } from "@/store/prefs-store";

const STEPS = ["theme", "radius", "font"] as const;
const FONT_CHOICES = ["geist", "google-sans", "inter", "onest", "nunito", "comic-relief", "caveat", "lora", "lobster", "system"] as const;
const FONT_LABEL: Record<string, string> = { geist: "Geist", "google-sans": "Google Sans", inter: "Inter", onest: "Onest", nunito: "Nunito", "comic-relief": "Comic Relief", caveat: "Caveat", lora: "Lora", lobster: "Lobster", system: "System" };

/** Tiny phone mock painted in the given scheme — shows what each theme looks like before you pick it. */
function ThemeMock({ dark, split }: { dark?: boolean; split?: boolean }) {
  const pane = (d: boolean) => (
    <div className={cn("flex h-full flex-1 flex-col gap-1.5 p-2", d ? "bg-[#0b0b0f]" : "bg-[#f4f4f6]")}>
      <div className={cn("h-2 w-1/2 rounded-pill", d ? "bg-white/25" : "bg-black/15")} />
      <div className={cn("flex-1 rounded-md p-1.5", d ? "bg-[#1a1a22]" : "bg-white shadow-sm")}>
        <div className="mb-1 flex items-center gap-1"><span className="size-2.5 rounded-full bg-primary/70" /><span className={cn("h-1.5 w-8 rounded-full", d ? "bg-white/30" : "bg-black/20")} /></div>
        <div className={cn("mb-1 h-1.5 w-full rounded-pill", d ? "bg-white/15" : "bg-black/10")} />
        <div className={cn("h-1.5 w-2/3 rounded-pill", d ? "bg-white/15" : "bg-black/10")} />
      </div>
      <div className="h-2.5 w-2/3 self-center rounded-full bg-primary/70" />
    </div>
  );
  return <div className="flex h-28 w-full overflow-hidden rounded-xl border border-border">{split ? <>{pane(false)}{pane(true)}</> : pane(!!dark)}</div>;
}

function ThemeStep() {
  const { t } = useT();
  const theme = usePrefs((s) => s.theme);
  const set = usePrefs.getState().set;
  const opts: { id: Prefs["theme"]; key: Key; icon: React.ReactNode; mock: React.ReactNode }[] = [
    { id: "light", key: "ap.theme.light", icon: <Sun className="size-4" />, mock: <ThemeMock /> },
    { id: "dark", key: "ap.theme.dark", icon: <Moon className="size-4" />, mock: <ThemeMock dark /> },
    { id: "system", key: "ap.theme.system", icon: <Monitor className="size-4" />, mock: <ThemeMock split /> },
  ];
  return (
    <div role="radiogroup" aria-label={t("ap.theme")} className="grid grid-cols-3 gap-2.5">
      {opts.map((o) => {
        const on = theme === o.id;
        return (
          <button key={o.id} type="button" role="radio" aria-checked={on} onClick={() => { haptic.selection(); transitionTheme(() => set({ theme: o.id })); }}
            className={cn("relative flex flex-col gap-2 rounded-2xl border-2 p-2 text-left outline-none transition-colors focus-visible:ring-2 focus-visible:ring-ring", on ? "border-primary bg-primary/5" : "border-transparent bg-secondary/60")}>
            {o.mock}
            <span className="flex items-center gap-1.5 px-0.5 text-[length:calc(0.8125rem*var(--fs-scale))] font-semibold">{o.icon}{t(o.key)}</span>
            {on && <motion.span layoutId="tour-theme-check" className="absolute right-3 top-3 grid size-5 place-items-center rounded-pill bg-primary text-primary-foreground"><Check className="size-3" /></motion.span>}
          </button>
        );
      })}
    </div>
  );
}

function FontStep() {
  const { t } = useT();
  const type = usePrefs((s) => s.type);
  const setType = usePrefs.getState().setType;
  const [families, setFamilies] = useState<Record<string, string>>({});
  useEffect(() => {
    let live = true;
    FONT_CHOICES.forEach((id) => loadFont(id).then((fam) => live && setFamilies((f) => ({ ...f, [id]: fam }))).catch(() => null));
    return () => { live = false; };
  }, []);
  return (
    <div className="space-y-4">
      <div role="radiogroup" aria-label={t("tour.font")} className="grid grid-cols-2 gap-2">
        {FONT_CHOICES.map((id) => {
          const on = type.ui === id;
          return (
            <button key={id} type="button" role="radio" aria-checked={on}
              onClick={() => { haptic.selection(); setType({ ui: id, body: id, heading: id }); }}
              className={cn("rounded-2xl border-2 px-3.5 py-3 text-left outline-none transition-colors focus-visible:ring-2 focus-visible:ring-ring", on ? "border-primary bg-primary/5" : "border-transparent bg-secondary/60")}
              style={{ fontFamily: families[id] }}>
              <span className="block text-[1.375rem] font-semibold leading-none">Aa</span>
              <span className="mt-1.5 block truncate text-[0.8125rem] text-muted-foreground">{FONT_LABEL[id]}</span>
            </button>
          );
        })}
      </div>
      <Slider label={t("ty.size")} value={type.baseSize} min={13} max={20} step={0.5} onValueChange={(v) => setType({ baseSize: v })} format={(v) => `${v}px`} />
      <p className="rounded-2xl bg-secondary/60 px-4 py-3 text-[length:calc(0.9375rem*var(--fs-scale))] leading-relaxed">{t("tour.sample")}</p>
    </div>
  );
}

/**
 * First-run personalisation on Home: theme → corners → font, each applied live behind the sheet.
 * Shown once per account (the flag travels with the synced preferences); everything stays editable in Settings.
 */
export function AppearanceTour() {
  const { t } = useT();
  const done = usePrefs((s) => s.tourDone);
  const set = usePrefs.getState().set;
  const [ready, setReady] = useState(false);
  const [step, setStep] = useState(0);
  const [dir, setDir] = useState(1);

  // wait a beat so the feed paints first and the persisted prefs are hydrated
  useEffect(() => { const id = setTimeout(() => setReady(true), 900); return () => clearTimeout(id); }, []);

  const finish = (skipped: boolean) => {
    set({ tourDone: true });
    haptic.notify("success");
    if (!skipped) toast.success(t("tour.saved"));
  };
  const go = (n: number) => { setDir(n > step ? 1 : -1); setStep(n); haptic.selection(); };
  const key = STEPS[step];

  return (
    <Drawer open={ready && !done} onOpenChange={(o) => { if (!o) finish(true); }}>
      <DrawerContent>
        <div className="px-4 pb-4 pt-1">
          <div className="mb-4 flex items-center justify-between">
            <div className="flex gap-1.5" aria-hidden>
              {STEPS.map((s, i) => <span key={s} className={cn("h-1.5 rounded-pill transition-all duration-300", i === step ? "w-6 bg-primary" : i < step ? "w-1.5 bg-primary/50" : "w-1.5 bg-border")} />)}
            </div>
            <button type="button" onClick={() => finish(true)} className="rounded-pill px-2 py-1 text-[length:calc(0.8125rem*var(--fs-scale))] font-medium text-muted-foreground outline-none hover:text-foreground focus-visible:ring-2 focus-visible:ring-ring">{t("ob.skip")}</button>
          </div>

          <AnimatePresence mode="wait" initial={false} custom={dir}>
            <motion.div key={key} custom={dir}
              initial={{ opacity: 0, x: dir * 28 }} animate={{ opacity: 1, x: 0 }} exit={{ opacity: 0, x: dir * -28 }} transition={{ duration: 0.28, ease: EASE }}>
              <DrawerTitle className="t-display">{t(`tour.${key}.title` as Key)}</DrawerTitle>
              <p className="mb-4 mt-1 text-[length:calc(0.875rem*var(--fs-scale))] text-muted-foreground">{t(`tour.${key}.hint` as Key)}</p>
              {key === "theme" && <ThemeStep />}
              {key === "radius" && <RadiusControl />}
              {key === "font" && <FontStep />}
            </motion.div>
          </AnimatePresence>

          <div className="mt-5 flex gap-2">
            {step > 0 && <Button variant="secondary" className="h-12 flex-1 rounded-pill" onClick={() => go(step - 1)}>{t("ob.back")}</Button>}
            <Button className="h-12 flex-[2] rounded-pill" onClick={() => (step < STEPS.length - 1 ? go(step + 1) : finish(false))}>
              {step < STEPS.length - 1 ? t("ob.next") : t("tour.finish")}
            </Button>
          </div>
        </div>
      </DrawerContent>
    </Drawer>
  );
}
