"use client";
import { AlertDialog as D } from "@base-ui/react/alert-dialog";
import { Button } from "@/components/ui/button";
import { useT } from "@/i18n";

/** Confirm dialog (centered, scale-in) built on Base UI AlertDialog. */
function ConfirmDialog({
  open, onOpenChange, title, description, confirmLabel, onConfirm, destructive = true,
}: { open: boolean; onOpenChange: (o: boolean) => void; title: string; description: string; confirmLabel: string; onConfirm: () => void; destructive?: boolean }) {
  const { t } = useT();
  return (
    <D.Root open={open} onOpenChange={onOpenChange}>
      <D.Portal>
        <D.Backdrop className="fixed inset-0 z-[60] bg-black/50 backdrop-blur-[2px] transition-opacity duration-200 data-[ending-style]:opacity-0 data-[starting-style]:opacity-0" />
        <D.Viewport className="fixed inset-0 z-[70] grid place-items-center p-6">
          <D.Popup className="w-full max-w-[320px] rounded-3xl bg-card p-5 text-center shadow-2xl outline-none transition-[transform,opacity] duration-200 data-[ending-style]:scale-95 data-[ending-style]:opacity-0 data-[starting-style]:scale-95 data-[starting-style]:opacity-0">
            <D.Title className="text-[length:calc(1.125rem*var(--fs-scale))] font-bold tracking-tight">{title}</D.Title>
            <D.Description className="mt-1.5 text-[length:calc(0.875rem*var(--fs-scale))] leading-snug text-muted-foreground">{description}</D.Description>
            <div className="mt-5 grid grid-cols-2 gap-2.5">
              <D.Close render={<Button variant="secondary" />}>{t("common.cancel")}</D.Close>
              <Button variant={destructive ? "destructive" : "default"} onClick={() => { onConfirm(); onOpenChange(false); }}>{confirmLabel}</Button>
            </div>
          </D.Popup>
        </D.Viewport>
      </D.Portal>
    </D.Root>
  );
}
export { ConfirmDialog };
