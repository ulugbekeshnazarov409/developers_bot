"use client";
import { MemberActivityChart } from "./activity-chart";
import { errorText } from "@/lib/error-text";
import { useState } from "react";
import { useRouter } from "next/navigation";
import { motion } from "motion/react";
import {
  AtSign, Bell, BadgeCheck, Bookmark, Briefcase, FileText, Globe, Hash, Home, Languages, MapPin, Moon, Pencil, RotateCcw, Send, Star, Trash2, UserPlus, Users, Vibrate,
} from "@/components/icons";
import { toast } from "sonner";
import { AppBar, BarButton } from "@/components/app-bar";
import { Avatar } from "@/components/kit/avatar";
import { Cell, Section } from "@/components/kit/cell";
import { DropdownMenu } from "@/components/kit/menu";
import { Drawer, DrawerContent, DrawerTitle } from "@/components/kit/drawer";
import { Input } from "@/components/ui/input";
import { Select } from "@/components/kit/select";
import { Switch } from "@/components/ui/switch";
import { Textarea } from "@/components/ui/textarea";
import { MainAction } from "@/components/main-action";
import { useConfirm } from "@/components/confirm-provider";
import { useTelegram } from "@/components/telegram-provider";
import { LANGS, useT, type Key } from "@/i18n";
import { api } from "@/lib/api";
import { getTg } from "@/lib/telegram";
import { inviteFriends, openBot } from "@/lib/share";
import { transitionTheme } from "@/lib/theme";
import { KNOWN_ROLES, ROLES } from "@/lib/onboarding-data";
import type { Me } from "@/lib/types";
import { useApp, type ThemePref } from "@/store/app-store";
import { useCommunity } from "@/store/community-store";
import { useUi } from "@/store/ui-store";
import { ChannelIcon } from "./channel-icon";
import { PostListSheet } from "./post-list-sheet";

const fail = (e: unknown) => toast.error(errorText(e));

function EditProfile({ me, open, onClose }: { me: Me; open: boolean; onClose: () => void }) {
  const { t } = useT();
  const updateMe = useCommunity((s) => s.updateMe);
  const [name, setName] = useState(me.name);
  const [bio, setBio] = useState(me.bio);
  const [city, setCity] = useState(me.city);
  const [role, setRole] = useState(me.role);
  const [busy, setBusy] = useState(false);

  const save = async () => {
    setBusy(true);
    try { await updateMe({ name: name.trim(), bio: bio.trim(), city: city.trim(), role }); onClose(); }
    catch (e) { fail(e); }
    finally { setBusy(false); }
  };

  return (
    <Drawer open={open} onOpenChange={(o) => !o && onClose()}>
      <DrawerContent>
        <div className="space-y-3 px-4 pb-2 pt-2">
          <DrawerTitle className="text-[length:calc(1.375rem*var(--fs-scale))] font-bold tracking-tight">{t("prof.edit")}</DrawerTitle>
          <Input aria-label={t("prof.name")} placeholder={t("prof.name")} value={name} onChange={(e) => setName(e.target.value)} maxLength={60} />
          <Select aria-label={t("ob.role")} value={role} onValueChange={setRole} placeholder={t("ob.role")} items={ROLES.map((r) => ({ value: r.id, label: t(`role.${r.id}.l` as Key), icon: r.icon && <r.icon className="size-4" /> }))} />
          <Input aria-label={t("prof.city")} placeholder={t("prof.city")} value={city} onChange={(e) => setCity(e.target.value)} maxLength={60} />
          <Textarea aria-label="Bio" placeholder={t("prof.bio")} value={bio} onChange={(e) => setBio(e.target.value)} rows={3} maxLength={300} />
        </div>
        {open && <MainAction text={t("post.save")} disabled={name.trim().length < 2} loading={busy} onClick={save} />}
      </DrawerContent>
    </Drawer>
  );
}

