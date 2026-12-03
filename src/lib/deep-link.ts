import { useUi } from "@/store/ui-store";

/**
 * Routes a Mini App start param (`post_<id>` · `channel_<id>` · `dev_<id>`) to the matching screen.
 * Shared by launch deep links and the in-app QR scanner. Returns false when the param is unknown.
 */
export function routeStartParam(sp: string, push: (href: string) => void): boolean {
  if (sp.startsWith("post_")) { useUi.getState().openPost(sp.slice(5)); return true; }
  if (sp.startsWith("channel_")) { useUi.getState().openChannel(sp.slice(8)); return true; }
  if (sp.startsWith("dev_")) { push(`/developers/${sp.slice(4)}`); return true; }
  return false;
}
