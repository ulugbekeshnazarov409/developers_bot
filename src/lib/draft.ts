import { getTg } from "@/lib/telegram";

/** Post drafts live in Telegram CloudStorage (synced across the user's devices), falling back to localStorage. */
export type Draft = { channelId: string; title: string; body: string; tags: string[] };
const KEY = "post-draft";

export function loadDraft(): Promise<Draft | null> {
  return new Promise((resolve) => {
    const parse = (v?: string | null) => { try { resolve(v ? (JSON.parse(v) as Draft) : null); } catch { resolve(null); } };
    const cloud = getTg()?.CloudStorage;
    if (cloud) cloud.getItem(KEY, (err, v) => (err ? resolve(null) : parse(v)));
    else { try { parse(localStorage.getItem(KEY)); } catch { resolve(null); } }
  });
}

export function saveDraft(d: Draft | null) {
  const cloud = getTg()?.CloudStorage;
  const json = d ? JSON.stringify(d) : null;
  if (cloud) { if (json) cloud.setItem(KEY, json); else cloud.removeItem(KEY); return; }
  try { if (json) localStorage.setItem(KEY, json); else localStorage.removeItem(KEY); } catch { /* private mode */ }
}
