"use client";
import { useState } from "react";
import { useRouter } from "next/navigation";
import { motion } from "motion/react";
import { BadgeCheck, Bookmark, Languages, Moon, Pencil, RotateCcw, Trash2, Vibrate } from "lucide-react";
import { toast } from "sonner";
import { Avatar } from "@/components/ui/avatar";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Cell, Section } from "@/components/ui/cell";
import { ConfirmDialog } from "@/components/ui/alert-dialog";
import { Drawer, DrawerContent, DrawerTitle } from "@/components/ui/drawer";
import { Input } from "@/components/ui/input";
import { Switch } from "@/components/ui/switch";
import { TabsBar } from "@/components/ui/tabs";
import { Select } from "@/components/ui/select";
import { Textarea } from "@/components/ui/textarea";
import { AnimatedNumber } from "@/components/animated-number";
import { MainAction } from "@/components/main-action";
import { useTelegram } from "@/components/telegram-provider";
import { LANGS, tNow, useT, type Key } from "@/i18n";
import { ApiError, api } from "@/lib/api";
import { transitionTheme } from "@/lib/theme";
import { ROLES } from "@/lib/onboarding-data";
import type { Me } from "@/lib/types";
import { useApp, type ThemePref } from "@/store/app-store";
import { useCommunity } from "@/store/community-store";
import { PageHeader } from "./page-header";
import { PostSheet } from "./post-sheet";

const fail = (e: unknown) => toast.error(e instanceof ApiError ? e.message : tNow("err.network"));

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
        <div className="space-y-4 px-4 pb-2 pt-2">
          <DrawerTitle className="text-[22px] font-bold tracking-tight">{t("prof.edit")}</DrawerTitle>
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

