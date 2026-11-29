"use client";
import { Loader2 } from "@/components/icons";
import { Button } from "@/components/ui/button";
import { useMainButton } from "@/hooks/use-telegram-buttons";

/** Native Telegram MainButton inside Telegram; a bottom-docked web button elsewhere. */
export function MainAction(props: { text: string; onClick: () => void; disabled?: boolean; loading?: boolean; visible?: boolean }) {
  const native = useMainButton(props);
  if (native || props.visible === false) return null;
  return (
    <div className="shrink-0 px-4 pb-[calc(1rem+var(--tg-safe-bottom,0px)+env(safe-area-inset-bottom,0px))] pt-3">
      <Button size="lg" className="w-full" disabled={props.disabled || props.loading} onClick={props.onClick}>
        {props.loading && <Loader2 className="animate-spin" />} {props.text}
      </Button>
    </div>
  );
}
