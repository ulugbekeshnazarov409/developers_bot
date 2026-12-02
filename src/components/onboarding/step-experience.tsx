"use client";
import { GOALS, LEVELS } from "@/lib/onboarding-data";
import { useT } from "@/i18n";
import type { OnboardingDraft } from "@/store/onboarding-store";
import { OptionList, StepHeading } from "./shared";

export function StepExperience({ draft, onChange }: { draft: OnboardingDraft; onChange: (p: Partial<OnboardingDraft>) => void }) {
  const { t } = useT();
  return (
    <div>
      <StepHeading title={t("ob.exp.title")} sub={t("ob.exp.sub")} />
      <div className="space-y-6">
        <OptionList kind="level" options={LEVELS} selected={[draft.level]} onChange={([level]) => onChange({ level })} title={t("ob.exp")} />
        <OptionList kind="goal" options={GOALS} multiple selected={draft.goals} onChange={(goals) => onChange({ goals })} title={t("ob.goals")} footer={t("ob.goals.hint")} />
      </div>
    </div>
  );
}
