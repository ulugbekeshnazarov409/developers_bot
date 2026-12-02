import { getTg } from "@/lib/telegram";
import type { PostKind } from "@/lib/types";

/** Post drafts live in Telegram CloudStorage (synced across the user's devices), falling back to localStorage. */
export type Draft = { channelId: string; title: string; body: string; tags: string[]; kind?: PostKind; savedAt?: number };
const KEY = "post-draft";

export function loadDraft(): Promise<Draft | null> {
  return new Promise((resolve) => {
    const parse = (v?: string | null) => { try { resolve(v ? (JSON.parse(v) as Draft) : null); } catch { resolve(null); } };
    const cloud = getTg()?.CloudStorage;
    if (cloud) cloud.getItem(KEY, (err, v) => (err ? resolve(null) : parse(v)));
    else { try { parse(localStorage.getItem(KEY)); } catch { resolve(null); } }
  });
}

/** Resolves true only when the storage actually accepted the write, so the UI can show a truthful status. */
export function saveDraft(d: Draft | null): Promise<boolean> {
  return new Promise((resolve) => {
    const cloud = getTg()?.CloudStorage;
    const json = d ? JSON.stringify({ ...d, savedAt: d.savedAt ?? Date.now() }) : null;
    if (cloud) {
      const done = (err: unknown, ok?: boolean) => resolve(!err && ok !== false);
      if (json) cloud.setItem(KEY, json, done); else cloud.removeItem(KEY, done);
      return;
    }
    try { if (json) localStorage.setItem(KEY, json); else localStorage.removeItem(KEY); resolve(true); } catch { resolve(false); }
  });
}