/** Profile as Telegram-Settings-style grouped lists. */
export function ProfileView() {
  const router = useRouter();
  const { t, lang } = useT();
  const confirm = useConfirm();
  const { haptics, setHaptics, theme, setTheme, setLanguage, resetAll } = useApp();
  const { me, posts, channels, members, deleteAccount, updateMe } = useCommunity();
  const { verified, tg } = useTelegram();
  const openPost = useUi((s) => s.openPost);
  const openChannel = useUi((s) => s.openChannel);
  const [editing, setEditing] = useState(false);
  const [list, setList] = useState<"mine" | "saved" | null>(null);
  const [homeStatus, setHomeStatus] = useState<string | null>(() => null);
  if (!me) return null;

  const mine = posts.filter((p) => p.author.id === me.id);
  const saved = posts.filter((p) => p.saved);
  const joined = channels.filter((c) => c.joined);
  const owned = channels.filter((c) => c.mine);
  const following = members.filter((m) => m.following).length;
  const role = KNOWN_ROLES.find((r) => r.id === me.role) ? t(`role.${me.role}.l` as Key) : me.role;
  const likes = mine.reduce((n, p) => n + p.likes, 0);

  const changeLang = (l: string) => { setLanguage(l); api("/me", { method: "PATCH", json: { language: l } }).catch(() => null); };
  const wipe = async () => {
    const ok = await confirm({ title: t("prof.deleteTitle"), description: t("prof.deleteDesc"), confirmLabel: t("common.delete") });
    if (!ok) return;
    try { await deleteAccount(); resetAll(); router.replace("/onboarding"); } catch (e) { fail(e); }
  };
  const toggleBot = (on: boolean) => {
    // Telegram requires the user's permission before the bot may message them.
    if (on && tg?.requestWriteAccess) tg.requestWriteAccess((granted) => { if (granted) void api("/me/bot-access", { method: "POST" }).catch(() => null); });
    updateMe({ notifyBot: on }).catch(fail);
  };
  const canHome = !!getTg()?.addToHomeScreen && homeStatus !== "added";

  return (
    <>
      <AppBar title={t("prof.title")} actions={<BarButton label={t("prof.edit")} onClick={() => setEditing(true)}><Pencil className="size-[18px]" /></BarButton>} />
      <div className="flex-1 space-y-5 overflow-y-auto overscroll-contain px-4 pb-6 pt-4">
        {/* identity */}
        <motion.div initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }} className="flex items-center gap-4 px-1">
          <motion.div whileTap={{ scale: 0.92, rotate: -5 }}><Avatar name={me.name} id={me.id} src={me.photoUrl ?? undefined} className="size-[72px] text-3xl shadow-lg" /></motion.div>
          <div className="min-w-0">
            <h2 className="flex items-center gap-1.5 text-[length:calc(1.3125rem*var(--fs-scale))] font-bold leading-tight tracking-tight">
              <span className="truncate">{me.name}</span>
              {me.isPremium && <Star className="size-4 shrink-0 fill-amber-400 text-amber-400" aria-label={t("prof.premium")} />}
              {verified && <BadgeCheck className="size-[18px] shrink-0 text-primary" aria-label={t("prof.verified")} />}
            </h2>
            <p className="truncate text-[length:calc(0.875rem*var(--fs-scale))] text-muted-foreground">{role || t("prof.notSet")}{me.username ? ` · @${me.username}` : ""}</p>
            <p className="mt-0.5 text-[length:calc(0.8125rem*var(--fs-scale))] text-muted-foreground">{t("prof.stats", { likes, comments: mine.reduce((n, p) => n + p.commentCount, 0) })}</p>
          </div>
        </motion.div>

        <Section title={t("prof.account")}>
          {me.username && <Cell icon={<AtSign className="size-[18px]" />} title={t("prof.username")} value={`@${me.username}`} />}
          <Cell icon={<Briefcase className="size-[18px]" />} title={t("ob.role")} value={role || t("prof.notSet")} chevron onClick={() => setEditing(true)} />
          <Cell icon={<MapPin className="size-[18px]" />} title={t("prof.city")} value={me.city || t("prof.notSet")} chevron onClick={() => setEditing(true)} />
          <Cell icon={<FileText className="size-[18px]" />} title={t("prof.about")} subtitle={me.bio || t("prof.notSet")} chevron onClick={() => setEditing(true)} />
        </Section>

        <MemberActivityChart id={me.id} />

        <Section title={t("prof.activity")}>
          <Cell icon={<FileText className="size-[18px]" />} title={t("prof.myPosts")} value={String(mine.length)} chevron onClick={() => setList("mine")} />
          <Cell icon={<Bookmark className="size-[18px]" />} title={t("prof.saved")} value={String(saved.length)} chevron onClick={() => setList("saved")} />
          <Cell icon={<Hash className="size-[18px]" />} title={t("prof.joined")} value={String(joined.length)} chevron onClick={() => router.push("/channels")} />
          <Cell icon={<Users className="size-[18px]" />} title={t("prof.following")} value={String(following)} chevron onClick={() => router.push("/members")} />
        </Section>

        {owned.length > 0 && (
          <Section title={t("prof.myChannels")}>
            {owned.map((c) => <Cell key={c.id} icon={<ChannelIcon id={c.id} className="size-5" />} title={c.name} subtitle={t("ch.members", { n: c.members })} chevron onClick={() => openChannel(c.id)} />)}
          </Section>
        )}

        <Section title={t("prof.preferences")}>
          <DropdownMenu
            align="end"
            trigger={<button type="button" className="flex w-full items-center gap-3.5 px-4 py-3 text-left active:bg-secondary"><Cell.Row icon={<Moon className="size-[18px]" />} title={t("prof.theme")} value={t(`theme.${theme}` as Key)} /></button>}
            items={(["system", "light", "dark"] as ThemePref[]).map((id) => ({ label: t(`theme.${id}` as Key), checked: theme === id, onSelect: () => transitionTheme(() => setTheme(id)) }))}
          />
          <DropdownMenu
            align="end"
            trigger={<button type="button" className="flex w-full items-center gap-3.5 px-4 py-3 text-left active:bg-secondary"><Cell.Row icon={<Languages className="size-[18px]" />} title={t("prof.language")} value={LANGS.find((l) => l.id === lang)?.label ?? ""} /></button>}
            items={LANGS.map((l) => ({ label: l.label, checked: lang === l.id, onSelect: () => changeLang(l.id) }))}
          />
          <Cell icon={<Vibrate className="size-[18px]" />} title={t("prof.haptics")} trailing={<Switch checked={haptics} onCheckedChange={setHaptics} aria-label={t("prof.haptics")} />} />
          <Cell icon={<Bell className="size-[18px]" />} title={t("prof.notifyBot")} subtitle={t("prof.notifyBotHint")} trailing={<Switch checked={me.notifyBot} onCheckedChange={toggleBot} aria-label={t("prof.notifyBot")} />} />
        </Section>

        <Section title={t("prof.telegram")}>
          <Cell icon={<Send className="size-[18px]" />} title={t("prof.openBot")} chevron onClick={openBot} />
          <Cell icon={<UserPlus className="size-[18px]" />} title={t("prof.invite")} chevron onClick={inviteFriends} />
          {canHome && <Cell icon={<Home className="size-[18px]" />} title={t("prof.homescreen")} chevron onClick={() => { getTg()?.addToHomeScreen?.(); setHomeStatus("added"); }} />}
        </Section>

        <Section>
          <Cell icon={<RotateCcw className="size-[18px]" />} title={t("prof.redo")} onClick={() => { resetAll(); router.replace("/onboarding"); }} />
          <Cell icon={<Trash2 className="size-[18px]" />} destructive title={t("prof.deleteAcc")} onClick={wipe} />
        </Section>
        <p className="flex items-center justify-center gap-1 pb-2 text-[length:calc(0.75rem*var(--fs-scale))] text-muted-foreground"><Globe className="size-3" /> Developer Community</p>
      </div>

      <PostListSheet title={list === "saved" ? t("prof.saved") : t("prof.myPosts")} posts={list === "saved" ? saved : mine} open={!!list} onClose={() => setList(null)} onOpenPost={openPost} empty={list === "saved" ? t("prof.noSaved") : t("prof.noPosts")} />
      <EditProfile key={String(editing)} me={me} open={editing} onClose={() => setEditing(false)} />
    </>
  );
}
