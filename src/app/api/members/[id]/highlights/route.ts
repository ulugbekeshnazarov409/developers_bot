import { db } from "@/lib/db";
import { requireUser } from "@/lib/server/auth";
import { route } from "@/lib/server/http";
import { storyInclude, toStory, viewerStacks } from "@/lib/server/stories";
import type { Story } from "@/lib/types";

/** A member's highlighted stories, newest first (`me` for your own). */
export const GET = route<{ id: string }>(async (req, { id }): Promise<{ stories: Story[] }> => {
  const me = await requireUser(req);
  const authorId = id === "me" ? me.id : id;
  const rows = await db.story.findMany({ where: { authorId, highlight: true }, orderBy: { createdAt: "desc" }, take: 30, include: storyInclude(me.id) });
  const stack = authorId === me.id ? await viewerStacks(rows.map((r) => r.id)) : undefined;
  return { stories: rows.map((r) => toStory(r, me.id, stack)) };
});
