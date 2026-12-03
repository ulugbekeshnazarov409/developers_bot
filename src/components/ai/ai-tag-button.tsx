"use client";
import { useState } from "react";
import { toast } from "sonner";
import { Sparkles } from "@/components/icons";
import { Spinner } from "@/components/ui/spinner";
import { useT } from "@/i18n";
import { api, ApiError } from "@/lib/api";
import { errorText } from "@/lib/error-text";
import { haptic } from "@/lib/haptics";
import { useCommunity } from "@/store/community-store";

const MAX = 4;

/** "✨ AI" chip in the tag row: asks Claude for tags that fit the draft and fills the free slots. */
export function AiTagButton({ title, body, known, tags, onAdd }: { title: string; body: string; known: string[]; tags: string[]; onAdd: (v: string[]) => void }) {
  const { t } = useT();
  const live = useCommunity((s) => s.aiLive);
  const [busy, setBusy] = useState(false);
  const ready = title.trim().length + body.trim().length >= 20;
  if (!live) return null;

  const run = async () => {
    if (busy) return;
    if (!ready) { toast(t("aix.tagsNeedText")); return; }
    setBusy(true);
    try {
      const r = await api<{ tags: string[] }>("/ai/tags", { method: "POST", json: { title, body, known } });
      const next = [...tags, ...r.tags.filter((x) => !tags.includes(x))].slice(0, MAX);
      if (next.length === tags.length) toast(t("aix.tagsNone"));
      else { haptic.notify("success"); onAdd(next); }
    } catch (e) {
      toast.error(e instanceof ApiError && e.status === 429 ? t("ai.err.limit") : errorText(e));
    } finally { setBusy(false); }
  };

  return (
    <button type="button" onClick={run} disabled={busy} aria-busy={busy}
      className="flex h-7 shrink-0 items-center gap-1 rounded-md bg-primary/12 px-2.5 text-xs font-semibold text-primary outline-none transition-opacity focus-visible:ring-2 focus-visible:ring-ring disabled:opacity-70">
      {busy ? <Spinner className="size-3" /> : <Sparkles className="size-3" />}{t("aix.tags")}
    </button>
  );
}
