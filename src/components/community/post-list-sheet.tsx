"use client";
import { Drawer, DrawerContent, DrawerTitle } from "@/components/kit/drawer";
import { Cell, Section } from "@/components/kit/cell";
import { useBackButton } from "@/hooks/use-telegram-buttons";
import { useT } from "@/i18n";
import { timeAgo } from "@/lib/time";
import type { Post } from "@/lib/types";

/** Simple list drawer (My posts / Saved) — taps open the post sheet. */
export function PostListSheet({ title, posts, open, onClose, onOpenPost, empty }: { title: string; posts: Post[]; open: boolean; onClose: () => void; onOpenPost: (id: string) => void; empty: string }) {
  const { t } = useT();
  useBackButton(open ? onClose : null);
  return (
    <Drawer open={open} onOpenChange={(o) => !o && onClose()}>
      <DrawerContent>
        <div className="space-y-3 px-4 pb-4 pt-2">
          <DrawerTitle className="text-[length:calc(1.375rem*var(--fs-scale))] font-bold tracking-tight">{title}</DrawerTitle>
          <Section>
            {posts.length === 0 && <Cell title={empty} />}
            {posts.map((p) => <Cell key={p.id} title={p.title} subtitle={`${t("prof.stats", { likes: p.likes, comments: p.commentCount })} · ${timeAgo(p.createdAt)}`} chevron onClick={() => { onClose(); onOpenPost(p.id); }} />)}
          </Section>
        </div>
      </DrawerContent>
    </Drawer>
  );
}
