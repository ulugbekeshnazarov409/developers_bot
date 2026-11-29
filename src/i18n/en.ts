import type { Dict } from "./uz";

export const en: Dict = {
  "nav.feed": "Feed", "nav.channels": "Channels", "nav.members": "Members", "nav.profile": "Profile",

  "ob.start": "Get started", "ob.next": "Continue", "ob.finish": "Finish", "ob.skip": "Skip", "ob.back": "Back",
  "ob.welcome.title": "Welcome to the developer community",
  "ob.welcome.sub": "3 quick questions — we'll set up your profile and find channels for you.",
  "ob.welcome.f1.t": "Ask, get answers", "ob.welcome.f1.s": "Experienced developers help out",
  "ob.welcome.f2.t": "Create your own channel", "ob.welcome.f2.s": "Gather a team around a topic",
  "ob.welcome.f3.t": "Secure", "ob.welcome.f3.s": "Sign in with your Telegram account",
  "ob.about.title": "About you", "ob.about.sub": "Your name and main focus.",
  "ob.name": "Name", "ob.name.ph": "e.g. Alex", "ob.role": "Focus",
  "ob.stack.title": "Which technologies?", "ob.stack.sub": "Pick a few — answers will adapt to them.", "ob.selected": "Selected:",
  "ob.level.title": "Level & goals", "ob.level.sub": "How should the bot help you?", "ob.goals": "Goals",
  "ob.tone.title": "Answer style", "ob.tone.sub": "You can change this later in settings.", "ob.tone": "Style", "ob.lang": "Language",
  "ob.setting": "Setting up...", "ob.adapting": "Preparing your profile.", "ob.ready": "All set, {name}!", "ob.moving": "Opening your workspace.",
  "ob.task1": "Saving profile", "ob.task2": "Loading stack context", "ob.task3": "Tuning answer style", "ob.task4": "Preparing workspace",

  "role.web.l": "Web developer", "role.web.d": "React, Next.js, frontend & fullstack",
  "role.mobile.l": "Mobile developer", "role.mobile.d": "React Native, Expo, Swift, Kotlin",
  "role.backend.l": "Backend developer", "role.backend.d": "APIs, databases, realtime",
  "role.ai.l": "AI engineer", "role.ai.d": "LLMs, agents, RAG, tools",
  "role.data.l": "Data / DevOps", "role.data.d": "Pipelines, infra, observability",
  "role.student.l": "Learner", "role.student.d": "Learning to code, first projects",
  "level.junior.l": "Junior", "level.junior.d": "0–2 yrs. Explanations and steps help",
  "level.middle.l": "Middle", "level.middle.d": "2–5 yrs. Short and precise answers",
  "level.senior.l": "Senior", "level.senior.d": "5+ yrs. Architecture and trade-offs",
  "goal.debug.l": "Debugging", "goal.debug.d": "Find the root cause of bugs",
  "goal.review.l": "Code review", "goal.review.d": "Review PRs with a senior eye",
  "goal.build.l": "Build features", "goal.build.d": "Production-ready code from scratch",
  "goal.arch.l": "Architecture", "goal.arch.d": "System design and choices",
  "goal.learn.l": "Learning", "goal.learn.d": "Concepts and best practices",
  "goal.refactor.l": "Refactor", "goal.refactor.d": "Clean up and optimize code",
  "tone.concise.l": "Concise", "tone.concise.d": "Only what's needed, with code",
  "tone.balanced.l": "Balanced", "tone.balanced.d": "Short explanation + code",
  "tone.detailed.l": "Detailed", "tone.detailed.d": "Deep explanations and alternatives",

  "feed.title": "Community", "feed.sub": "Developer community", "feed.all": "All",
  "feed.empty": "Nothing found. Be the first!", "feed.new": "New post", "feed.search": "Search posts",
  "sort.new": "New", "sort.top": "Top", "feed.trending": "Trending tags", "feed.pull": "Pull to refresh", "feed.release": "Release to refresh", "feed.refreshing": "Refreshing...",
  "post.edit": "Edit", "post.delete": "Delete", "post.share": "Share", "post.save": "Save",
  "post.delete.title": "Delete this post?", "post.delete.desc": "The post and all its comments will be permanently removed.", "common.cancel": "Cancel", "common.delete": "Delete",
  "comments": "Comments", "comments.empty": "Be the first to comment.", "comment.ph": "Write a comment...", "comment.send": "Send",
  "composer.new": "New post", "composer.edit": "Edit post", "composer.channel": "Channel", "composer.title": "Title",
  "composer.body": "Your thoughts or question... Use ``` for code.", "composer.tags": "Tags: react, hooks", "composer.publish": "Publish",
  "time.now": "just now", "time.min": "{n} min ago", "time.hour": "{n} h ago", "time.day": "{n} d ago",

  "ch.title": "Channels", "ch.sub": "Join by your interests", "ch.events": "Events", "ch.all": "All channels",
  "ch.footer": "You're in {n} channels", "ch.join": "Join", "ch.joined": "Joined", "ch.going": "I'm going", "ch.goingYes": "Going ✓",
  "ch.noEvents": "No upcoming events", "ch.members": "{n} members", "ch.people": "{n} going",
  "chan.general.n": "General", "chan.general.d": "Chat and news about everything",
  "chan.qa.n": "Q&A", "chan.qa.d": "Questions about code, bugs and architecture",
  "chan.showcase.n": "Showcase", "chan.showcase.d": "Show your project and get feedback",
  "chan.mobile.n": "Mobile", "chan.mobile.d": "React Native, Expo, Swift and Kotlin",
  "chan.ai.n": "AI & LLM", "chan.ai.d": "Agents, RAG, prompts and APIs",
  "chan.jobs.n": "Jobs", "chan.jobs.d": "Openings and collaboration offers",
  "chan.resources.n": "Resources", "chan.resources.d": "Useful articles, courses and libraries",

  "mem.title": "Members", "mem.sub": "{n}+ developers", "mem.search": "Name, stack or city", "mem.empty": "Nobody found",
  "mem.follow": "Follow", "mem.following": "Following",

  "prof.title": "Profile", "prof.posts": "Posts", "prof.likes": "Likes", "prof.channels": "Channels", "prof.follows": "Following",
  "prof.myPosts": "My posts", "prof.noPosts": "No posts yet", "prof.noPostsHint": "Tap «+» in the feed to write your first post",
  "prof.saved": "Saved", "prof.noSaved": "No saved posts", "prof.stats": "{likes} likes · {comments} comments",
  "prof.settings": "Settings", "prof.haptics": "Haptic feedback", "prof.theme": "Theme", "prof.language": "Language",
  "theme.system": "Auto", "theme.light": "Light", "theme.dark": "Dark",
  "prof.redo": "Restart onboarding", "prof.deleteAcc": "Delete account",
  "prof.deleteTitle": "Delete your account?", "prof.deleteDesc": "All posts, comments and likes will be removed. This can't be undone.",
  "prof.edit": "Edit profile", "prof.name": "Name", "prof.city": "City", "prof.bio": "A few words about you", "prof.verified": "Verified via Telegram",

  
  
  
  "md.copy": "Copy", "md.copied": "Copied",
  
  
  
  
  

  "view.list": "List", "view.grid": "Grid", "mem.top": "Top members", "ch.joinedBadge": "Joined",
  "ed.write": "Write", "ed.markdown": "Markdown", "ed.preview": "Preview", "ed.placeholder": "Write... «/» for commands",
  "ed.bold": "Bold", "ed.italic": "Italic", "ed.strike": "Strikethrough", "ed.code": "Code", "ed.link": "Link", "ed.linkUrl": "https://...", "ed.apply": "Apply", "ed.unlink": "Remove link",
  "ed.image": "Image", "ed.imageUrl": "Image URL", "ed.quote": "Quote", "ed.bullet": "Bullet list", "ed.ordered": "Numbered list", "ed.task": "Task list", "ed.codeblock": "Code block",
  "ed.table": "Table", "ed.divider": "Divider", "ed.emoji": "Emoji", "ed.undo": "Undo", "ed.redo": "Redo", "ed.heading": "Heading", "ed.paragraph": "Paragraph", "ed.h1": "Heading 1", "ed.h2": "Heading 2", "ed.h3": "Heading 3",
  "ed.emojiSearch": "Search emoji", "ed.recent": "Recent", "ed.clear": "Clear formatting", "ed.selectAll": "Select all", "ed.copyMd": "Copy Markdown", "ed.copied": "Copied", "ed.insert": "Insert", "ed.format": "Format", "ed.lists": "Lists",
  "ed.chars": "{n} chars", "ed.slashEmpty": "No command found", "ed.lang": "Language", "ed.mdHint": "Pure Markdown — edits sync with «Write».", "ed.previewEmpty": "Nothing yet", "ed.blocks": "Blocks",
  "composer.tagsEmpty": "No tags — type and press Enter", "composer.channelSearch": "Search channel", "post.menu": "Actions", "post.copyLink": "Copy link", "post.open": "Open", "post.unsave": "Remove from saved", "post.like": "Like", "post.unlike": "Unlike",
  "notif.title": "Notifications", "notif.empty": "Nothing new yet", "notif.like": "{name} liked your post", "notif.comment": "{name} commented on your post", "notif.follow": "{name} started following you", "notif.solved": "{name} marked your answer as the solution", "notif.markRead": "Mark all as read",
  "search.title": "Search", "search.ph": "Post, member or channel", "search.posts": "Posts", "search.members": "Members", "search.channels": "Channels", "search.empty": "Nothing found", "search.recent": "Recent searches", "search.clear": "Clear", "search.hint": "Type at least 2 characters",
  "solution.badge": "Solution", "solution.mark": "Mark as solution", "solution.unmark": "Unmark solution", "post.solved": "Solved", "feed.loadingMore": "Loading...", "feed.end": "You're all caught up",
  "nav.create": "Create",
  "chx.new": "New channel", "chx.name": "Channel name", "chx.desc": "Description (what is it about?)", "chx.emoji": "Icon", "chx.create": "Create channel", "chx.mine": "My channels", "chx.discover": "Discover",
  "chx.owner": "Owner: {name}", "chx.leave": "Leave", "chx.viewPosts": "View posts", "chx.edit": "Edit channel", "chx.delete": "Delete channel", "chx.deleteTitle": "Delete this channel?", "chx.deleteDesc": "Only channels without posts can be deleted.",
  "chx.hint": "Create a channel for your interest — others find it by search, join and post in it.", "chx.search": "Search channels", "chx.share": "Share channel", "chx.empty": "No channels found", "chx.limit": "You can create up to 5 channels", "chx.taken": "A channel with this name exists",
  "chx.posts": "{n} posts", "chx.official": "Official",
  "prof.account": "Account", "prof.username": "Username", "prof.activity": "Activity", "prof.preferences": "Preferences", "prof.telegram": "Telegram", "prof.about": "Bio", "prof.notSet": "Not set", "prof.myChannels": "My channels",
  "prof.openBot": "Open bot", "prof.invite": "Invite friends", "prof.homescreen": "Add to Home Screen", "prof.notifyBot": "Bot messages", "prof.notifyBotHint": "Likes, comments and news arrive in Telegram", "prof.premium": "Telegram Premium",
  "prof.followers": "Followers", "prof.following": "Following", "prof.joined": "Joined channels",
  "feed.options": "View & sort", "feed.tag": "Tag", "common.ok": "OK", "common.close": "Close", "common.done": "Done", "bot.open": "Open",
  "err.network": "Network error", "err.telegram": "Open inside Telegram", "err.load": "Couldn't load", "err.retry": "Try again",
};
