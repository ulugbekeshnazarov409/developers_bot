"use client";
import { useCallback, useEffect, useState } from "react";
import { Area, AreaChart, Bar, BarChart, CartesianGrid, Cell, Pie, PieChart, XAxis, YAxis } from "recharts";
import { Activity, Hash, Heart, MessageCircle, MessagesSquare, ShieldCheck, Users } from "@/components/icons";
import { AppBar } from "@/components/app-bar";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { ChartContainer, ChartLegend, ChartLegendContent, ChartTooltip, ChartTooltipContent, type ChartConfig } from "@/components/ui/chart";
import { Empty, EmptyDescription, EmptyHeader, EmptyMedia, EmptyTitle } from "@/components/ui/empty";
import { Skeleton } from "@/components/ui/skeleton";
import { ToggleGroup, ToggleGroupItem } from "@/components/ui/toggle-group";
import { useT, type Key } from "@/i18n";
import { api } from "@/lib/api";
import { haptic } from "@/lib/haptics";
import type { AdminStats } from "@/lib/types";
import { useCommunity } from "@/store/community-store";

const REFRESH_MS = 60_000;
type Metric = "posts" | "comments" | "users";

const GREEN = "#22c55e", SKY = "#38bdf8", VIOLET = "#a78bfa", AMBER = "#f59e0b";
const KIND_COLOR: Record<string, string> = { discussion: GREEN, question: SKY, article: VIOLET };

