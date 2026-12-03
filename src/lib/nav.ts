import { Bell, BellFill, Bookmark, BookmarkFill, Bot, BotFill, Briefcase, BriefcaseFill, CalendarDays, CalendarDaysFill, Compass, CompassFill, Hash, HashFill, Home, HomeFill, MessagesSquare, MessagesSquareFill, Settings, SettingsFill, Trophy, TrophyFill, UserRound, UserRoundFill, Users, UsersFill, type IconType } from "@/components/icons";
import type { Key } from "@/i18n";

export type NavItem = { id: string; href: string; key: Key; short?: Key; icon: IconType; activeIcon: IconType; match?: (path: string) => boolean };

const starts = (p: string) => (path: string) => path === p || path.startsWith(p + "/");

/** Single source of truth for navigation: sidebar (desktop), bottom tab bar (mobile). */
export const NAV: Record<string, NavItem> = {
  home: { id: "home", href: "/home", key: "nav.home", short: "nav.s.home", icon: Home, activeIcon: HomeFill, match: starts("/home") },
  explore: { id: "explore", href: "/explore", key: "nav.explore", short: "nav.s.explore", icon: Compass, activeIcon: CompassFill, match: starts("/explore") },
  channels: { id: "channels", href: "/channels", key: "nav.channels", short: "nav.s.channels", icon: Hash, activeIcon: HashFill, match: starts("/channels") },
  discussions: { id: "discussions", href: "/discussions", key: "nav.discussions", short: "nav.s.discussions", icon: MessagesSquare, activeIcon: MessagesSquareFill, match: starts("/discussions") },
  events: { id: "events", href: "/events", key: "nav.events", short: "nav.s.events", icon: CalendarDays, activeIcon: CalendarDaysFill, match: starts("/events") },
  jobs: { id: "jobs", href: "/jobs", key: "nav.jobs", short: "nav.s.jobs", icon: Briefcase, activeIcon: BriefcaseFill, match: starts("/jobs") },
  leaderboard: { id: "leaderboard", href: "/leaderboard", key: "nav.leaderboard", short: "nav.s.leaderboard", icon: Trophy, activeIcon: TrophyFill, match: starts("/leaderboard") },
  developers: { id: "developers", href: "/developers", key: "nav.developers", short: "nav.s.developers", icon: Users, activeIcon: UsersFill, match: starts("/developers") },
  bookmarks: { id: "bookmarks", href: "/bookmarks", key: "nav.bookmarks", short: "nav.s.bookmarks", icon: Bookmark, activeIcon: BookmarkFill, match: starts("/bookmarks") },
  notifications: { id: "notifications", href: "/notifications", key: "nav.notifications", short: "nav.s.notifications", icon: Bell, activeIcon: BellFill, match: starts("/notifications") },
  ai: { id: "ai", href: "/ai", key: "nav.ai", short: "nav.s.ai", icon: Bot, activeIcon: BotFill, match: starts("/ai") },
  profile: { id: "profile", href: "/profile", key: "nav.profile", short: "nav.s.profile", icon: UserRound, activeIcon: UserRoundFill, match: starts("/profile") },
  settings: { id: "settings", href: "/settings", key: "nav.settings", icon: Settings, activeIcon: SettingsFill, match: starts("/settings") },
};

export const SIDEBAR_MAIN = ["home", "explore", "channels", "discussions", "events", "jobs", "developers", "leaderboard", "bookmarks", "notifications", "ai"].map((k) => NAV[k]);
export const SIDEBAR_FOOT = ["profile", "settings"].map((k) => NAV[k]);
/** Phone tab bar: the five primary destinations. Everything else is reached from Home (sections strip) or Profile. */
export const BOTTOM_TABS = [NAV.home, NAV.explore, NAV.discussions, NAV.notifications, NAV.profile];
/** Secondary sections surfaced on Home and Profile on phones. */
export const SECONDARY = [NAV.channels, NAV.events, NAV.jobs, NAV.developers, NAV.leaderboard, NAV.bookmarks, NAV.ai];
