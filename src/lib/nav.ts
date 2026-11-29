import { Bell, Bookmark, Bot, CalendarDays, Compass, Hash, Home, MessagesSquare, Settings, UserRound, Users, type LucideIcon } from "lucide-react";
import type { Key } from "@/i18n";

export type NavItem = { id: string; href: string; key: Key; icon: LucideIcon; match?: (path: string) => boolean };

const starts = (p: string) => (path: string) => path === p || path.startsWith(p + "/");

/** Single source of truth for navigation: sidebar (desktop), bottom bar + "More" sheet (mobile). */
export const NAV: Record<string, NavItem> = {
  home: { id: "home", href: "/home", key: "nav.home", icon: Home, match: starts("/home") },
  explore: { id: "explore", href: "/explore", key: "nav.explore", icon: Compass, match: starts("/explore") },
  channels: { id: "channels", href: "/channels", key: "nav.channels", icon: Hash, match: starts("/channels") },
  discussions: { id: "discussions", href: "/discussions", key: "nav.discussions", icon: MessagesSquare, match: starts("/discussions") },
  events: { id: "events", href: "/events", key: "nav.events", icon: CalendarDays, match: starts("/events") },
  developers: { id: "developers", href: "/developers", key: "nav.developers", icon: Users, match: starts("/developers") },
  bookmarks: { id: "bookmarks", href: "/bookmarks", key: "nav.bookmarks", icon: Bookmark, match: starts("/bookmarks") },
  notifications: { id: "notifications", href: "/notifications", key: "nav.notifications", icon: Bell, match: starts("/notifications") },
  ai: { id: "ai", href: "/ai", key: "nav.ai", icon: Bot, match: starts("/ai") },
  profile: { id: "profile", href: "/profile", key: "nav.profile", icon: UserRound, match: starts("/profile") },
  settings: { id: "settings", href: "/settings", key: "nav.settings", icon: Settings, match: starts("/settings") },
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
