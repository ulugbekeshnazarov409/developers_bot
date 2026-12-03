"use client";
import { useEffect } from "react";
import { authHeaders } from "@/lib/api";
import type { Comment } from "@/lib/types";
import { useCommunity } from "@/store/community-store";
import { useUi } from "@/store/ui-store";

type Handlers = { unread: (d: { n: number }) => void; feed: () => void; comments: (d: { postId: string; items: Comment[]; since: number }) => void };

/** Minimal SSE parser over fetch (EventSource can't send our Telegram auth header). */
async function consume(res: Response, on: (event: string, data: string) => void) {
  const reader = res.body!.pipeThrough(new TextDecoderStream()).getReader();
  let buf = "";
  for (;;) {
    const { done, value } = await reader.read();
    if (done) return;
    buf += value;
    let i: number;
    while ((i = buf.indexOf("\n\n")) >= 0) {
      const block = buf.slice(0, i); buf = buf.slice(i + 2);
      let event = "message", data = "";
      for (const line of block.split("\n")) {
        if (line.startsWith("event: ")) event = line.slice(7);
        else if (line.startsWith("data: ")) data += line.slice(6);
      }
      if (data) on(event, data);
    }
  }
}

/**
 * Keeps one realtime stream open while the app is visible: unread badge, new comments on the open
 * thread and a "new posts" ping. Reconnects after each server-side rotation; backs off on errors and
 * falls back to a slow unread poll when streaming isn't possible (e.g. a buffering proxy).
 */
export function useLive(enabled: boolean) {
  const postId = useUi((s) => s.postId);
  useEffect(() => {
    if (!enabled) return;
    const ctl = new AbortController();
    const st = useCommunity.getState;
    const h: Handlers = {
      unread: (d) => st().setUnread(d.n),
      feed: () => useCommunity.setState((s) => ({ feedPing: s.feedPing + 1 })),
      comments: (d) => { since = d.since; st().ingestComments(d.postId, d.items); },
    };
    let since = Date.now();
    let fails = 0;
    let poll: ReturnType<typeof setInterval> | undefined;

    const run = async () => {
      while (!ctl.signal.aborted) {
        if (document.visibilityState !== "visible") { await new Promise<void>((r) => document.addEventListener("visibilitychange", () => r(), { once: true, signal: ctl.signal })); continue; }
        const started = Date.now();
        try {
          const q = new URLSearchParams({ since: String(since) });
          if (postId) q.set("post", postId);
          const res = await fetch(`/api/live?${q}`, { headers: authHeaders(), signal: ctl.signal, cache: "no-store" });
          if (!res.ok || !res.body) throw new Error(String(res.status));
          await consume(res, (ev, data) => { const fn = h[ev as keyof Handlers] as ((d: unknown) => void) | undefined; if (fn) fn(JSON.parse(data)); });
          // a stream that ends almost immediately is a buffering proxy, not a rotation
          fails = Date.now() - started < 3000 ? fails + 1 : 0;
        } catch { if (ctl.signal.aborted) return; fails++; }
        if (fails >= 4) { // give up on streaming: poll the badge instead
          poll = setInterval(() => { if (document.visibilityState === "visible") void st().refreshUnread(); }, 20_000);
          return;
        }
        if (fails) await new Promise((r) => setTimeout(r, Math.min(30_000, 1000 * 2 ** fails)));
      }
    };
    void run();
    return () => { ctl.abort(); clearInterval(poll); };
  }, [enabled, postId]);
}
