"use client";
import { Tabs, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { useT, type Key } from "@/i18n";
import { haptic } from "@/lib/haptics";
import type { PostKind } from "@/lib/types";

const KINDS: PostKind[] = ["discussion", "question", "article"];

/** Compact post-type segmented control; the active segment gets a subtle accent tint. */
export function KindSwitch({ value, onChange }: { value: PostKind; onChange: (k: PostKind) => void }) {
  const { t } = useT();
  return (
    <Tabs className="w-full min-w-0" value={value} onValueChange={(v) => { haptic.selection(); onChange(v as PostKind); }}>
      <TabsList aria-label={t("composer.kindHint")} className="grid h-9 w-full grid-cols-3 gap-0.5 rounded-lg bg-white/[0.05] p-0.5">
        {KINDS.map((k) => (
          <TabsTrigger key={k} value={k} className="h-full min-w-0 rounded-md px-2 text-[length:calc(0.8125rem*var(--fs-scale))] font-medium text-text-2 data-active:bg-primary/15 data-active:text-primary data-active:shadow-none">
            {t(`kind.${k}` as Key)}
          </TabsTrigger>
        ))}
      </TabsList>
    </Tabs>
  );
}
