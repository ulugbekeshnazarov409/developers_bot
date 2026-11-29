"use client";
import { useState } from "react";
import { useRouter } from "next/navigation";
import { BadgeCheck, Bookmark, Pencil, RotateCcw, Trash2, Vibrate } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Cell, Section } from "@/components/ui/cell";
import { Drawer, DrawerContent, DrawerTitle } from "@/components/ui/drawer";
import { Input } from "@/components/ui/input";
import { Switch } from "@/components/ui/switch";
import { MainAction } from "@/components/main-action";
import { useTelegram } from "@/components/telegram-provider";
import { ApiError } from "@/lib/api";
import { ROLES } from "@/lib/onboarding-data";
import type { Me } from "@/lib/types";
import { useApp } from "@/store/app-store";
import { useCommunity } from "@/store/community-store";
import { Avatar } from "./author";
import { PageHeader } from "./page-header";
import { PostSheet } from "./post-sheet";

function EditProfile({ me, open, onClose }: { me: Me; open: boolean; onClose: () => void }) {
  const updateMe = useCommunity((s) => s.updateMe);
  const [name, setName] = useState(me.name);
  const [bio, setBio] = useState(me.bio);
  const [city, setCity] = useState(me.city);
  const [busy, setBusy] = useState(false);

  const save = async () => {
    setBusy(true);
    try { await updateMe({ name: name.trim(), bio: bio.trim(), city: city.trim() }); onClose(); }
    catch (e) { toast.error(e instanceof ApiError ? e.message : "Tarmoq xatosi"); }
    finally { setBusy(false); }
  };

  return (
    <Drawer open={open} onOpenChange={(o) => !o && onClose()}>
      <DrawerContent>
        <div className="space-y-4 px-4 pb-2 pt-2">
          <DrawerTitle className="text-[22px] font-bold tracking-tight">Profilni tahrirlash</DrawerTitle>
          <Input aria-label="Ism" placeholder="Ism" value={name} onChange={(e) => setName(e.target.value)} maxLength={60} />
          <Input aria-label="Shahar" placeholder="Shahar" value={city} onChange={(e) => setCity(e.target.value)} maxLength={60} />
          <textarea
            aria-label="Bio" placeholder="O'zingiz haqingizda qisqacha" value={bio} onChange={(e) => setBio(e.target.value)} rows={3} maxLength={300}
            className="w-full resize-none rounded-xl bg-card px-4 py-3 text-[16px] outline-none ring-1 ring-border focus-visible:ring-2 focus-visible:ring-primary"
          />
        </div>
        {open && <MainAction text="Saqlash" disabled={name.trim().length < 2} loading={busy} onClick={save} />}
      </DrawerContent>
    </Drawer>
  );
}

export function ProfileView() {
  const router = useRouter();
  const { haptics, setHaptics, resetAll } = useApp();
  const { me, posts, channels, members, deleteAccount } = useCommunity();
  const { verified } = useTelegram();
  const [openId, setOpenId] = useState<string | null>(null);
  const [editing, setEditing] = useState(false);
  const [confirmDelete, setConfirmDelete] = useState(false);
  if (!me) return null;

  const mine = posts.filter((p) => p.author.id === me.id);
  const savedPosts = posts.filter((p) => p.saved);
  const received = mine.reduce((n, p) => n + p.likes, 0);
  const role = ROLES.find((r) => r.id === me.role)?.label;
  const stats = [
    { k: "Postlar", v: mine.length }, { k: "Layklar", v: received },
    { k: "Kanallar", v: channels.filter((c) => c.joined).length }, { k: "Kuzatuv", v: members.filter((m) => m.following).length },
  ];

  const wipe = async () => {
    try { await deleteAccount(); resetAll(); router.replace("/onboarding"); }
    catch (e) { toast.error(e instanceof ApiError ? e.message : "Tarmoq xatosi"); }
  };

  return (
    <>
      <PageHeader title="Profil" action={<Button variant="secondary" size="icon" aria-label="Tahrirlash" onClick={() => setEditing(true)}><Pencil className="size-[18px]" /></Button>} />
      <div className="flex-1 space-y-6 overflow-y-auto overscroll-contain px-4 pb-24">
        <div className="rounded-2xl bg-card p-5 text-center">
          <Avatar name={me.name} id={me.id} className="mx-auto size-20 text-3xl" />
          <h2 className="mt-3 flex items-center justify-center gap-1.5 text-[22px] font-bold tracking-tight">
            {me.name}
            {verified && <BadgeCheck className="size-5 text-primary" aria-label="Telegram orqali tasdiqlangan" />}
          </h2>
          <p className="text-[14px] text-muted-foreground">{role}{me.username ? ` · @${me.username}` : ""}{me.city ? ` · ${me.city}` : ""}</p>
          {me.bio && <p className="mt-2 text-[14px] leading-snug">{me.bio}</p>}
          <div className="mt-3 flex flex-wrap justify-center gap-1.5">
            {me.stack.map((s) => <span key={s} className="rounded-md bg-primary/12 px-2 py-0.5 text-[12px] font-medium text-primary">{s}</span>)}
          </div>
          <div className="mt-5 grid grid-cols-4 gap-2 border-t border-border/70 pt-4">
            {stats.map((s) => (
              <div key={s.k}><p className="text-[20px] font-bold leading-none">{s.v}</p><p className="mt-1 text-[12px] text-muted-foreground">{s.k}</p></div>
            ))}
          </div>
        </div>

        <Section title="Mening postlarim">
          {mine.length === 0 && <Cell title="Hali post yo'q" subtitle="Feed'dan «+» bosib birinchi postingizni yozing" />}
          {mine.map((p) => <Cell key={p.id} title={p.title} subtitle={`${p.likes} layk · ${p.commentCount} izoh`} onClick={() => setOpenId(p.id)} />)}
        </Section>

        <Section title="Saqlanganlar">
          {savedPosts.length === 0 && <Cell icon={<Bookmark className="size-[18px]" />} title="Saqlangan post yo'q" />}
          {savedPosts.map((p) => <Cell key={p.id} icon={<Bookmark className="size-[18px]" />} title={p.title} onClick={() => setOpenId(p.id)} />)}
        </Section>

        <Section title="Sozlamalar">
          <Cell icon={<Vibrate className="size-[18px]" />} title="Haptic feedback" trailing={<Switch checked={haptics} onCheckedChange={setHaptics} aria-label="Haptic feedback" />} />
          <Cell icon={<RotateCcw className="size-[18px]" />} title="Onboarding'ni qayta boshlash" onClick={() => { resetAll(); router.replace("/onboarding"); }} />
          <Cell
            icon={<Trash2 className="size-[18px]" />} destructive
            title={confirmDelete ? "Ha, akkauntni o'chirish" : "Akkauntni o'chirish"}
            subtitle={confirmDelete ? "Barcha postlar va izohlar o'chadi. Qaytarib bo'lmaydi." : undefined}
            onClick={() => (confirmDelete ? wipe() : setConfirmDelete(true))}
          />
        </Section>
      </div>
      <PostSheet postId={openId} onClose={() => setOpenId(null)} />
      <EditProfile key={String(editing)} me={me} open={editing} onClose={() => setEditing(false)} />
    </>
  );
}
