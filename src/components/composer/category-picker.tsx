"use client";
import { ChevronDown } from "@/components/icons";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { ChannelIcon } from "@/components/community/channel-icon";
import { useChannelText, useT } from "@/i18n";
import { haptic } from "@/lib/haptics";
import type { Channel } from "@/lib/types";

/** Small pill (icon · name · chevron) that opens the channel list. */
export function CategoryPicker({ channels, value, onChange }: { channels: Channel[]; value: string; onChange: (id: string) => void }) {
  const { t } = useT();
  const text = useChannelText();
  const items = [...channels].sort((a, b) => Number(b.joined) - Number(a.joined)).map((c) => ({ value: c.id, label: text.name(c.id, c.name) }));
  return (
    <Select value={value} items={items} onValueChange={(v) => { if (v != null) { haptic.selection(); onChange(String(v)); } }}>
      <SelectTrigger aria-label={t("composer.category")} size="sm" className="h-8 w-auto max-w-full gap-1.5 rounded-lg border-0 bg-white/[0.05] px-2.5 text-[length:calc(0.8125rem*var(--fs-scale))] font-medium shadow-none *:data-[slot=select-icon]:hidden">
        <ChannelIcon id={value} className="size-4" />
        <SelectValue className="min-w-0 truncate" />
        <ChevronDown className="size-3.5 shrink-0 text-text-3" />
      </SelectTrigger>
      <SelectContent alignItemWithTrigger={false} align="start" className="cmp-theme dark max-h-72 min-w-52">
        {items.map((it) => (
          <SelectItem key={it.value} value={it.value}><ChannelIcon id={it.value} className="size-5" />{it.label}</SelectItem>
        ))}
      </SelectContent>
    </Select>
  );
}
