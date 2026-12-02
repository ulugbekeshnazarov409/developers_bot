"use client";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { ROLES } from "@/lib/onboarding-data";
import { useT } from "@/i18n";
import type { OnboardingDraft } from "@/store/onboarding-store";
import { OptionList, StepHeading } from "./shared";

const initials = (name: string) => name.trim().split(/\s+/).slice(0, 2).map((w) => w[0]?.toUpperCase()).join("") || "?";

export function StepAbout({ draft, photoUrl, onChange }: { draft: OnboardingDraft; photoUrl: string | null; onChange: (p: Partial<OnboardingDraft>) => void }) {
  const { t } = useT();
  return (
    <div>
      <StepHeading title={t("ob.about.title")} sub={t("ob.about.sub")} />
      <div className="space-y-6">
        <div className="flex items-center gap-3.5">
          <Avatar size="lg" className="size-16 border border-border-strong">
            {photoUrl && <AvatarImage src={photoUrl} alt="" />}
            <AvatarFallback className="bg-fill text-lg font-semibold">{initials(draft.name)}</AvatarFallback>
          </Avatar>
          <div className="min-w-0">
            <p className="text-[length:calc(0.9375rem*var(--fs-scale))] font-medium">{t("ob.avatar")}</p>
            <p className="t-meta">{photoUrl ? t("ob.avatar.tg") : t("ob.avatar.none")}</p>
          </div>
        </div>

        <div className="space-y-2">
          <Label htmlFor="ob-name" className="t-overline">{t("ob.name")}</Label>
          <Input id="ob-name" autoComplete="name" maxLength={60} placeholder={t("ob.name.ph")} value={draft.name} onChange={(e) => onChange({ name: e.target.value })} className="h-12 bg-surface text-base" />
        </div>

        <OptionList kind="role" options={ROLES} multiple selected={draft.directions} onChange={(directions) => onChange({ directions })} title={t("ob.role")} footer={t("ob.dir.hint")} />

        <div className="space-y-2">
          <div className="flex items-baseline justify-between">
            <Label htmlFor="ob-headline" className="t-overline">{t("ob.headline")}</Label>
            <span className="t-meta tabular-nums">{draft.headline.length}/80</span>
          </div>
          <Input id="ob-headline" maxLength={80} placeholder={t("ob.headline.ph")} value={draft.headline} onChange={(e) => onChange({ headline: e.target.value })} className="h-12 bg-surface text-base" />
          <p className="t-meta">{t("ob.headline.hint")}</p>
        </div>
      </div>
    </div>
  );
}
