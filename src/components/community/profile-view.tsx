"use client";
import { useState } from "react";
import { useRouter } from "next/navigation";
import { BadgeCheck, Bookmark, RotateCcw, Vibrate } from "lucide-react";
import { Cell, Section } from "@/components/ui/cell";
import { Switch } from "@/components/ui/switch";
import { useTelegram } from "@/components/telegram-provider";
import { ME } from "@/lib/community-data";
import { ROLES } from "@/lib/onboarding-data";
import { useApp } from "@/store/app-store";
import { useCommunity } from "@/store/community-store";
import { Avatar } from "./author";
import { PageHeader } from "./page-header";
import { PostSheet } from "./post-sheet";

export function ProfileView() {
  const router = useRouter();
  const { profile, haptics, setHaptics, resetAll } = useApp();
  const { posts, saved, liked, joined, following } = useCommunity();
  const { verified, user } = useTelegram();
  const [openId, setOpenId] = useState<string | null>(null);
  const mine = posts.filter((p) => p.authorId === ME);
  const savedPosts = posts.filter((p) => saved.includes(p.id));
  const received = mine.reduce((n, p) => n + p.likes + (liked.includes(p.id) ? 1 : 0), 0);
  const role = ROLES.find((r) => r.id === profile.role)?.label;

  const stats = [{ k: "Postlar", v: mine.length }, { k: "Layklar", v: received }, { k: "Kanallar", v: joined.length }, { k: "Kuzatuv", v: following.length }];

  return (
    <>
      <PageHeader title="Profil" />
      <div className="flex-1 space-y-6 overflow-y-auto overscroll-contain px-4 pb-24">
        <div className="rounded-2xl bg-card p-5 text-center">
          <Avatar name={profile.name} id={ME} className="mx-auto size-20 text-3xl" />
          <h2 className="mt-3 flex items-center justify-center gap-1.5 text-[22px] font-bold tracking-tight">
            {profile.name}
            {verified && <BadgeCheck className="size-5 text-primary" aria-label="Telegram orqali tasdiqlangan" />}
          </h2>
          <p className="text-[14px] text-muted-foreground">{role}{user?.username ? ` · @${user.username}` : ""}</p>
          <div className="mt-3 flex flex-wrap justify-center gap-1.5">
            {profile.stack.map((s) => <span key={s} className="rounded-md bg-primary/12 px-2 py-0.5 text-[12px] font-medium text-primary">{s}</span>)}
          </div>
          <div className="mt-5 grid grid-cols-4 gap-2 border-t border-border/70 pt-4">
            {stats.map((s) => (
              <div key={s.k}><p className="text-[20px] font-bold leading-none">{s.v}</p><p className="mt-1 text-[12px] text-muted-foreground">{s.k}</p></div>
            ))}
          </div>
        </div>

        <Section title="Mening postlarim">
          {mine.length === 0 && <Cell title="Hali post yo'q" subtitle="Feed'dan «+» bosib birinchi postingizni yozing" />}
          {mine.map((p) => <Cell key={p.id} title={p.title} subtitle={`${p.likes + (liked.includes(p.id) ? 1 : 0)} layk`} onClick={() => setOpenId(p.id)} />)}
        </Section>

        <Section title="Saqlanganlar">
          {savedPosts.length === 0 && <Cell icon={<Bookmark className="size-[18px]" />} title="Saqlangan post yo'q" />}
          {savedPosts.map((p) => <Cell key={p.id} icon={<Bookmark className="size-[18px]" />} title={p.title} onClick={() => setOpenId(p.id)} />)}
        </Section>

        <Section title="Sozlamalar">
          <Cell icon={<Vibrate className="size-[18px]" />} title="Haptic feedback" trailing={<Switch checked={haptics} onCheckedChange={setHaptics} aria-label="Haptic feedback" />} />
          <Cell icon={<RotateCcw className="size-[18px]" />} title="Onboarding'ni qayta boshlash" destructive onClick={() => { resetAll(); router.replace("/onboarding"); }} />
        </Section>
      </div>
      <PostSheet postId={openId} onClose={() => setOpenId(null)} />
    </>
  );
}