export function ProfileView() {
  const router = useRouter();
  const { t, lang } = useT();
  const { haptics, setHaptics, theme, setTheme, setLanguage, resetAll } = useApp();
  const { me, posts, channels, members, deleteAccount } = useCommunity();
  const { verified } = useTelegram();
  const [openId, setOpenId] = useState<string | null>(null);
  const [editing, setEditing] = useState(false);
  const [confirmDelete, setConfirmDelete] = useState(false);
  if (!me) return null;

  const mine = posts.filter((p) => p.author.id === me.id);
  const savedPosts = posts.filter((p) => p.saved);
  const role = ROLES.find((r) => r.id === me.role) ? t(`role.${me.role}.l` as Key) : me.role;
  const stats = [
    { k: t("prof.posts"), v: mine.length }, { k: t("prof.likes"), v: mine.reduce((n, p) => n + p.likes, 0) },
    { k: t("prof.channels"), v: channels.filter((c) => c.joined).length }, { k: t("prof.follows"), v: members.filter((m) => m.following).length },
  ];

  const wipe = async () => {
    try { await deleteAccount(); resetAll(); router.replace("/onboarding"); } catch (e) { fail(e); }
  };
  const changeLang = (l: string) => { setLanguage(l); document.documentElement.lang = l; api("/me", { method: "PATCH", json: { language: l } }).catch(() => null); };

  return (
    <>
      <PageHeader title={t("prof.title")} action={<Button variant="secondary" size="icon" aria-label={t("prof.edit")} onClick={() => setEditing(true)}><Pencil className="size-[18px]" /></Button>} />
      <div className="flex-1 space-y-6 overflow-y-auto overscroll-contain px-4 pb-24">
        <motion.div initial={{ opacity: 0, y: 16, scale: 0.97 }} animate={{ opacity: 1, y: 0, scale: 1 }} transition={{ type: "spring", stiffness: 300, damping: 26 }} className="card-surface overflow-hidden rounded-[1.75rem] text-center">
          <div className="relative h-24 overflow-hidden" style={{ background: "linear-gradient(120deg, var(--primary), #ec4899 70%, #fb923c)" }}>
            <span aria-hidden className="absolute -right-6 -top-10 size-40 rounded-full bg-white/25 blur-2xl" />
            <span aria-hidden className="absolute -bottom-12 left-6 size-32 rounded-full bg-black/15 blur-2xl" />
          </div>
          <div className="px-5 pb-5">
            <motion.div whileTap={{ scale: 0.92, rotate: -6 }} className="-mt-11 mx-auto w-fit rounded-full bg-card p-1 shadow-lg"><Avatar name={me.name} id={me.id} className="size-20 text-3xl" /></motion.div>
            <h2 className="mt-3 flex items-center justify-center gap-1.5 text-[22px] font-bold tracking-tight">
              {me.name}
              {verified && <BadgeCheck className="size-5 text-primary" aria-label={t("prof.verified")} />}
            </h2>
            <p className="text-[14px] text-muted-foreground">{role}{me.username ? ` · @${me.username}` : ""}{me.city ? ` · ${me.city}` : ""}</p>
            {me.bio && <p className="mt-2 text-[14px] leading-snug">{me.bio}</p>}
            <div className="mt-3 flex flex-wrap justify-center gap-1.5">{me.stack.map((s) => <Badge key={s} className="rounded-md px-2 py-0.5">{s}</Badge>)}</div>
          </div>
        </motion.div>

        <div className="grid grid-cols-4 gap-2.5">
          {stats.map((s, i) => (
            <motion.div key={s.k} initial={{ opacity: 0, y: 14, scale: 0.9 }} animate={{ opacity: 1, y: 0, scale: 1 }} transition={{ type: "spring", stiffness: 380, damping: 24, delay: 0.1 + i * 0.05 }} className="card-surface rounded-2xl px-1 py-3 text-center">
              <p className="text-[21px] font-bold leading-none tracking-tight"><AnimatedNumber value={s.v} /></p>
              <p className="mt-1.5 truncate px-0.5 text-[11px] text-muted-foreground">{s.k}</p>
            </motion.div>
          ))}
        </div>

        <Section title={t("prof.myPosts")}>
          {mine.length === 0 && <Cell title={t("prof.noPosts")} subtitle={t("prof.noPostsHint")} />}
          {mine.map((p) => <Cell key={p.id} title={p.title} subtitle={t("prof.stats", { likes: p.likes, comments: p.commentCount })} onClick={() => setOpenId(p.id)} />)}
        </Section>

        <Section title={t("prof.saved")}>
          {savedPosts.length === 0 && <Cell icon={<Bookmark className="size-[18px]" />} title={t("prof.noSaved")} />}
          {savedPosts.map((p) => <Cell key={p.id} icon={<Bookmark className="size-[18px]" />} title={p.title} onClick={() => setOpenId(p.id)} />)}
        </Section>

        <Section title={t("prof.settings")}>
          <div className="space-y-2.5 px-4 py-3">
            <p className="flex items-center gap-2 text-[14px] font-medium"><Moon className="size-4 text-primary" /> {t("prof.theme")}</p>
            <TabsBar
              layoutId="theme-pill"
              items={(["system", "light", "dark"] as ThemePref[]).map((id) => ({ id, label: t(`theme.${id}` as Key) }))}
              value={theme}
              onChange={(v) => transitionTheme(() => setTheme(v as ThemePref))}
            />
          </div>
          <div className="space-y-2.5 px-4 py-3">
            <p className="flex items-center gap-2 text-[14px] font-medium"><Languages className="size-4 text-primary" /> {t("prof.language")}</p>
            <TabsBar layoutId="plang-pill" items={LANGS} value={lang} onChange={changeLang} />
          </div>
          <Cell icon={<Vibrate className="size-[18px]" />} title={t("prof.haptics")} trailing={<Switch checked={haptics} onCheckedChange={setHaptics} aria-label={t("prof.haptics")} />} />
          <Cell icon={<RotateCcw className="size-[18px]" />} title={t("prof.redo")} onClick={() => { resetAll(); router.replace("/onboarding"); }} />
          <Cell icon={<Trash2 className="size-[18px]" />} destructive title={t("prof.deleteAcc")} onClick={() => setConfirmDelete(true)} />
        </Section>
      </div>

      <PostSheet postId={openId} onClose={() => setOpenId(null)} />
      <EditProfile key={String(editing)} me={me} open={editing} onClose={() => setEditing(false)} />
      <ConfirmDialog open={confirmDelete} onOpenChange={setConfirmDelete} title={t("prof.deleteTitle")} description={t("prof.deleteDesc")} confirmLabel={t("common.delete")} onConfirm={wipe} />
    </>
  );
}
