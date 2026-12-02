"use client";
import { useCallback, useEffect, useRef, useState } from "react";
import { saveDraft, type Draft } from "@/lib/draft";

export type SaveStatus = "idle" | "pending" | "saving" | "saved" | "error";

const isEmpty = (d: Draft) => !d.title.trim() && !d.body.trim() && d.tags.length === 0;

/**
 * Debounced draft persistence whose status reflects what storage actually did: `pending` (changes not yet written),
 * `saving` (write in flight), `saved` (storage confirmed this exact content), `error` (write rejected).
 * The status is derived from the content key, so it can never claim "saved" for text that wasn't written.
 */
export function useDraftAutosave(draft: Draft, enabled: boolean, delay = 800) {
  const key = JSON.stringify(draft);
  const [saved, setSaved] = useState<{ key: string; at: number } | null>(null);
  const [failed, setFailed] = useState<string | null>(null);
  const [inflight, setInflight] = useState<string | null>(null);
  const latest = useRef(draft);
  useEffect(() => { latest.current = draft; });
  const empty = isEmpty(draft);

  const write = useCallback(async (d: Draft, k: string) => {
    setInflight(k);
    const ok = await saveDraft(isEmpty(d) ? null : d);
    setInflight((cur) => (cur === k ? null : cur));
    if (ok) { setSaved({ key: k, at: Date.now() }); setFailed(null); } else setFailed(k);
    return ok;
  }, []);

  useEffect(() => {
    if (!enabled || saved?.key === key) return;
    const id = setTimeout(() => { void write(latest.current, key); }, delay);
    return () => clearTimeout(id);
  }, [enabled, key, saved?.key, delay, write]);

  /** Marks content that came *from* storage as already saved. */
  const adopt = useCallback((d: Draft, at?: number) => setSaved({ key: JSON.stringify(d), at: at ?? Date.now() }), []);
  /** Writes right now (the "Qoralama" button, closing the screen). */
  const flush = useCallback(() => write(latest.current, JSON.stringify(latest.current)), [write]);
  const discard = useCallback(async () => { const ok = await saveDraft(null); setSaved(null); setFailed(null); return ok; }, []);

  const status: SaveStatus = !enabled || (empty && saved === null && failed === null) ? "idle"
    : failed === key ? "error"
    : saved?.key === key ? "saved"
    : inflight === key ? "saving"
    : "pending";
  return { status, savedAt: saved?.at ?? null, flush, adopt, discard };
}
