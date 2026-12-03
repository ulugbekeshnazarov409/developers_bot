"use client";
import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { motion } from "motion/react";
import { Crown, Info, Trophy } from "@/components/icons";
import { AppBar } from "@/components/app-bar";
import { Avatar } from "@/components/kit/avatar";
import { ChipRow } from "@/components/kit/chip-row";
import { Skeleton } from "@/components/ui/skeleton";
import { useT } from "@/i18n";
import { api } from "@/lib/api";
import { haptic } from "@/lib/haptics";
import type { Leaderboard } from "@/lib/types";
import { cn } from "@/lib/utils";

type Period = Leaderboard["period"];
type Row = Leaderboard["items"][number];

const MEDAL = ["#f5b301", "#a8b3c1", "#cd7f32"];
const fmt = (n: number) => n.toLocaleString();

function Podium({ rows, onOpen }: { rows: Row[]; onOpen: (id: string) => void }) {
  const { t } = useT();
  // classic 2 · 1 · 3 arrangement
  const order = [rows[1], rows[0], rows[2]].filter(Boolean);
  return (
    <div className="flex items-end justify-center gap-3 px-4 pb-2 pt-5">
      {order.map((r) => {
        const first = r.rank === 1;
        const c = MEDAL[Math.min(r.rank, 3) - 1];
        return (
          <motion.button key={r.member.id} type="button" onClick={() => onOpen(r.member.id)}
            initial={{ opacity: 0, y: 16 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: first ? 0 : 0.08, type: "spring", damping: 22, stiffness: 260 }}
            className="flex w-[30%] max-w-32 flex-col items-center outline-none focus-visible:ring-2 focus-visible:ring-ring">
            <span className="relative">
              {first && <Crown className="absolute -top-5 left-1/2 size-5 -translate-x-1/2" style={{ color: c }} aria-hidden />}
              <span className="block rounded-full p-[3px]" style={{ background: c }}>
                <Avatar name={r.member.name} id={r.member.id} src={r.member.photoUrl ?? undefined} className={cn("ring-2 ring-background", first ? "size-[4.5rem]" : "size-14")} />
              </span>
              <span className="absolute -bottom-1.5 left-1/2 grid size-6 -translate-x-1/2 place-items-center rounded-full text-xs font-bold text-white ring-2 ring-background" style={{ background: c }}>{r.rank}</span>
            </span>
            <span className="mt-3 w-full truncate text-center text-[length:calc(0.875rem*var(--fs-scale))] font-semibold">{r.me ? t("lb.you") : r.member.name.split(" ")[0]}</span>
            <span className="text-[length:calc(0.75rem*var(--fs-scale))] tabular-nums text-muted-foreground">{t("lb.pts", { n: fmt(r.points) })}</span>
            <span className={cn("mt-2 w-full rounded-t-xl", first ? "h-16" : r.rank === 2 ? "h-11" : "h-8")} style={{ background: `color-mix(in oklab, ${c} 22%, transparent)` }} aria-hidden />
          </motion.button>
        );
      })}
    </div>
  );
}

function RowItem({ r, onOpen }: { r: Row; onOpen: (id: string) => void }) {
  const { t } = useT();
  return (
    <button type="button" onClick={() => onOpen(r.member.id)}
      className={cn("flex w-full items-center gap-3 px-4 py-2.5 text-left outline-none transition-colors hover:bg-secondary/50 focus-visible:bg-secondary active:bg-secondary", r.me && "bg-primary/[0.06]")}>
      <span className="w-7 shrink-0 text-center text-[length:calc(0.875rem*var(--fs-scale))] font-semibold tabular-nums text-muted-foreground">{r.rank}</span>
      <Avatar name={r.member.name} id={r.member.id} src={r.member.photoUrl ?? undefined} className="size-10" />
      <span className="min-w-0 flex-1">
        <span className="block truncate font-medium">{r.me ? `${r.member.name} · ${t("lb.you")}` : r.member.name}</span>
        {r.member.role && <span className="t-meta block truncate">{r.member.role}</span>}
      </span>
      <span className="shrink-0 text-[length:calc(0.875rem*var(--fs-scale))] font-semibold tabular-nums">{fmt(r.points)}</span>
    </button>
  );
}

/** Contribution leaderboard (week / month / all time) with a podium and your own rank pinned at the bottom. */
export function LeaderboardView() {
  const { t } = useT();
  const router = useRouter();
  const [period, setPeriod] = useState<Period>("week");
  const [data, setData] = useState<Partial<Record<Period, Leaderboard | null>>>({});
  const cur = data[period];

  useEffect(() => {
    if (data[period] !== undefined) return;
    let live = true;
    api<Leaderboard>(`/leaderboard?period=${period}`).then((d) => live && setData((x) => ({ ...x, [period]: d }))).catch(() => live && setData((x) => ({ ...x, [period]: null })));
    return () => { live = false; };
  }, [period, data]);

  const open = (id: string) => { haptic.selection(); router.push(`/developers/${id}`); };
  const items = cur?.items ?? [];
  const meVisible = items.some((r) => r.me);

  return (
    <>
      <AppBar title={t("nav.leaderboard")} />
      <ChipRow value={period} onChange={(v) => setPeriod(v as Period)} label={t("nav.leaderboard")}
        items={(["week", "month", "all"] as const).map((p) => ({ id: p, label: t(`lb.${p}`) }))} />
      <div className="mx-auto min-h-0 w-full max-w-[var(--feed-w)] flex-1 overflow-y-auto overscroll-contain pb-4">
        {cur === undefined ? (
          <div className="space-y-3 p-4"><Skeleton className="h-40 w-full rounded-2xl" />{Array.from({ length: 6 }, (_, i) => <Skeleton key={i} className="h-12 w-full rounded-xl" />)}</div>
        ) : !items.length ? (
          <div className="flex flex-col items-center gap-2 px-8 py-16 text-center text-muted-foreground"><Trophy className="size-10" /><p>{t("lb.empty")}</p></div>
        ) : (
          <>
            <Podium rows={items.slice(0, 3)} onOpen={open} />
            <div className="mx-3 overflow-hidden rounded-2xl border border-border bg-card">
              {items.slice(3).map((r) => <RowItem key={r.member.id} r={r} onOpen={open} />)}
              {items.length <= 3 && <p className="t-meta px-4 py-3 text-center">{t("lb.more")}</p>}
            </div>
          </>
        )}
        <p className="t-meta mx-4 mt-4 flex gap-2"><Info className="mt-0.5 size-3.5 shrink-0" />{t("lb.how")}</p>
      </div>
      {cur && !meVisible && (
        <div className="hairline-t bg-background px-4 py-3">
          <div className="mx-auto flex max-w-[var(--feed-w)] items-center gap-3">
            <Trophy className="size-5 text-primary" />
            <p className="flex-1 text-[length:calc(0.875rem*var(--fs-scale))]">{cur.me ? t("lb.myRank", { rank: cur.me.rank, n: fmt(cur.me.points) }) : t("lb.noPoints")}</p>
          </div>
        </div>
      )}
    </>
  );
}
