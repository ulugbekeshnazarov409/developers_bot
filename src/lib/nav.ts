import { Bell, BellFill, Bookmark, BookmarkFill, Bot, BotFill, CalendarDays, CalendarDaysFill, Compass, CompassFill, Hash, HashFill, Home, HomeFill, MessagesSquare, MessagesSquareFill, Settings, SettingsFill, UserRound, UserRoundFill, Users, UsersFill, type IconType } from "@/components/icons";
import type { Key } from "@/i18n";

export type NavItem = { id: string; href: string; key: Key; short?: Key; icon: IconType; activeIcon: IconType; match?: (path: string) => boolean };

const starts = (p: string) => (path: string) => path === p || path.startsWith(p + "/");

/** Single source of truth for navigation: sidebar (desktop), bottom bar + "More" sheet (mobile). */
export const NAV: Record<string, NavItem> = {
  home: { id: "home", href: "/home", key: "nav.home", short: "nav.s.home", icon: Home, activeIcon: HomeFill, match: starts("/home") },
  explore: { id: "explore", href: "/explore", key: "nav.explore", short: "nav.s.explore", icon: Compass, activeIcon: CompassFill, match: starts("/explore") },
  channels: { id: "channels", href: "/channels", key: "nav.channels", icon: Hash, activeIcon: HashFill, match: starts("/channels") },
  discussions: { id: "discussions", href: "/discussions", key: "nav.discussions", icon: MessagesSquare, activeIcon: MessagesSquareFill, match: starts("/discussions") },
  events: { id: "events", href: "/events", key: "nav.events", icon: CalendarDays, activeIcon: CalendarDaysFill, match: starts("/events") },
  developers: { id: "developers", href: "/developers", key: "nav.developers", icon: Users, activeIcon: UsersFill, match: starts("/developers") },
  bookmarks: { id: "bookmarks", href: "/bookmarks", key: "nav.bookmarks", icon: Bookmark, activeIcon: BookmarkFill, match: starts("/bookmarks") },
  notifications: { id: "notifications", href: "/notifications", key: "nav.notifications", short: "nav.s.notifications", icon: Bell, activeIcon: BellFill, match: starts("/notifications") },
  ai: { id: "ai", href: "/ai", key: "nav.ai", icon: Bot, activeIcon: BotFill, match: starts("/ai") },
  profile: { id: "profile", href: "/profile", key: "nav.profile", icon: UserRound, activeIcon: UserRoundFill, match: starts("/profile") },
  settings: { id: "settings", href: "/settings", key: "nav.settings", icon: Settings, activeIcon: SettingsFill, match: starts("/settings") },
};

export const SIDEBAR_MAIN = ["home", "explore", "channels", "discussions", "events", "developers", "bookmarks", "notifications", "ai"].map((k) => NAV[k]);
export const SIDEBAR_FOOT = ["profile", "settings"].map((k) => NAV[k]);
/** Bottom bar: two destinations, the create action in the centre, notifications and "More". */
export const BOTTOM_LEFT = [NAV.home, NAV.explore];
export const MORE_GROUPS: NavItem[][] = [
  [NAV.channels, NAV.discussions, NAV.events, NAV.developers],
  [NAV.bookmarks, NAV.ai],
  [NAV.profile, NAV.settings],
];
