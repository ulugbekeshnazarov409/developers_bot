import { requireUser, type Viewer } from "./auth";
import { route } from "./http";

/** Builds idempotent PUT (set) / DELETE (unset) handlers for relation rows like likes, saves, joins. */
export function relation<P extends Record<string, string>>(ops: {
  set: (viewer: Viewer, params: P) => Promise<unknown>;
  unset: (viewer: Viewer, params: P) => Promise<unknown>;
}) {
  return {
    PUT: route<P>(async (req, p) => { await ops.set(await requireUser(req), p); return { ok: true }; }),
    DELETE: route<P>(async (req, p) => { await ops.unset(await requireUser(req), p); return { ok: true }; }),
  };
}
