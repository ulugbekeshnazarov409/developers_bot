import type { Prisma } from "@/generated/prisma/client";
import type { Author, Comment, CommunityEvent, Me, Member, Post } from "@/lib/types";
import { isAdmin, type Viewer } from "./auth";
import { mediaUrl } from "./media";

export const authorSelect = { id: true, name: true, username: true, role: true, photoUrl: true, level: true } satisfies Prisma.UserSelect;

export const postInclude = (viewerId: string) =>
  ({
    author: { select: authorSelect },
    _count: { select: { likes: true, comments: true } },
    likes: { where: { userId: viewerId }, select: { userId: true } },
    saves: { where: { userId: viewerId }, select: { userId: true } },
    media: { orderBy: { createdAt: "asc" }, select: { id: true, kind: true, width: true, height: true, duration: true } },
  }) satisfies Prisma.PostInclude;

type PostRow = Prisma.PostGetPayload<{ include: ReturnType<typeof postInclude> }>;

export const toPost = (p: PostRow): Post => ({
  id: p.id, author: p.author, channelId: p.channelId, title: p.title, body: p.body, tags: p.tags,
  createdAt: p.createdAt.getTime(), likes: p._count.likes, liked: p.likes.length > 0, saved: p.saves.length > 0, commentCount: p._count.comments, solvedCommentId: p.solvedCommentId, media: p.media.map((m) => ({ id: m.id, kind: m.kind as import("@/lib/types").MediaKind, url: mediaUrl(m.id), width: m.width, height: m.height, duration: m.duration })), kind: p.kind as import("@/lib/types").PostKind,
});

export const commentInclude = { author: { select: authorSelect } } satisfies Prisma.CommentInclude;
type CommentRow = Prisma.CommentGetPayload<{ include: typeof commentInclude }>;
export const toComment = (c: CommentRow): Comment => ({ id: c.id, postId: c.postId, author: c.author, body: c.body, createdAt: c.createdAt.getTime() });

export const toMe = (u: Viewer): Me => ({
  id: u.id, name: u.name, username: u.username, role: u.role, level: u.level, tone: u.tone, language: u.language,
  stack: u.stack, goals: u.goals, directions: u.directions, headline: u.headline, onboardingStep: u.onboardingStep, bio: u.bio, city: u.city, onboarded: u.onboarded, isAdmin: isAdmin(u),
  photoUrl: u.photoUrl, notifyBot: u.notifyBot, isPremium: u.isPremium, openToWork: u.openToWork,
  preferences: (u.preferences as import("@/lib/prefs-schema").Prefs | null) ?? null, createdAt: u.createdAt.getTime(),
  phone: u.phone, locationAt: u.locationAt?.getTime() ?? null, locationShared: u.locationShared,
});

type MemberRow = Prisma.UserGetPayload<{ select: typeof authorSelect & { bio: true; city: true; stack: true; reputation: true; level: true; goals: true; createdAt: true; latitude: true; longitude: true; locationShared: true; openToWork: true; githubLogin: true; githubVerified: true; _count: { select: { posts: true; followers: true; following: true; comments: true } }; followers: { select: { followerId: true } } } }>;
export const memberSelect = (viewerId: string) =>
  ({
    ...authorSelect, bio: true, city: true, stack: true, reputation: true, level: true, goals: true, createdAt: true, latitude: true, longitude: true, locationShared: true, openToWork: true, githubLogin: true, githubVerified: true,
    _count: { select: { posts: true, followers: true, following: true, comments: true } },
    followers: { where: { followerId: viewerId }, select: { followerId: true } },
  }) satisfies Prisma.UserSelect;
export type GeoPoint = { latitude: number; longitude: number };
/** Great-circle distance in km (haversine). */
export function distanceKm(a: GeoPoint, b: GeoPoint) {
  const r = (d: number) => (d * Math.PI) / 180;
  const h = Math.sin(r(b.latitude - a.latitude) / 2) ** 2 + Math.cos(r(a.latitude)) * Math.cos(r(b.latitude)) * Math.sin(r(b.longitude - a.longitude) / 2) ** 2;
  return 2 * 6371 * Math.asin(Math.sqrt(h));
}
/** Distance is only exposed when the other person opted in; rounded so it can't be used to triangulate. */
const memberDistance = (u: MemberRow, origin?: GeoPoint | null) =>
  origin && u.locationShared && u.latitude != null && u.longitude != null ? Math.max(1, Math.round(distanceKm(origin, { latitude: u.latitude, longitude: u.longitude }))) : null;
export const toMember = (u: MemberRow, origin?: GeoPoint | null): Member => ({
  distanceKm: memberDistance(u, origin),
  id: u.id, name: u.name, username: u.username, role: u.role, photoUrl: u.photoUrl, bio: u.bio, city: u.city, stack: u.stack,
  reputation: u.reputation + u._count.posts * 10, following: u.followers.length > 0, level: u.level, followers: u._count.followers, followingCount: u._count.following, posts: u._count.posts, comments: u._count.comments, goals: u.goals, createdAt: u.createdAt.getTime(),
  openToWork: u.openToWork, github: u.githubVerified ? u.githubLogin : null,
});

export const toEvent = (e: { id: string; title: string; place: string; date: Date; kind: string; description: string; ownerId: string | null; _count: { rsvps: number }; rsvps: unknown[] }, viewerId?: string): CommunityEvent => ({
  id: e.id, title: e.title, place: e.place, date: e.date.getTime(), going: e._count.rsvps, rsvp: e.rsvps.length > 0,
  kind: e.kind as CommunityEvent["kind"], description: e.description, mine: !!viewerId && e.ownerId === viewerId,
});
export const eventInclude = (viewerId: string) =>
  ({ _count: { select: { rsvps: true } }, rsvps: { where: { userId: viewerId }, select: { userId: true } } }) satisfies Prisma.EventInclude;

export type { Author };

export const notificationInclude = { actor: { select: authorSelect }, post: { select: { id: true, title: true } } } satisfies Prisma.NotificationInclude;
type NotificationRow = Prisma.NotificationGetPayload<{ include: typeof notificationInclude }>;
export const toNotification = (n: NotificationRow): import("@/lib/types").AppNotification => ({
  id: n.id, type: n.type as import("@/lib/types").NotificationType, actor: n.actor, post: n.post, read: !!n.readAt, createdAt: n.createdAt.getTime(),
});

export const channelInclude = (viewerId: string) =>
  ({
    _count: { select: { memberships: true, posts: true } },
    memberships: { where: { userId: viewerId }, select: { userId: true } },
    owner: { select: { id: true, name: true } },
  }) satisfies Prisma.ChannelInclude;
type ChannelRow = Prisma.ChannelGetPayload<{ include: ReturnType<typeof channelInclude> }>;
export const toChannel = (c: ChannelRow, viewerId: string): import("@/lib/types").Channel => ({
  id: c.id, name: c.name, description: c.description, emoji: c.emoji, members: c._count.memberships, joined: c.memberships.length > 0,
  owner: c.owner, mine: c.ownerId === viewerId, posts: c._count.posts,
});
