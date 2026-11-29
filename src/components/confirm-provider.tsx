"use client";
import { createContext, useCallback, useContext, useRef, useState } from "react";
import { ConfirmDialog } from "@/components/kit/alert-dialog";
import { getTg, isInTelegram } from "@/lib/telegram";
import { useT } from "@/i18n";

type Options = { title: string; description: string; confirmLabel: string; destructive?: boolean };
type Confirm = (o: Options) => Promise<boolean>;
const Ctx = createContext<Confirm>(async () => false);
export const useConfirm = () => useContext(Ctx);

/** Native Telegram popup (showPopup) inside Telegram; animated AlertDialog elsewhere. */
export function ConfirmProvider({ children }: { children: React.ReactNode }) {
  const { t } = useT();
  const [opts, setOpts] = useState<(Options & { open: boolean }) | null>(null);
  const resolver = useRef<((ok: boolean) => void) | null>(null);

  const confirm = useCallback<Confirm>((o) => new Promise<boolean>((resolve) => {
    const tg = getTg();
    if (isInTelegram() && tg?.showPopup && tg.isVersionAtLeast("6.2")) {
      tg.showPopup(
        { title: o.title, message: o.description, buttons: [{ id: "ok", type: o.destructive === false ? "default" : "destructive", text: o.confirmLabel }, { id: "cancel", type: "cancel" }] },
        (id) => resolve(id === "ok"),
      );
      return;
    }
    resolver.current = resolve;
    setOpts({ ...o, open: true });
  }), []);

  const settle = (ok: boolean) => { resolver.current?.(ok); resolver.current = null; };

  return (
    <Ctx.Provider value={confirm}>
      {children}
      {opts && (
        <ConfirmDialog
          open={opts.open} title={opts.title} description={opts.description} confirmLabel={opts.confirmLabel} destructive={opts.destructive}
          onConfirm={() => settle(true)}
          onOpenChange={(open) => { if (!open) { settle(false); setOpts((x) => (x ? { ...x, open: false } : x)); } }}
        />
      )}
      <span hidden>{t("common.cancel")}</span>
    </Ctx.Provider>
  );
}
