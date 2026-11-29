import { config } from "dotenv";
import { PrismaPg } from "@prisma/adapter-pg";
import { PrismaClient } from "../src/generated/prisma/client";
import { CHANNELS, COMMENTS, EVENTS, MEMBERS, POSTS } from "./seed-data";

config({ path: [".env.local", ".env"] });

const db = new PrismaClient({ adapter: new PrismaPg({ connectionString: process.env.DATABASE_URL }) });

async function main() {
  for (const [i, c] of CHANNELS.entries()) {
    await db.channel.upsert({ where: { id: c.id }, update: { name: c.name, description: c.description, sortOrder: i }, create: { id: c.id, name: c.name, description: c.description, sortOrder: i } });
  }

  // Seed members use negative telegram ids and fixed ids so the script is idempotent.
  for (const [i, m] of MEMBERS.entries()) {
    const data = { name: m.name, role: m.role, bio: m.bio, city: m.city, stack: m.stack, reputation: m.reputation, onboarded: true, isSeed: true };
    await db.user.upsert({ where: { id: `seed-${m.id}` }, update: data, create: { id: `seed-${m.id}`, telegramId: BigInt(-(i + 1)), ...data } });
    for (const c of CHANNELS.slice(0, 2 + (i % 4))) {
      await db.membership.upsert({ where: { userId_channelId: { userId: `seed-${m.id}`, channelId: c.id } }, update: {}, create: { userId: `seed-${m.id}`, channelId: c.id } });
    }
  }

  for (const p of POSTS) {
    const id = `seed-${p.id}`;
    const kind = p.channelId === "qa" ? "question" : ["showcase", "resources"].includes(p.channelId) ? "article" : "discussion";
    const data = { authorId: `seed-${p.authorId}`, channelId: p.channelId, title: p.title, body: p.body, tags: p.tags, kind, createdAt: new Date(p.createdAt) };
    await db.post.upsert({ where: { id }, update: { kind }, create: { id, ...data } });
    // Likes from a deterministic subset of seed members (proportional to the demo like count).
    const n = Math.min(MEMBERS.length, Math.max(1, Math.round(p.likes / 10)));
    for (const m of MEMBERS.slice(0, n)) {
      await db.like.upsert({ where: { userId_postId: { userId: `seed-${m.id}`, postId: id } }, update: {}, create: { userId: `seed-${m.id}`, postId: id } });
    }
    for (const c of COMMENTS[p.id] ?? []) {
      await db.comment.upsert({ where: { id: `seed-${c.id}` }, update: {}, create: { id: `seed-${c.id}`, postId: id, authorId: `seed-${c.authorId}`, body: c.body, createdAt: new Date(c.createdAt) } });
    }
  }

  for (const e of EVENTS) {
    await db.event.upsert({ where: { id: `seed-${e.id}` }, update: {}, create: { id: `seed-${e.id}`, title: e.title, place: e.place, date: new Date(e.date), kind: e.kind, description: e.description } });
    for (const m of MEMBERS.slice(0, 3)) {
      await db.rsvp.upsert({ where: { userId_eventId: { userId: `seed-${m.id}`, eventId: `seed-${e.id}` } }, update: {}, create: { userId: `seed-${m.id}`, eventId: `seed-${e.id}` } });
    }
  }
  console.log("Seeded:", { channels: CHANNELS.length, members: MEMBERS.length, posts: POSTS.length, events: EVENTS.length });
}

main().catch((e) => { console.error(e); process.exit(1); }).finally(() => db.$disconnect());
