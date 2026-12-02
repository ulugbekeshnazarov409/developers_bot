"use client";
import { useEffect, useMemo, useState } from "react";
import { Bar, BarChart, CartesianGrid, XAxis } from "recharts";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { ChartContainer, ChartLegend, ChartLegendContent, ChartTooltip, ChartTooltipContent, type ChartConfig } from "@/components/ui/chart";
import { Skeleton } from "@/components/ui/skeleton";
import { useT } from "@/i18n";
import { api } from "@/lib/api";
import type { ActivityItem } from "@/lib/types";

const DAYS = 14;
const DAY = 24 * 3600_000;

/** Posts and comments per day for the last 14 days, built from the member's real activity feed. */
export function ActivityChart({ items }: { items: ActivityItem[] }) {
  const { t } = useT();
  const config: ChartConfig = { posts: { label: t("admin.posts"), color: "#22c55e" }, comments: { label: t("admin.comments"), color: "#38bdf8" } };
  const { data, total } = useMemo(() => {
    const start = new Date(); start.setHours(0, 0, 0, 0);
    const first = start.getTime() - (DAYS - 1) * DAY;
    const days = Array.from({ length: DAYS }, (_, i) => ({ ts: first + i * DAY, posts: 0, comments: 0 }));
    let n = 0;
    for (const a of items) {
      const i = Math.floor((a.at - first) / DAY);
      if (i < 0 || i >= DAYS) continue;
      days[i][a.type === "post" ? "posts" : "comments"]++; n++;
    }
    return { data: days.map((d) => ({ ...d, day: new Date(d.ts).toLocaleDateString(undefined, { day: "numeric", month: "short" }) })), total: n };
  }, [items]);

  return (
    <Card size="sm">
      <CardHeader>
        <CardTitle>{t("prof.activity")}</CardTitle>
        <CardDescription>{t("admin.activityHint")} · {total}</CardDescription>
      </CardHeader>
      <CardContent>
        <ChartContainer config={config} className="aspect-auto h-32 w-full">
          <BarChart data={data} margin={{ left: 0, right: 0, top: 4 }}>
            <CartesianGrid vertical={false} />
            <XAxis dataKey="day" tickLine={false} axisLine={false} tickMargin={6} minTickGap={28} />
            <ChartTooltip cursor={false} content={<ChartTooltipContent />} />
            <ChartLegend content={<ChartLegendContent />} />
            <Bar dataKey="posts" stackId="a" fill="var(--color-posts)" radius={[0, 0, 3, 3]} />
            <Bar dataKey="comments" stackId="a" fill="var(--color-comments)" radius={[3, 3, 0, 0]} />
          </BarChart>
        </ChartContainer>
      </CardContent>
    </Card>
  );
}

/** Fetches a member's activity and renders the chart (used where the list itself isn't shown). */
export function MemberActivityChart({ id }: { id: string }) {
  const [items, setItems] = useState<ActivityItem[] | null>(null);
  useEffect(() => { let live = true; api<ActivityItem[]>(`/members/${id}/activity`).then((r) => live && setItems(r)).catch(() => live && setItems([])); return () => { live = false; }; }, [id]);
  return items ? <ActivityChart items={items} /> : <Skeleton className="h-52 w-full rounded-xl" />;
}
