"use client";
import { useState } from "react";
import { toast } from "sonner";
import { StarFill } from "@/components/icons";
import { Avatar } from "@/components/kit/avatar";
import { Drawer, DrawerContent, DrawerTitle } from "@/components/kit/drawer";
import { Button } from "@/components/ui/button";
import { Spinner } from "@/components/ui/spinner";
import { useT } from "@/i18n";
import { api } from "@/lib/api";
import { haptic } from "@/lib/haptics";
import { getTg } from "@/lib/telegram";
import { cn } from "@/lib/utils";

export type TipTarget = { id: string; name: string; photoUrl: string | null; postId?: string };

const AMOUNTS = [5, 25, 50, 100, 250, 500];

/** Telegram Stars "thank you": pick an amount → Telegram's native payment sheet → the bot webhook records it. */
export function TipSheet({ target, onClose }: { target: TipTarget | null; onClose: () => void }) {
  const { t } = useT();
  const [stars, setStars] = useState(50);
  const [busy, setBusy] = useState(false);
  const first = target?.name.split(" ")[0] ?? "";

  const pay = async () => {
    if (!target) return;
    const tg = getTg();
    if (!tg?.openInvoice || !tg.initData) { toast(t("tip.unavailable")); return; }
    setBusy(true); haptic.impact("medium");
    try {
      const { url } = await api<{ url: string }>("/tips", { method: "POST", json: { toId: target.id, postId: target.postId, stars } });
      tg.openInvoice(url, (status) => {
        setBusy(false);
        if (status === "paid") { haptic.notify("success"); toast.success(t("tip.sent", { name: first })); onClose(); }
        else if (status === "failed") { haptic.notify("error"); toast.error(t("tip.failed")); }
      });
    } catch { setBusy(false); toast.error(t("tip.failed")); }
  };

  return (
    <Drawer open={!!target} onOpenChange={(o) => { if (!o) onClose(); }}>
      <DrawerContent>
        {target && (
          <div className="flex flex-col items-center px-5 pb-5 pt-3 text-center">
            <div className="relative">
              <Avatar name={target.name} id={target.id} src={target.photoUrl ?? undefined} className="size-16 text-lg" />
              <span className="absolute -bottom-1 -right-1 grid size-7 place-items-center rounded-full bg-amber-400 text-white ring-[3px] ring-background"><StarFill className="size-3.5" /></span>
            </div>
            <DrawerTitle className="mt-3 text-[length:calc(1.25rem*var(--fs-scale))] font-bold tracking-tight">{t("tip.title", { name: first })}</DrawerTitle>
            <p className="mt-1 max-w-72 text-[length:calc(0.8125rem*var(--fs-scale))] text-muted-foreground">{t("tip.hint", { name: first })}</p>

            <div role="radiogroup" aria-label={t("tip.action")} className="mt-5 grid w-full grid-cols-3 gap-2">
              {AMOUNTS.map((n) => {
                const on = n === stars;
                return (
                  <button
                    key={n} type="button" role="radio" aria-checked={on} onClick={() => { haptic.selection(); setStars(n); }}
                    className={cn("flex h-16 flex-col items-center justify-center gap-0.5 rounded-2xl border text-[length:calc(1.0625rem*var(--fs-scale))] font-bold tabular-nums outline-none transition-[background-color,border-color,transform] active:scale-95 focus-visible:ring-2 focus-visible:ring-ring",
                      on ? "border-amber-400 bg-amber-400/12 text-amber-600 dark:text-amber-300" : "border-border bg-card text-foreground")}
                  >
                    <StarFill className={cn("size-4", on ? "text-amber-500" : "text-amber-400/80")} />{n}
                  </button>
                );
              })}
            </div>

            <Button size="lg" className="mt-5 h-12 w-full gap-2 rounded-pill bg-amber-500 text-[length:calc(1rem*var(--fs-scale))] font-semibold text-white hover:bg-amber-500/90" disabled={busy} onClick={pay}>
              {busy ? <Spinner className="size-4" /> : <StarFill className="size-4" />}{t("tip.send", { n: stars })}
            </Button>
          </div>
        )}
      </DrawerContent>
    </Drawer>
  );
}
