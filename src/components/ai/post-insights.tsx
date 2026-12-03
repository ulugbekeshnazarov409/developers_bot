"use client";
import { useState } from "react";
import { AnimatePresence, motion } from "motion/react";
import { toast } from "sonner";
import { SearchCode, Sparkles, X } from "@/components/icons";
import { Markdown } from "@/components/markdown/markdown";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import { useT, type Key } from "@/i18n";
import { api, ApiError } from "@/lib/api";
import { errorText } from "@/lib/error-text";
import { haptic } from "@/lib/haptics";
import type { CodeReview, Post, ThreadSummary } from "@/lib/types";
import { cn } from "@/lib/utils";
import { useApp } from "@/store/app-store";
import { useCommunity } from "@/store/community-store";

type Mode = "summary" | "review";
type State = { mode: Mode; status: "loading" } | { mode: "summary"; status: "ready"; data: ThreadSummary } | { mode: "review"; status: "ready"; data: CodeReview };

const hasCode = (body: string) => /```[^\n]*\n[\s\S]*?```/.test(body);
const SEV: Record<CodeReview["issues"][number]["severity"], string> = {
  high: "bg-destructive/12 text-destructive", medium: "bg-amber-500/15 text-amber-600 dark:text-amber-400", low: "bg-secondary text-muted-foreground",
};

function Summary({ d }: { d: ThreadSummary }) {
  const { t } = useT();
  return (
    <div className="space-y-3">
      <p className="text-[length:calc(0.9375rem*var(--fs-scale))] leading-relaxed">{d.tldr}</p>
      {d.points.length > 0 && (
        <ul className="space-y-1.5">
          {d.points.map((p, i) => <li key={i} className="flex gap-2 text-[length:calc(0.875rem*var(--fs-scale))] leading-snug text-text-2"><span className="mt-[0.45em] size-1.5 shrink-0 rounded-full bg-primary" />{p}</li>)}
        </ul>
      )}
      {d.answer && (
        <div className="rounded-xl bg-emerald-500/10 p-3">
          <p className="t-overline mb-1 text-emerald-700 dark:text-emerald-400">{t("aix.answer")}</p>
          <p className="text-[length:calc(0.875rem*var(--fs-scale))] leading-snug">{d.answer}</p>
        </div>
      )}
    </div>
  );
}

function Review({ d }: { d: CodeReview }) {
  const { t } = useT();
  return (
    <div className="space-y-3">
      <p className="text-[length:calc(0.9375rem*var(--fs-scale))] leading-relaxed">{d.verdict}</p>
      {d.issues.map((x, i) => (
        <div key={i} className="rounded-xl border border-border/70 p-3">
          <div className="flex items-center gap-2">
            <span className={cn("rounded-pill px-2 py-0.5 text-[11px] font-semibold uppercase tracking-wide", SEV[x.severity])}>{t(`aix.sev.${x.severity}` as Key)}</span>
            <p className="min-w-0 flex-1 truncate text-[length:calc(0.875rem*var(--fs-scale))] font-semibold">{x.title}</p>
          </div>
          <p className="mt-1.5 text-[length:calc(0.8125rem*var(--fs-scale))] leading-snug text-text-2">{x.detail}</p>
        </div>
      ))}
      {d.improved && <div className="text-[length:calc(0.875rem*var(--fs-scale))]"><p className="t-overline mb-1.5">{t("aix.improved")}</p><Markdown content={d.improved} /></div>}
    </div>
  );
}

/**
 * Claude-powered helpers on a post: a TL;DR of the discussion and a code review of its snippets.
 * Hidden entirely when the server has no model configured — no fake output.
 */
export function PostInsights({ post }: { post: Post }) {
  const { t } = useT();
  const live = useCommunity((s) => s.aiLive);
  const lang = useApp((s) => s.profile.language);
  const [st, setSt] = useState<State | null>(null);

  const canSummary = post.commentCount >= 3 || post.body.length > 1200;
  const canReview = hasCode(post.body);
  if (!live || (!canSummary && !canReview)) return null;

  const run = async (mode: Mode) => {
    if (st?.status === "loading") return;
    if (st?.mode === mode) { setSt(null); return; }
    haptic.impact("light");
    setSt({ mode, status: "loading" });
    try {
      const data = await api<ThreadSummary & CodeReview>(`/ai/posts/${post.id}/${mode}`, { method: "POST", json: { lang } });
      setSt(mode === "summary" ? { mode, status: "ready", data } : { mode, status: "ready", data });
    } catch (e) {
      setSt(null);
      toast.error(e instanceof ApiError && e.status === 429 ? t("ai.err.limit") : errorText(e));
    }
  };

  return (
    <div className="mt-4">
      <div className="flex flex-wrap gap-2">
        {canSummary && (
          <Button variant={st?.mode === "summary" ? "secondary" : "outline"} size="sm" className="gap-1.5 rounded-pill" onClick={() => run("summary")} aria-pressed={st?.mode === "summary"}>
            <Sparkles className="size-3.5 text-primary" />{t("aix.summary")}
          </Button>
        )}
        {canReview && (
          <Button variant={st?.mode === "review" ? "secondary" : "outline"} size="sm" className="gap-1.5 rounded-pill" onClick={() => run("review")} aria-pressed={st?.mode === "review"}>
            <SearchCode className="size-3.5 text-primary" />{t("aix.review")}
          </Button>
        )}
      </div>
      <AnimatePresence initial={false}>
        {st && (
          <motion.section key={st.mode} initial={{ opacity: 0, height: 0 }} animate={{ opacity: 1, height: "auto" }} exit={{ opacity: 0, height: 0 }} transition={{ duration: 0.22 }} className="overflow-hidden" aria-live="polite">
            <div className="mt-3 rounded-2xl border border-primary/20 bg-primary/[0.04] p-4">
              <div className="mb-3 flex items-center gap-2">
                <Sparkles className="size-4 text-primary" />
                <p className="t-overline flex-1 text-primary">{t(st.mode === "summary" ? "aix.summaryTitle" : "aix.reviewTitle")}</p>
                <button type="button" onClick={() => setSt(null)} aria-label={t("common.close")} className="grid size-7 place-items-center rounded-full text-muted-foreground outline-none hover:bg-secondary focus-visible:ring-2 focus-visible:ring-ring"><X className="size-3.5" /></button>
              </div>
              {st.status === "loading" ? (
                <div className="space-y-2" aria-label={t("aix.thinking")}><Skeleton className="h-4 w-full" /><Skeleton className="h-4 w-11/12" /><Skeleton className="h-4 w-3/5" /></div>
              ) : st.mode === "summary" ? <Summary d={st.data} /> : <Review d={st.data} />}
              {st.status === "ready" && <p className="t-meta mt-3">{t("aix.disclaimer")}</p>}
            </div>
          </motion.section>
        )}
      </AnimatePresence>
    </div>
  );
}
