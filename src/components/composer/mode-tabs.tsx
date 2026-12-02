"use client";
import { Tabs, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { useT } from "@/i18n";
import { haptic } from "@/lib/haptics";

export type EditorMode = "write" | "markdown" | "preview";
const MODES: { id: EditorMode; key: "ed.write" | "ed.markdown" | "ed.preview" }[] = [{ id: "write", key: "ed.write" }, { id: "markdown", key: "ed.markdown" }, { id: "preview", key: "ed.preview" }];

/** Yozish · Markdown · Ko'rinish — underline tabs, kept quiet so the canvas stays the focus. */
export function ModeTabs({ value, onChange }: { value: EditorMode; onChange: (m: EditorMode) => void }) {
  const { t } = useT();
  return (
    <Tabs value={value} onValueChange={(v) => { haptic.selection(); onChange(v as EditorMode); }}>
      <TabsList variant="line" aria-label={t("composer.mode")} className="h-8 gap-3 p-0">
        {MODES.map((m) => (
          <TabsTrigger key={m.id} value={m.id} className="h-8 flex-none px-0.5 text-[length:calc(0.8125rem*var(--fs-scale))] font-medium text-text-3 data-active:text-foreground data-active:after:bg-primary">
            {t(m.key)}
          </TabsTrigger>
        ))}
      </TabsList>
    </Tabs>
  );
}
