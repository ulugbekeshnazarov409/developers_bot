"use client";
import { motion } from "motion/react";
import { Code, ShieldCheck, Zap } from "lucide-react";
import { Cell, Section } from "@/components/kit/cell";
import { TabsBar } from "@/components/kit/tabs";
import { Logo } from "@/components/logo";
import { LANGS, useT } from "@/i18n";
import { useApp } from "@/store/app-store";

export function StepWelcome() {
  const { t, lang } = useT();
  const setLanguage = useApp((s) => s.setLanguage);
  const feats = [
    { icon: <Code className="size-[18px]" />, t: t("ob.welcome.f1.t"), s: t("ob.welcome.f1.s") },
    { icon: <Zap className="size-[18px]" />, t: t("ob.welcome.f2.t"), s: t("ob.welcome.f2.s") },
    { icon: <ShieldCheck className="size-[18px]" />, t: t("ob.welcome.f3.t"), s: t("ob.welcome.f3.s") },
  ];
  return (
    <div className="flex flex-col pt-2">
      <TabsBar layoutId="lang-pill" className="mb-10 w-full max-w-[300px] self-center" items={LANGS} value={lang} onChange={setLanguage} />
      <Logo className="mb-5" />
      <motion.h1 key={lang} initial={{ opacity: 0, y: 6 }} animate={{ opacity: 1, y: 0 }} className="text-balance text-[length:calc(2rem*var(--fs-scale))] font-semibold leading-[1.08] tracking-tight">{t("ob.welcome.title")}</motion.h1>
      <p className="mt-3 max-w-[34ch] text-[length:calc(0.9375rem*var(--fs-scale))] text-text-2">{t("ob.welcome.sub")}</p>
      <Section className="mt-8 w-full">
        {feats.map((f) => <Cell key={f.t} icon={f.icon} title={f.t} subtitle={f.s} />)}
      </Section>
    </div>
  );
}
