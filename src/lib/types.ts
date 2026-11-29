/** API contract shared by route handlers and the client store. Dates are epoch milliseconds. */
export type Author = { id: string; name: string; username: string | null; role: string; photoUrl: string | null };

export type Me = {
  id: string; name: string; username: string | null; role: string; level: string; tone: string; language: string;
  stack: string[]; goals: string[]; bio: string; city: string; onboarded: boolean; isAdmin: boolean; photoUrl: string | null; notifyBot: boolean; isPremium: boolean;
};

export type Channel = {
  id: string; name: string; description: string; emoji: string | null; members: number; joined: boolean;
  owner: { id: string; name: string } | null; mine: boolean; posts: number;
};
export type Member = Author & { bio: string; city: string; stack: string[]; reputation: number; following: boolean };
export type Comment = { id: string; postId: string; author: Author; body: string; createdAt: number };
export type Post = {
  id: string; author: Author; channelId: string; title: string; body: string; tags: string[]; createdAt: number;
  likes: number; liked: boolean; saved: boolean; commentCount: number; solvedCommentId: string | null;
};
export type CommunityEvent = { id: string; title: string; place: string; date: number; going: number; rsvp: boolean };

export type NotificationType = "like" | "comment" | "follow" | "solved";
export type AppNotification = { id: string; type: NotificationType; actor: Author; post: { id: string; title: string } | null; read: boolean; createdAt: number };
export type SearchResults = { posts: Post[]; members: Member[]; channels: Channel[] };

/** Launch payload. Comments are loaded lazily per post; posts are cursor-paginated. */
export type Bootstrap = { me: Me; channels: Channel[]; posts: Post[]; nextCursor: string | null; members: Member[]; events: CommunityEvent[]; unread: number };
