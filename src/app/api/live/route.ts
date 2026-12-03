import { db } from "@/lib/db";
import { requireUser } from "@/lib/server/auth";
import { route } from "@/lib/server/http";
import { commentInclude, toComment } from "@/lib/server/serialize";

/**
 * Server-Sent Events: one connection replaces the client's polling for the unread badge, the open
 * thread's comments and "new posts" in the feed.
 *
 * Built for serverless (Vercel): there is no shared in-memory bus between instances, so the stream
 * checks Postgres every few seconds with three indexed, tiny queries and pushes only *changes*. Each
 * connection lives ~55 s and then ends; the client reconnects at once, resuming from its cursors.
 *   ?post=<id>       thread to watch for new comments
 *   ?since=<ms>      only comments created after this instant
 */
export const maxDuration = 60;
const TICK_MS = 3500;
const LIFE_MS = 55_000;

export const GET = route(async (req) => {
  const me = await requireUser(req);
  const url = new URL(req.url);
  const postId = url.searchParams.get("post");
  let since = new Date(Number(url.searchParams.get("since")) || Date.now());
  const enc = new TextEncoder();

  let lastUnread = -1;
  let lastPost: string | null = null;
  let timer: ReturnType<typeof setTimeout> | undefined;
  let closed = false;

  const stream = new ReadableStream<Uint8Array>({
    start(ctl) {
      const send = (event: string, data: unknown) => { if (!closed) ctl.enqueue(enc.encode(`event: ${event}\ndata: ${JSON.stringify(data)}\n\n`)); };
      const end = () => { if (closed) return; closed = true; clearTimeout(timer); try { ctl.close(); } catch { /* already closed */ } };
      const born = Date.now();
      req.signal.addEventListener("abort", end);
      ctl.enqueue(enc.encode("retry: 1500\n\n"));

      const tick = async () => {
        if (closed) return;
        try {
          const [unread, newest, comments] = await Promise.all([
            db.notification.count({ where: { userId: me.id, readAt: null } }),
            db.post.findFirst({ orderBy: [{ createdAt: "desc" }, { id: "desc" }], select: { id: true } }),
            postId ? db.comment.findMany({ where: { postId, createdAt: { gt: since } }, orderBy: { createdAt: "asc" }, take: 50, include: commentInclude }) : Promise.resolve([]),
          ]);
          if (unread !== lastUnread) { lastUnread = unread; send("unread", { n: unread }); }
          if (newest && newest.id !== lastPost) { if (lastPost !== null) send("feed", { latest: newest.id }); lastPost = newest.id; }
          if (comments.length) { since = comments[comments.length - 1].createdAt; send("comments", { postId, items: comments.map(toComment), since: since.getTime() }); }
          else send("ping", { t: Date.now() }); // keeps proxies from timing out idle connections
        } catch (e) { console.error("[live]", e); }
        if (Date.now() - born > LIFE_MS) end();
        else timer = setTimeout(tick, TICK_MS);
      };
      void tick();
    },
    cancel() { closed = true; clearTimeout(timer); },
  });

  return new Response(stream, {
    headers: { "content-type": "text/event-stream; charset=utf-8", "cache-control": "no-store, no-transform", connection: "keep-alive", "x-accel-buffering": "no" },
  });
});