/** Admin overview (gated by ADMIN_TELEGRAM_IDS on the server): live totals plus 14-day activity charts. */
export function AdminView() {
  const { t } = useT();
  const me = useCommunity((s) => s.me);
  const [data, setData] = useState<AdminStats | null>(null);
  const [error, setError] = useState(false);
  const [metric, setMetric] = useState<Metric>("posts");

  const load = useCallback(() => api<AdminStats>("/admin/stats").then((d) => { setData(d); setError(false); }).catch(() => setError(true)), []);
  useEffect(() => {
    if (!me?.isAdmin) return;
    load();
    const id = setInterval(() => { if (document.visibilityState === "visible") load(); }, REFRESH_MS);
    return () => clearInterval(id);
  }, [me?.isAdmin, load]);

  if (me && !me.isAdmin) {
    return (
      <>
        <AppBar title={t("admin.title")} back />
        <Empty className="flex-1">
          <EmptyHeader>
            <EmptyMedia variant="icon"><ShieldCheck /></EmptyMedia>
            <EmptyTitle>{t("admin.forbidden")}</EmptyTitle>
            <EmptyDescription>{t("admin.forbiddenHint")}</EmptyDescription>
          </EmptyHeader>
        </Empty>
      </>
    );
  }

  const kpis: { key: Key; icon: React.ReactNode; value?: number }[] = [
    { key: "admin.users", icon: <Users />, value: data?.totals.users },
    { key: "admin.active", icon: <Activity />, value: data?.totals.activeUsers },
    { key: "admin.posts", icon: <MessagesSquare />, value: data?.totals.posts },
    { key: "admin.comments", icon: <MessageCircle />, value: data?.totals.comments },
    { key: "admin.likes", icon: <Heart />, value: data?.totals.likes },
    { key: "admin.channels", icon: <Hash />, value: data?.totals.channels },
  ];

  const metricCfg: ChartConfig = { [metric]: { label: t(`admin.${metric}` as Key), color: GREEN } };
  const kindCfg: ChartConfig = Object.fromEntries((data?.kinds ?? []).map((k) => [k.kind, { label: t(`kind.${k.kind}` as Key), color: KIND_COLOR[k.kind] ?? AMBER }]));
  const channelCfg: ChartConfig = { count: { label: t("admin.posts"), color: GREEN } };
  const fmtDay = (d: string) => new Date(d).toLocaleDateString(undefined, { day: "numeric", month: "short" });

  return (
    <>
      <AppBar title={t("admin.title")} back />
      <div className="min-h-0 flex-1 overflow-y-auto overscroll-contain">
        <div className="mx-auto w-full max-w-3xl space-y-4 px-4 pb-10 pt-4">
          {error && !data && <p className="text-center text-sm text-muted-foreground">{t("err.load")}</p>}

          <div className="grid grid-cols-2 gap-3 sm:grid-cols-3">
            {kpis.map((k) => (
              <Card key={k.key} size="sm">
                <CardHeader>
                  <CardDescription className="flex items-center gap-1.5 [&_svg]:size-3.5">{k.icon}{t(k.key)}</CardDescription>
                  <CardTitle className="text-2xl font-semibold tabular-nums">{k.value == null ? <Skeleton className="h-7 w-14" /> : k.value.toLocaleString()}</CardTitle>
                </CardHeader>
              </Card>
            ))}
          </div>

          <Card>
            <CardHeader>
              <CardTitle>{t("admin.activity")}</CardTitle>
              <CardDescription>{t("admin.activityHint")}</CardDescription>
              <ToggleGroup aria-label={t("admin.activity")} value={[metric]} onValueChange={(v) => { if (v[0]) { haptic.selection(); setMetric(v[0] as Metric); } }} variant="outline" size="sm" spacing={1} className="pt-1">
                {(["posts", "comments", "users"] as const).map((m) => <ToggleGroupItem key={m} value={m} className="rounded-full px-3">{t(`admin.${m}` as Key)}</ToggleGroupItem>)}
              </ToggleGroup>
            </CardHeader>
            <CardContent>
              {!data ? <Skeleton className="h-56 w-full" /> : (
                <ChartContainer config={metricCfg} className="aspect-auto h-56 w-full">
                  <AreaChart data={data.series} margin={{ left: 0, right: 8, top: 8 }}>
                    <defs>
                      <linearGradient id="adm-fill" x1="0" y1="0" x2="0" y2="1">
                        <stop offset="0%" stopColor="var(--color-posts, currentColor)" stopOpacity={0.35} /><stop offset="100%" stopColor="var(--color-posts, currentColor)" stopOpacity={0} />
                      </linearGradient>
                    </defs>
                    <CartesianGrid vertical={false} />
                    <XAxis dataKey="date" tickLine={false} axisLine={false} tickMargin={8} minTickGap={24} tickFormatter={fmtDay} />
                    <YAxis tickLine={false} axisLine={false} width={28} allowDecimals={false} />
                    <ChartTooltip content={<ChartTooltipContent labelFormatter={(l) => fmtDay(String(l))} indicator="line" />} />
                    <Area dataKey={metric} type="monotone" stroke={`var(--color-${metric})`} strokeWidth={2} fill={`var(--color-${metric})`} fillOpacity={0.15} />
                  </AreaChart>
                </ChartContainer>
              )}
            </CardContent>
          </Card>

          <div className="grid gap-4 md:grid-cols-2">
            <Card>
              <CardHeader><CardTitle>{t("admin.topChannels")}</CardTitle></CardHeader>
              <CardContent>
                {!data ? <Skeleton className="h-48 w-full" /> : data.channels.length === 0 ? <p className="text-sm text-muted-foreground">{t("feed.emptyFeed")}</p> : (
                  <ChartContainer config={channelCfg} className="aspect-auto h-48 w-full">
                    <BarChart data={data.channels} layout="vertical" margin={{ left: 0, right: 8 }}>
                      <CartesianGrid horizontal={false} />
                      <YAxis dataKey="name" type="category" tickLine={false} axisLine={false} width={84} tickFormatter={(v: string) => (v.length > 12 ? `${v.slice(0, 11)}…` : v)} />
                      <XAxis type="number" hide allowDecimals={false} />
                      <ChartTooltip cursor={false} content={<ChartTooltipContent hideLabel />} />
                      <Bar dataKey="count" fill="var(--color-count)" radius={4} />
                    </BarChart>
                  </ChartContainer>
                )}
              </CardContent>
            </Card>

            <Card>
              <CardHeader><CardTitle>{t("admin.kinds")}</CardTitle></CardHeader>
              <CardContent>
                {!data ? <Skeleton className="h-48 w-full" /> : data.kinds.length === 0 ? <p className="text-sm text-muted-foreground">{t("feed.emptyFeed")}</p> : (
                  <ChartContainer config={kindCfg} className="mx-auto aspect-auto h-48 w-full">
                    <PieChart>
                      <ChartTooltip content={<ChartTooltipContent hideLabel nameKey="kind" />} />
                      <Pie data={data.kinds.map((k) => ({ ...k, fill: `var(--color-${k.kind})` }))} dataKey="count" nameKey="kind" innerRadius={44} outerRadius={72} strokeWidth={2}>
                        {data.kinds.map((k) => <Cell key={k.kind} fill={`var(--color-${k.kind})`} />)}
                      </Pie>
                      <ChartLegend content={<ChartLegendContent nameKey="kind" />} />
                    </PieChart>
                  </ChartContainer>
                )}
              </CardContent>
            </Card>
          </div>

          <Card>
            <CardHeader><CardTitle>{t("admin.topTags")}</CardTitle></CardHeader>
            <CardContent className="flex flex-wrap gap-1.5">
              {!data ? <Skeleton className="h-7 w-full" /> : data.tags.length === 0 ? <p className="text-sm text-muted-foreground">{t("feed.emptyFeed")}</p> : data.tags.map((x) => (
                <Badge key={x.tag} variant="secondary" className="h-7 gap-1.5 font-mono">#{x.tag}<span className="tabular-nums text-muted-foreground">{x.count}</span></Badge>
              ))}
            </CardContent>
          </Card>
        </div>
      </div>
    </>
  );
}
