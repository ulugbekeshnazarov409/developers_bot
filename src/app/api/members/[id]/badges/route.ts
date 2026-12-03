import { requireUser } from "@/lib/server/auth";
import { badgesFor } from "@/lib/server/badges";
import { route } from "@/lib/server/http";

/** Achievement badges for a member (`me` for yourself). */
export const GET = route<{ id: string }>(async (req, { id }) => {
  const me = await requireUser(req);
  return { badges: await badgesFor(id === "me" ? me.id : id) };
});
