"use client";
import { useCallback, useEffect, useState } from "react";
import { AnimatePresence, motion } from "motion/react";
import { toast } from "sonner";
import { Flag, ShieldCheck, Trash2 } from "@/components/icons";
import { useConfirm } from "@/components/confirm-provider";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Skeleton } from "@/components/ui/skeleton";
import { useT, type Key } from "@/i18n";
import { api } from "@/lib/api";
import { errorText } from "@/lib/error-text";
import { haptic } from "@/lib/haptics";
import { timeAgo } from "@/lib/time";
import type { AdminReport } from "@/lib/types";
import { useUi } from "@/store/ui-store";

/** Moderation queue: open reports grouped by target, with remove / dismiss decisions. */
export function AdminReports() {
  const { t } = useT();
  const confirm = useConfirm();
  const [items, setItems] = useState<AdminReport[] | null>(null);
  const [busy, setBusy] = useState<string | null>(null);

  const load = useCallback(() => api<{ items: AdminReport[] }>("/admin/reports").then((r) => setItems(r.items)).catch(() => setItems([])), []);
  useEffect(() => { void load(); }, [load]);

  const decide = async (r: AdminReport, decision: "remove" | "dismiss") => {
    if (decision === "remove") {
      const ok = await confirm({ title: t("modq.removeTitle"), description: t("modq.removeDesc"), confirmLabel: t("common.delete") });
      if (!ok) return;
    }
    const k = `${r.targetType}:${r.targetId}`;
    setBusy(k);
    try {
      await api("/admin/reports", { method: "PATCH", json: { targetType: r.targetType, targetId: r.targetId, decision } });
      haptic.notify("success");
      setItems((xs) => xs?.filter((x) => `${x.targetType}:${x.targetId}` !== k) ?? null);
      toast.success(t(decision === "remove" ? "modq.removed" : "modq.dismissed"));
    } catch (e) { toast.error(errorText(e)); } finally { setBusy(null); }
  };

  return (
    <Card>
      <CardHeader>
        <CardTitle className="flex items-center gap-2"><Flag className="size-4 text-destructive" />{t("modq.title")}{!!items?.length && <Badge variant="destructive" className="rounded-pill tabular-nums">{items.length}</Badge>}</CardTitle>
        <CardDescription>{t("modq.hint")}</CardDescription>
      </CardHeader>
      <CardContent className="space-y-2.5">
        {!items ? <><Skeleton className="h-24 w-full rounded-xl" /><Skeleton className="h-24 w-full rounded-xl" /></>
          : items.length === 0 ? (
            <div className="flex flex-col items-center gap-2 py-6 text-center text-muted-foreground"><ShieldCheck className="size-8 text-emerald-500" /><p className="text-sm">{t("modq.empty")}</p></div>
          ) : (
            <AnimatePresence initial={false}>
              {items.map((r) => {
                const k = `${r.targetType}:${r.targetId}`;
                return (
                  <motion.div key={k} layout exit={{ opacity: 0, height: 0, marginTop: 0 }} className="overflow-hidden rounded-xl border border-border p-3">
                    <div className="flex flex-wrap items-center gap-1.5">
                      <Badge variant="outline" className="rounded-pill">{t(`modq.t.${r.targetType}` as Key)}</Badge>
                      {Object.entries(r.reasons).sort((a, b) => b[1] - a[1]).map(([reason, n]) => (
                        <Badge key={reason} variant="secondary" className="rounded-pill">{t(`report.r.${reason}` as Key)}{n > 1 && <span className="tabular-nums opacity-70"> ×{n}</span>}</Badge>
                      ))}
                      <span className="t-meta ml-auto">{t("modq.count", { n: r.count })} · {timeAgo(r.latestAt)}</span>
                    </div>
                    {r.target ? (
                      <button type="button" disabled={!r.target.postId} onClick={() => r.target?.postId && useUi.getState().openPost(r.target.postId)} className="mt-2 block w-full text-left outline-none enabled:active:opacity-70">
                        {r.target.title && <p className="truncate text-sm font-semibold">{r.target.title}</p>}
                        {r.target.excerpt && <p className="line-clamp-3 text-sm text-text-2">{r.target.excerpt}</p>}
                        <p className="t-meta mt-1">{r.target.author.name}</p>
                      </button>
                    ) : <p className="mt-2 text-sm italic text-muted-foreground">{t("modq.gone")}</p>}
                    {r.notes.length > 0 && <ul className="mt-2 space-y-1 border-l-2 border-border pl-2.5">{r.notes.map((n, i) => <li key={i} className="text-xs text-muted-foreground">“{n}”</li>)}</ul>}
                    <div className="mt-3 flex gap-2">
                      {r.targetType !== "user" && r.target && (
                        <Button size="sm" variant="destructive" className="gap-1.5" disabled={busy === k} onClick={() => decide(r, "remove")}><Trash2 className="size-3.5" />{t("modq.remove")}</Button>
                      )}
                      <Button size="sm" variant="outline" disabled={busy === k} onClick={() => decide(r, "dismiss")}>{t(r.target ? "modq.dismiss" : "modq.clear")}</Button>
                    </div>
                  </motion.div>
                );
              })}
            </AnimatePresence>
          )}
      </CardContent>
    </Card>
  );
}
