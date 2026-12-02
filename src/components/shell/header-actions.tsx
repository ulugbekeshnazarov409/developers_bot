"use client";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { Bell, Monitor, Moon, Palette, Search, Settings, Sun, Type, UserRound } from "@/components/icons";
import { Avatar } from "@/components/kit/avatar";
import { Kbd } from "@/components/ui/kbd";
import { DropdownMenu, DropdownMenuContent, DropdownMenuGroup, DropdownMenuItem, DropdownMenuLabel, DropdownMenuRadioGroup, DropdownMenuRadioItem, DropdownMenuSeparator, DropdownMenuTrigger } from "@/components/ui/dropdown-menu";
import { useT } from "@/i18n";
import type { Prefs } from "@/lib/prefs-schema";
import { transitionTheme } from "@/lib/theme";
import { cn } from "@/lib/utils";
import { useCommunity } from "@/store/community-store";
import { usePrefs } from "@/store/prefs-store";
import { useUi } from "@/store/ui-store";
import { UnreadDot } from "./nav-parts";

const iconBtn = "relative grid size-9 place-items-center rounded-md text-text-2 outline-none transition-colors hover:bg-secondary hover:text-foreground focus-visible:ring-2 focus-visible:ring-ring";

/** Search trigger: a wide field on laptops, an icon on tablets. Opens the ⌘K palette. */
export function SearchTrigger({ className }: { className?: string }) {
  const { t } = useT();
  const open = () => useUi.getState().setPalette(true);
  const mac = typeof navigator !== "undefined" && /Mac|iPhone|iPad/.test(navigator.platform);
  return (
    <>
      <button type="button" onClick={open} aria-label={t("cmd.placeholder")} aria-keyshortcuts="Meta+K Control+K"
        className={cn("hidden h-8 w-56 items-center gap-2 rounded-md border border-border bg-fill/60 px-2.5 text-left text-[length:calc(0.8125rem*var(--fs-scale))] text-subtle outline-none transition-colors hover:border-border-strong hover:text-text-2 focus-visible:ring-2 focus-visible:ring-ring lg:flex xl:w-64", className)}>
        <Search className="size-4 shrink-0" /><span className="flex-1 truncate">{t("cmd.searchShort")}</span>
        <Kbd suppressHydrationWarning>{mac ? "⌘" : "Ctrl"} K</Kbd>
      </button>
      <button type="button" onClick={open} aria-label={t("cmd.placeholder")} className={cn(iconBtn, "lg:hidden")}><Search className="size-[18px]" /></button>
    </>
  );
}

/** Desktop/tablet header cluster: search, notifications, theme, account. Hidden on phones (bottom bar covers it). */
export function HeaderActions() {
  const { t } = useT();
  const router = useRouter();
  const me = useCommunity((s) => s.me);
  const theme = usePrefs((s) => s.theme);
  const setTheme = (v: string) => transitionTheme(() => usePrefs.getState().set({ theme: v as Prefs["theme"] }));
  const ThemeIcon = theme === "dark" ? Moon : theme === "light" ? Sun : Monitor;

  return (
    <div className="hidden items-center gap-1 md:flex">
      <SearchTrigger className="mr-1" />
      <Link href="/notifications" aria-label={t("nav.notifications")} className={iconBtn}>
        <Bell className="size-[18px]" /><UnreadDot className="absolute -right-0.5 -top-0.5" />
      </Link>
      <DropdownMenu>
        <DropdownMenuTrigger aria-label={t("cmd.theme")} className={iconBtn}><ThemeIcon className="size-[18px]" /></DropdownMenuTrigger>
        <DropdownMenuContent align="end" className="w-44">
          <DropdownMenuRadioGroup value={theme} onValueChange={setTheme}>
            <DropdownMenuRadioItem value="light"><Sun />{t("ap.theme.light")}</DropdownMenuRadioItem>
            <DropdownMenuRadioItem value="dark"><Moon />{t("ap.theme.dark")}</DropdownMenuRadioItem>
            <DropdownMenuRadioItem value="system"><Monitor />{t("ap.theme.system")}</DropdownMenuRadioItem>
          </DropdownMenuRadioGroup>
        </DropdownMenuContent>
      </DropdownMenu>
      {me && (
        <DropdownMenu>
          <DropdownMenuTrigger aria-label={t("cmd.account")} className="ml-1 rounded-full outline-none focus-visible:ring-2 focus-visible:ring-ring">
            <Avatar name={me.name} id={me.id} src={me.photoUrl ?? undefined} className="size-8" />
          </DropdownMenuTrigger>
          <DropdownMenuContent align="end" className="w-60">
            <DropdownMenuGroup>
              <DropdownMenuLabel className="flex items-center gap-2.5 py-2">
                <Avatar name={me.name} id={me.id} src={me.photoUrl ?? undefined} className="size-8" />
                <span className="min-w-0"><span className="block truncate font-medium text-foreground">{me.name}</span><span className="t-meta block truncate">{me.username ? `@${me.username}` : me.role}</span></span>
              </DropdownMenuLabel>
            </DropdownMenuGroup>
            <DropdownMenuSeparator />
            <DropdownMenuItem onClick={() => router.push("/profile")}><UserRound />{t("nav.profile")}</DropdownMenuItem>
            <DropdownMenuItem onClick={() => router.push("/settings")}><Settings />{t("nav.settings")}</DropdownMenuItem>
            <DropdownMenuItem onClick={() => router.push("/settings/appearance")}><Palette />{t("cmd.appearance")}</DropdownMenuItem>
            <DropdownMenuItem onClick={() => router.push("/settings/typography")}><Type />{t("cmd.typography")}</DropdownMenuItem>
          </DropdownMenuContent>
        </DropdownMenu>
      )}
    </div>
  );
}

