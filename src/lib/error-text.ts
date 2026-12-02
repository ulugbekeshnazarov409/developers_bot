import { tNow } from "@/i18n";
import { ApiError } from "@/lib/api";

/** Human message for any failed request; raw server codes ("validation", "internal", …) never reach the UI. */
export function errorText(e: unknown): string {
  if (!(e instanceof ApiError)) return tNow("err.network");
  if (e.status === 401) return tNow("err.session");
  if (e.status === 400 && e.message === "validation") {
    const field = e.issues[0]?.path.split(".")[0];
    if (field === "title") return tNow("err.v.title");
    if (field === "body") return tNow("err.v.body");
    if (field === "tags") return tNow("err.v.tags");
    return tNow("err.validation");
  }
  if (e.status === 404) return tNow("err.notFound");
  if (e.status === 429) return tNow("err.rate");
  if (e.status >= 500) return tNow("err.server");
  return e.message;
}
