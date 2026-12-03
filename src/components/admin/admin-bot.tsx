"use client";
import { useCallback, useEffect, useState } from "react";
import { toast } from "sonner";
import { AlertCircle as CircleAlert, Bot, CheckCircle2 as CircleCheck, RefreshCw } from "@/components/icons";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Skeleton } from "@/components/ui/skeleton";
import { useT } from "@/i18n";
import { api } from "@/lib/api";
import { errorText } from "@/lib/error-text";
import { haptic } from "@/lib/haptics";
import { timeAgo } from "@/lib/time";
import type { BotStatus } from "@/lib/types";
import { cn } from "@/lib/utils";

function Row({ ok, label, value }: { ok: boolean; label: string; value?: React.ReactNode }) {
  return (
    <div className="flex items-start gap-2.5 py-1.5">
      {ok ? <CircleCheck className="mt-0.5 size-4 shrink-0 text-emerald-500" /> : <CircleAlert className="mt-0.5 size-4 shrink-0 text-destructive" />}
      <div className="min-w-0 flex-1">
        <p className="text-sm font-medium">{label}</p>
        {value && <p className="break-all text-xs text-muted-foreground">{value}</p>}
      </div>
    </div>
  );
}

/** Telegram bot health: token, webhook target, Telegram's last delivery error, and a one-tap reconnect. */
export function AdminBot() {
  const { t } = useT();
  const [s, setS] = useState<BotStatus | null>(null);
  const [busy, setBusy] = useState(false);
  const load = useCallback(() => api<BotStatus>("/admin/bot").then(setS).catch(() => null), []);
  useEffect(() => { void load(); }, [load]);

  const reconnect = async () => {
    setBusy(true);
    try { setS(await api<BotStatus>("/admin/bot", { method: "POST" })); haptic.notify("success"); toast.success(t("botst.reconnected")); }
    catch (e) { haptic.notify("error"); toast.error(errorText(e)); }
    finally { setBusy(false); }
  };

  const healthy = !!s && s.token && s.matches && !s.lastError;
  return (
    <Card>
      <CardHeader>
        <CardTitle className="flex items-center gap-2"><Bot className="size-4" />{t("botst.title")}{s?.username && <span className="font-normal text-muted-foreground">@{s.username}</span>}</CardTitle>
        <CardDescription className={cn(s && (healthy ? "text-emerald-600 dark:text-emerald-400" : "text-destructive"))}>{!s ? t("botst.hint") : healthy ? t("botst.ok") : t("botst.bad")}</CardDescription>
      </CardHeader>
      <CardContent>
        {!s ? <Skeleton className="h-24 w-full rounded-xl" /> : (
          <>
            <Row ok={s.token} label={t("botst.token")} />
            <Row ok={s.matches} label={t("botst.webhook")} value={s.matches ? s.webhook : t("botst.webhookWrong", { got: s.webhook || "—", want: s.expected })} />
            <Row ok={!s.lastError} label={t("botst.delivery")} value={s.lastError ? `${s.lastError.message} · ${timeAgo(s.lastError.at)}` : t("botst.pending", { n: s.pending })} />
            <Row ok={s.paymentsEnabled} label={t("botst.payments")} />
            <p className="mt-2 text-xs text-muted-foreground">{t("botst.unreachable", { n: s.unreachable })}</p>
            <Button className="mt-3 gap-1.5" variant={healthy ? "outline" : "default"} size="sm" disabled={busy} onClick={reconnect}><RefreshCw className={cn("size-3.5", busy && "animate-spin")} />{t("botst.reconnect")}</Button>
          </>
        )}
      </CardContent>
    </Card>
  );
}
