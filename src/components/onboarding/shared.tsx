"use client";
import { Check } from "lucide-react";
import { Cell, Section } from "@/components/kit/cell";
import { toggleItem, type Option } from "@/lib/onboarding-data";
import { useT, type Key } from "@/i18n";

export function StepHeading({ title, sub }: { title: string; sub?: string }) {
  return (
    <div className="mb-6 space-y-2 px-0.5">
      <h1 className="text-balance text-[length:calc(1.875rem*var(--fs-scale))] font-semibold leading-[1.1] tracking-tight">{title}</h1>
      {sub && <p className="max-w-[40ch] text-[length:calc(0.9375rem*var(--fs-scale))] leading-snug text-text-2">{sub}</p>}
    </div>
  );
}

/** Selectable list rows (single or multi) with icon, title and description. Labels come from `<kind>.<id>.l|d`. */
export function OptionList({ kind, options, selected, onChange, multiple, title, footer }: {
  kind: "role" | "level" | "goal"; options: Option[]; selected: string[]; onChange: (next: string[]) => void; multiple?: boolean; title?: string; footer?: string;
}) {
  const { t } = useT();
  return (
    <Section title={title} footer={footer}>
      {options.map((o) => {
        const on = selected.includes(o.id);
        return (
          <Cell
            key={o.id}
            icon={o.icon && <o.icon className="size-5" strokeWidth={1.75} />}
            title={t(`${kind}.${o.id}.l` as Key)}
            subtitle={t(`${kind}.${o.id}.d` as Key)}
            selectable selected={on}
            onClick={() => onChange(multiple ? toggleItem(selected, o.id) : [o.id])}
          />
        );
      })}
    </Section>
  );
}

export { Check };
