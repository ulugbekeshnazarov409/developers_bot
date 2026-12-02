"use client";
import { useEffect, useMemo, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { Hash, Monitor, Moon, Palette, Plus, Sun, Type } from "@/components/icons";
import { Avatar } from "@/components/kit/avatar";
import { CommandDialog, Command, CommandEmpty, CommandGroup, CommandInput, CommandItem, CommandList, CommandSeparator, CommandShortcut } from "@/components/ui/command";
import { Kbd } from "@/components/ui/kbd";
import { useChannelText, useT, type Key } from "@/i18n";
import { api } from "@/lib/api";
import { NAV } from "@/lib/nav";
import type { Prefs } from "@/lib/prefs-schema";
import { transitionTheme } from "@/lib/theme";
import type { SearchResults } from "@/lib/types";
import { usePrefs } from "@/store/prefs-store";
import { useUi } from "@/store/ui-store";
import { ChannelIcon } from "@/components/community/channel-icon";

const isEditable = (el: EventTarget | null) => el instanceof HTMLElement && (el.isContentEditable || /^(INPUT|TEXTAREA|SELECT)$/.test(el.tagName));

/** ⌘K / Ctrl+K toggles the palette anywhere; "/" opens it and "N" starts a post when not typing and no dialog is open. */
export function usePaletteShortcut() {
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      const k = e.key.toLowerCase();
      if ((e.metaKey || e.ctrlKey) && k === "k") { e.preventDefault(); const s = useUi.getState(); s.setPalette(!s.paletteOpen); }
      else if (e.metaKey || e.ctrlKey || e.altKey || isEditable(e.target) || document.querySelector("[role=dialog]")) return;
      else if (k === "/") { e.preventDefault(); useUi.getState().setPalette(true); }
      else if (k === "n") { e.preventDefault(); useUi.getState().openComposer(); }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, []);
}

/** Debounced server search; stale responses are dropped. */
function useServerSearch(q: string) {
  const [data, setData] = useState<SearchResults | null>(null);
  const [loading, setLoading] = useState(false);
  const seq = useRef(0);
  const term = q.trim();
  useEffect(() => {
    if (term.length < 2) return;
    const id = ++seq.current;
    const timer = setTimeout(async () => {
      setLoading(true);
      try { const r = await api<SearchResults>(`/search?q=${encodeURIComponent(term)}`); if (id === seq.current) setData(r); }
      catch { /* keep previous results */ }
      finally { if (id === seq.current) setLoading(false); }
    }, 200);
    return () => clearTimeout(timer);
  }, [term]);
  return { data: term.length >= 2 ? data : null, loading: term.length >= 2 && loading };
}

const NAV_ORDER = ["home", "explore", "discussions", "channels", "events", "developers", "notifications", "bookmarks", "ai", "profile", "settings"] as const;

