"use client";
import { useState } from "react";
import { Plus } from "lucide-react";
import { motion } from "motion/react";
import { Button } from "@/components/ui/button";
import { Chip } from "@/components/onboarding/choice";
import { getTg } from "@/lib/telegram";
import { useCommunity } from "@/store/community-store";
import { PageHeader } from "./page-header";
import { PostCard } from "./post-card";
import { PostSheet } from "./post-sheet";
import { ComposerSheet } from "./composer-sheet";

export function FeedView() {
  const posts = useCommunity((s) => s.posts);
  const channels = useCommunity((s) => s.channels);
  const [channel, setChannel] = useState<string>("all");
  const [composer, setComposer] = useState(false);
  // Deep link: t.me/<bot>?startapp=post_<id>
  const [openId, setOpenId] = useState<string | null>(() => {
    const sp = getTg()?.initDataUnsafe.start_param;
    return sp?.startsWith("post_") ? sp.slice(5) : null;
  });

  const list = posts.filter((p) => channel === "all" || p.channelId === channel).sort((a, b) => b.createdAt - a.createdAt);

  return (
    <>
      <PageHeader title="Community" subtitle="Developerlar hamjamiyati" />
      <div className="flex shrink-0 gap-2 overflow-x-auto px-4 pb-3 [scrollbar-width:none]">
        <Chip label="Barchasi" selected={channel === "all"} onClick={() => setChannel("all")} />
        {channels.map((c) => <Chip key={c.id} label={c.name} selected={channel === c.id} onClick={() => setChannel(c.id)} />)}
      </div>

      <div className="relative flex-1 space-y-3 overflow-y-auto overscroll-contain px-4 pb-24">
        {list.length === 0 && <p className="py-16 text-center text-[15px] text-muted-foreground">Bu kanalda hali post yo&apos;q. Birinchi bo&apos;ling!</p>}
        {list.map((p, i) => (
          <motion.div key={p.id} initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: Math.min(i, 6) * 0.04 }}>
            <PostCard post={p} onOpen={setOpenId} />
          </motion.div>
        ))}
      </div>

      <Button size="icon-lg" aria-label="Yangi post" onClick={() => setComposer(true)} className="absolute bottom-[calc(5.25rem+var(--tg-safe-bottom,0px))] right-4 z-10 size-14 shadow-xl shadow-primary/40">
        <Plus className="size-6" />
      </Button>

      <PostSheet postId={openId} onClose={() => setOpenId(null)} />
      <ComposerSheet open={composer} onClose={() => setComposer(false)} onCreated={setOpenId} />
    </>
  );
}
