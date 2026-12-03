import { getTg } from "@/lib/telegram";

export type ApiIssue = { path: string; message: string };
export class ApiError extends Error {
  constructor(public status: number, message: string, public issues: ApiIssue[] = []) { super(message); }
}

/** Stable per-browser identity used only outside Telegram (the server accepts it in dev / when ALLOW_DEV_AUTH=true). */
function devId(): string {
  try {
    let id = localStorage.getItem("devbot-dev-id");
    if (!id) { id = crypto.randomUUID(); localStorage.setItem("devbot-dev-id", id); }
    return id;
  } catch { return "anonymous"; }
}

/** Auth headers for raw `fetch` calls (streaming) that can't go through `api()`. */
export function authHeaders(init?: HeadersInit): Headers {
  const headers = new Headers(init);
  const initData = getTg()?.initData;
  if (initData) headers.set("x-telegram-init-data", initData);
  else headers.set("x-dev-user", devId());
  return headers;
}

export async function api<T = unknown>(path: string, init: RequestInit & { json?: unknown } = {}): Promise<T> {
  const headers = authHeaders(init.headers);
  if (init.json !== undefined) { headers.set("content-type", "application/json"); init.body = JSON.stringify(init.json); }

  const res = await fetch(`/api${path}`, { ...init, headers });
  if (!res.ok) {
    const err = (await res.json().catch(() => ({}))) as { error?: string; issues?: ApiIssue[] };
    throw new ApiError(res.status, err.error ?? res.statusText, err.issues ?? []);
  }
  return res.json() as Promise<T>;
}