/** Global ⌘K palette: jump anywhere, run actions, search posts / people / channels. */
export function CommandPalette() {
  const { t } = useT();
  const chText = useChannelText();
  const router = useRouter();
  const open = useUi((s) => s.paletteOpen);
  const setPalette = useUi((s) => s.setPalette);
  const [q, setQ] = useState("");
  const { data, loading } = useServerSearch(q);
  usePaletteShortcut();

  const close = () => { setPalette(false); setQ(""); };
  const run = (fn: () => void) => { close(); fn(); };
  const setTheme = (theme: Prefs["theme"]) => transitionTheme(() => usePrefs.getState().set({ theme }));

  const needle = q.trim().toLowerCase();
  const match = (label: string) => !needle || label.toLowerCase().includes(needle);

  const pages = useMemo(() => NAV_ORDER.map((id) => NAV[id]).map((n) => ({ ...n, label: t(n.key) })), [t]);
  const actions: { id: string; label: string; icon: React.ReactNode; fn: () => void; hint?: string }[] = [
    { id: "post", label: t("cmd.newPost"), icon: <Plus />, fn: () => useUi.getState().openComposer(), hint: "N" },
    { id: "channel", label: t("cmd.newChannel"), icon: <Hash />, fn: () => useUi.getState().setChannelEditor("new") },
    { id: "light", label: t("cmd.themeLight"), icon: <Sun />, fn: () => setTheme("light") },
    { id: "dark", label: t("cmd.themeDark"), icon: <Moon />, fn: () => setTheme("dark") },
    { id: "system", label: t("cmd.themeSystem"), icon: <Monitor />, fn: () => setTheme("system") },
    { id: "appearance", label: t("cmd.appearance"), icon: <Palette />, fn: () => router.push("/settings/appearance") },
    { id: "typography", label: t("cmd.typography"), icon: <Type />, fn: () => router.push("/settings/typography") },
  ];
  const shownPages = pages.filter((p) => match(p.label));
  const shownActions = actions.filter((a) => match(a.label));
  const hasResults = !!data && (data.posts.length + data.members.length + data.channels.length > 0);

  return (
    <CommandDialog open={open} onOpenChange={(o) => (o ? setPalette(true) : close())} title={t("cmd.title")} description={t("cmd.hint")} className="z-[60] top-[18%] sm:max-w-xl!">
      <Command shouldFilter={false} loop>
        <CommandInput value={q} onValueChange={setQ} placeholder={t("cmd.placeholder")} />
        <CommandList className="max-h-[min(60vh,26rem)]">
          <CommandEmpty>{loading ? t("cmd.searching") : t("cmd.empty")}</CommandEmpty>

          {hasResults && (
            <>
              {data!.posts.length > 0 && (
                <CommandGroup heading={t("cmd.posts")}>
                  {data!.posts.slice(0, 5).map((p) => (
                    <CommandItem key={p.id} value={`post-${p.id}`} onSelect={() => run(() => useUi.getState().openPost(p.id))}>
                      <ChannelIcon id={p.channelId} className="size-4 text-text-2" />
                      <span className="min-w-0 flex-1 truncate">{p.title}</span>
                      <span className="t-meta shrink-0">{p.author.name}</span>
                    </CommandItem>
                  ))}
                </CommandGroup>
              )}
              {data!.members.length > 0 && (
                <CommandGroup heading={t("cmd.people")}>
                  {data!.members.slice(0, 4).map((m) => (
                    <CommandItem key={m.id} value={`member-${m.id}`} onSelect={() => run(() => router.push(`/developers/${m.id}`))}>
                      <Avatar name={m.name} id={m.id} src={m.photoUrl ?? undefined} className="size-5" />
                      <span className="min-w-0 flex-1 truncate">{m.name}</span>
                      <span className="t-meta shrink-0 truncate">{m.role}</span>
                    </CommandItem>
                  ))}
                </CommandGroup>
              )}
              {data!.channels.length > 0 && (
                <CommandGroup heading={t("cmd.channels")}>
                  {data!.channels.slice(0, 4).map((c) => (
                    <CommandItem key={c.id} value={`channel-${c.id}`} onSelect={() => run(() => router.push(`/channels/${c.id}`))}>
                      <ChannelIcon id={c.id} className="size-4 text-text-2" />
                      <span className="min-w-0 flex-1 truncate">{chText.name(c.id, c.name)}</span>
                    </CommandItem>
                  ))}
                </CommandGroup>
              )}
              <CommandSeparator />
            </>
          )}

          {shownActions.length > 0 && (
            <CommandGroup heading={t("cmd.actions")}>
              {shownActions.map((a) => (
                <CommandItem key={a.id} value={`action-${a.id}`} onSelect={() => run(a.fn)}>
                  {a.icon}<span className="flex-1">{a.label}</span>{a.hint && <CommandShortcut>{a.hint}</CommandShortcut>}
                </CommandItem>
              ))}
            </CommandGroup>
          )}
          {shownPages.length > 0 && (
            <CommandGroup heading={t("cmd.goTo")}>
              {shownPages.map((p) => {
                const Icon = p.icon;
                return (
                  <CommandItem key={p.id} value={`nav-${p.id}`} onSelect={() => run(() => router.push(p.href))}>
                    <Icon /><span className="flex-1">{t(p.key as Key)}</span>
                  </CommandItem>
                );
              })}
            </CommandGroup>
          )}
        </CommandList>
        <div className="hairline-t hidden items-center gap-4 px-3 py-2 text-[length:calc(0.75rem*var(--fs-scale))] text-subtle sm:flex">
          <span className="inline-flex items-center gap-1.5"><Kbd>↑</Kbd><Kbd>↓</Kbd>{t("cmd.navigate")}</span>
          <span className="inline-flex items-center gap-1.5"><Kbd>↵</Kbd>{t("cmd.open")}</span>
          <span className="ml-auto inline-flex items-center gap-1.5"><Kbd>esc</Kbd>{t("cmd.close")}</span>
        </div>
      </Command>
    </CommandDialog>
  );
}

