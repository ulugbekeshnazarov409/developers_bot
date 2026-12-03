/** API contract shared by route handlers and the client store. Dates are epoch milliseconds. */
export type Author = { id: string; name: string; username: string | null; role: string; photoUrl: string | null; level: string };

export type Me = {
  id: string; name: string; username: string | null; role: string; level: string; tone: string; language: string;
  stack: string[]; goals: string[]; directions: string[]; headline: string; onboardingStep: number; bio: string; city: string; onboarded: boolean; isAdmin: boolean; photoUrl: string | null; notifyBot: boolean; isPremium: boolean; openToWork: boolean;
  preferences: import("@/lib/prefs-schema").Prefs | null; createdAt: number;
  /** Private to the owner. Filled when the user shares their Telegram contact with the bot. */
  phone: string | null; locationAt: number | null; locationShared: boolean;
};

export type Channel = {
  id: string; name: string; description: string; emoji: string | null; members: number; joined: boolean;
  owner: { id: string; name: string } | null; mine: boolean; posts: number;
};
export type Member = Author & { bio: string; city: string; stack: string[]; reputation: number; following: boolean; level: string; followers: number; followingCount: number; posts: number; comments: number; goals: string[]; createdAt: number; distanceKm: number | null; openToWork: boolean; /** verified GitHub login, if any */ github: string | null };
export type Comment = { id: string; postId: string; author: Author; body: string; createdAt: number };
export type Post = {
  id: string; author: Author; channelId: string; title: string; body: string; tags: string[]; createdAt: number;
  likes: number; liked: boolean; saved: boolean; commentCount: number; solvedCommentId: string | null; kind: PostKind; media: PostMedia[];
};
export type MediaKind = "photo" | "video" | "voice" | "video_note";
/** `url` is a signed, header-less link (usable in <img>/<video>/<audio>). */
export type PostMedia = { id: string; kind: MediaKind; url: string; width: number | null; height: number | null; duration: number | null };
export type PostKind = "question" | "article" | "discussion";
export type FeedKey = "foryou" | "following" | "latest" | "trending" | "question" | "article" | "discussion";
export type EventKind = "meetup" | "workshop" | "hackathon" | "online" | "community";
export type CommunityEvent = { id: string; title: string; place: string; date: number; going: number; rsvp: boolean; kind: EventKind; description: string; /** created by the viewer */ mine: boolean };
export type Explore = { tags: { tag: string; count: number }[]; contributors: Member[]; active: Member[] };
export type ActivityItem = { id: string; type: "post" | "comment"; at: number; post: { id: string; title: string }; excerpt: string };

export type NotificationType = "like" | "comment" | "follow" | "solved" | "tip";
export type AppNotification = { id: string; type: NotificationType; actor: Author; post: { id: string; title: string } | null; read: boolean; createdAt: number };
export type SearchResults = { posts: Post[]; members: Member[]; channels: Channel[] };

/** Launch payload. Comments are loaded lazily per post; posts are cursor-paginated. */
export type Bootstrap = { me: Me; channels: Channel[]; posts: Post[]; nextCursor: string | null; members: Member[]; events: CommunityEvent[]; unread: number };


export type Leaderboard = { period: "week" | "month" | "all"; items: { member: Member; points: number; rank: number; me: boolean }[]; me: { points: number; rank: number } | null };
export type BadgeId = "top10" | "helper" | "popular" | "influencer" | "author" | "talker" | "github" | "supporter" | "firstAnswer" | "firstPost";

export type BotStatus = {
  token: boolean; username: string | null; webhook: string | null; expected: string; matches: boolean; pending: number;
  lastError: { message: string; at: number } | null; paymentsEnabled: boolean; /** members whose chat refused the last message */ unreachable: number;
};

export type ReportTarget = "post" | "comment" | "user";
export type ReportReason = "spam" | "abuse" | "offtopic" | "scam" | "other";
export type AdminReport = {
  targetType: ReportTarget; targetId: string; count: number; reasons: Record<string, number>; notes: string[]; latestAt: number;
  /** null when the target was already deleted */
  target: { title: string | null; excerpt: string; author: { id: string; name: string }; postId: string | null } | null;
};

export type AdminStats = {
  totals: { users: number; posts: number; comments: number; likes: number; channels: number; events: number; activeUsers: number };
  series: { date: string; users: number; posts: number; comments: number }[];
  kinds: { kind: string; count: number }[];
  channels: { id: string; name: string; count: number }[];
  tags: { tag: string; count: number }[];
};

export type AdminUsers = {
  total: number; pageSize: number;
  items: { id: string; name: string; username: string | null; role: string; level: string; photoUrl: string | null; reputation: number; joined: string; posts: number; comments: number }[];
};

/** One 24-hour story. `views` is only filled for the author's own stories. */
export type StoryLink = { url: string; label: string };
export type Story = { id: string; media: PostMedia; caption: string; link: StoryLink | null; highlight: boolean; createdAt: number; expiresAt: number; viewed: boolean; liked: boolean; views: number | null; viewers: { id: string; name: string; photoUrl: string | null }[] | null };
export type StoryViewer = { id: string; name: string; username: string | null; photoUrl: string | null; liked: boolean; at: number };
export type StoryGroup = { author: { id: string; name: string; photoUrl: string | null }; mine: boolean; seen: boolean; stories: Story[] };

export type JobType = "fulltime" | "parttime" | "contract" | "freelance" | "internship";
export type Workplace = "remote" | "hybrid" | "onsite";
export type Job = {
  id: string; title: string; company: string; type: JobType; workplace: Workplace; city: string; level: string;
  salaryMin: number | null; salaryMax: number | null; currency: string; skills: string[]; description: string; applyUrl: string;
  closed: boolean; createdAt: number; expiresAt: number; /** past expiresAt when served */ expired: boolean; owner: Author; mine: boolean;
  /** skills overlapping the viewer's stack */ match: number;
};
