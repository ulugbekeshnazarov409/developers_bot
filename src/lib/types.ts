/** API contract shared by route handlers and the client store. Dates are epoch milliseconds. */
export type Author = { id: string; name: string; username: string | null; role: string };

export type Me = {
  id: string; name: string; username: string | null; role: string; level: string; tone: string; language: string;
  stack: string[]; goals: string[]; bio: string; city: string; onboarded: boolean; isAdmin: boolean;
};

export type Channel = { id: string; name: string; description: string; members: number; joined: boolean };
export type Member = Author & { bio: string; city: string; stack: string[]; reputation: number; following: boolean };
export type Comment = { id: string; postId: string; author: Author; body: string; createdAt: number };
export type Post = {
  id: string; author: Author; channelId: string; title: string; body: string; tags: string[]; createdAt: number;
  likes: number; liked: boolean; saved: boolean; commentCount: number;
};
export type CommunityEvent = { id: string; title: string; place: string; date: number; going: number; rsvp: boolean };

export type Bootstrap = { me: Me; channels: Channel[]; posts: Post[]; comments: Comment[]; members: Member[]; events: CommunityEvent[] };
