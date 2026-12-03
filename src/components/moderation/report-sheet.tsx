"use client";
import { useState } from "react";
import { toast } from "sonner";
import { Check, Flag } from "@/components/icons";
import { Drawer, DrawerContent, DrawerTitle } from "@/components/kit/drawer";
import { MainAction } from "@/components/main-action";
import { Textarea } from "@/components/ui/textarea";
import { useBackButton } from "@/hooks/use-telegram-buttons";
import { useT, type Key } from "@/i18n";
import { api, ApiError } from "@/lib/api";
import { errorText } from "@/lib/error-text";
import { haptic } from "@/lib/haptics";
import type { ReportReason } from "@/lib/types";
import { cn } from "@/lib/utils";
import { useUi } from "@/store/ui-store";

const REASONS: ReportReason[] = ["spam", "abuse", "scam", "offtopic", "other"];

function Form({ type, id, onDone }: { type: "post" | "comment" | "user"; id: string; onDone: () => void }) {
  const { t } = useT();
  const [reason, setReason] = useState<ReportReason | null>(null);
  const [note, setNote] = useState("");
  const [busy, setBusy] = useState(false);

  const send = async () => {
    if (!reason) return;
    setBusy(true);
    try {
      await api("/reports", { method: "POST", json: { targetType: type, targetId: id, reason, note: note.trim() } });
      haptic.notify("success"); toast.success(t("report.sent")); onDone();
    } catch (e) {
      haptic.notify("error");
      toast.error(e instanceof ApiError && e.status === 429 ? t("report.limit") : errorText(e));
    } finally { setBusy(false); }
  };

  return (
    <>
      <div className="space-y-4 px-4 pb-3 pt-2">
        <div className="flex items-center gap-3">
          <span className="grid size-10 shrink-0 place-items-center rounded-full bg-destructive/12 text-destructive"><Flag className="size-5" /></span>
          <div className="min-w-0">
            <DrawerTitle className="t-display">{t(`report.title.${type}` as Key)}</DrawerTitle>
            <p className="t-meta mt-0.5">{t("report.hint")}</p>
          </div>
        </div>
        <div role="radiogroup" aria-label={t("report.reason")} className="overflow-hidden rounded-2xl border border-border">
          {REASONS.map((r) => (
            <button key={r} type="button" role="radio" aria-checked={reason === r} onClick={() => { haptic.selection(); setReason(r); }}
              className={cn("flex w-full items-center gap-3 border-b border-border px-4 py-3 text-left outline-none last:border-b-0 focus-visible:bg-secondary active:bg-secondary", reason === r && "bg-primary/[0.06]")}>
              <span className="min-w-0 flex-1">
                <span className="block text-[length:calc(0.9375rem*var(--fs-scale))] font-medium">{t(`report.r.${r}` as Key)}</span>
                <span className="t-meta block">{t(`report.r.${r}.d` as Key)}</span>
              </span>
              <span className={cn("grid size-5 shrink-0 place-items-center rounded-full border-2", reason === r ? "border-primary bg-primary text-primary-foreground" : "border-border")}>{reason === r && <Check className="size-3" />}</span>
            </button>
          ))}
        </div>
        <Textarea value={note} onChange={(e) => setNote(e.target.value)} rows={2} maxLength={500} placeholder={t("report.notePh")} aria-label={t("report.note")} />
      </div>
      <MainAction text={t("report.send")} disabled={!reason} loading={busy} onClick={send} />
    </>
  );
}

/** App-wide "Report" sheet, opened via `useUi.getState().openReport({ type, id })`. */
export function ReportSheet() {
  const report = useUi((s) => s.report);
  const close = () => useUi.getState().openReport(null);
  useBackButton(report ? close : null);
  return (
    <Drawer open={!!report} onOpenChange={(o) => !o && close()}>
      <DrawerContent>{report && <Form key={`${report.type}:${report.id}`} type={report.type} id={report.id} onDone={close} />}</DrawerContent>
    </Drawer>
  );
}
