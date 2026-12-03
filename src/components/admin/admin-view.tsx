"use client";
import { useCallback, useEffect, useState } from "react";
import { Area, AreaChart, CartesianGrid, Cell, Label, Pie, PieChart, XAxis, YAxis } from "recharts";
import { Activity, ArrowDown, ArrowUp, Hash, Heart, MessageCircle, MessagesSquare, ShieldCheck, Users } from "@/components/icons";
import { AppBar } from "@/components/app-bar";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { ChartContainer, ChartTooltip, ChartTooltipContent, type ChartConfig } from "@/components/ui/chart";
import { Empty, EmptyDescription, EmptyHeader, EmptyMedia, EmptyTitle } from "@/components/ui/empty";
import { AdminMembers } from "./admin-members";
import { AdminReports } from "./admin-reports";
import { AdminBot } from "./admin-bot";
import { Progress } from "@/components/ui/progress";
import { Separator } from "@/components/ui/separator";
import { Skeleton } from "@/components/ui/skeleton";
import { ToggleGroup, ToggleGroupItem } from "@/components/ui/toggle-group";
import { useT, type Key } from "@/i18n";
import { api } from "@/lib/api";
import { haptic } from "@/lib/haptics";
import { cn } from "@/lib/utils";
import type { AdminStats } from "@/lib/types";
import { useCommunity } from "@/store/community-store";

const REFRESH_MS = 60_000;
type Metric = "posts" | "comments" | "users";

const GREEN = "#22c55e", SKY = "#38bdf8", VIOLET = "#a78bfa", AMBER = "#f59e0b";
const KIND_COLOR: Record<string, string> = { discussion: GREEN, question: SKY, article: VIOLET };

/** Week-over-week change of a daily series: last 7 days vs the 7 before (null when there is nothing to compare). */
function trend(series: AdminStats["series"] | undefined, key: Metric): { pct: number | null; up: boolean } | null {
  if (!series || series.length < 14) return null;
  const sum = (a: typeof series) => a.reduce((n, d) => n + d[key], 0);
  const cur = sum(series.slice(-7)), prev = sum(series.slice(-14, -7));
  if (cur === 0 && prev === 0) return null;
  return prev === 0 ? { pct: null, up: true } : { pct: Math.round(((cur - prev) / prev) * 100), up: cur >= prev };
}

function TrendBadge({ value }: { value: ReturnType<typeof trend> }) {
  const { t } = useT();
  if (!value) return null;
  const Icon = value.up ? ArrowUp : ArrowDown;
  return (
    <Badge variant="secondary" className={cn("h-5 gap-0.5 px-1.5 text-[11px] font-medium tabular-nums", value.up ? "bg-primary/12 text-primary" : "bg-destructive/10 text-destructive")}>
      <Icon className="size-3" />{value.pct == null ? t("admin.new") : `${Math.abs(value.pct)}%`}
    </Badge>
  );
}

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

  const kpis: { key: Key; icon: React.ReactNode; value?: number; trend?: ReturnType<typeof trend> }[] = [
    { key: "admin.users", icon: <Users />, value: data?.totals.users, trend: trend(data?.series, "users") },
    { key: "admin.active", icon: <Activity />, value: data?.totals.activeUsers },
    { key: "admin.posts", icon: <MessagesSquare />, value: data?.totals.posts, trend: trend(data?.series, "posts") },
    { key: "admin.comments", icon: <MessageCircle />, value: data?.totals.comments, trend: trend(data?.series, "comments") },
    { key: "admin.likes", icon: <Heart />, value: data?.totals.likes },
    { key: "admin.channels", icon: <Hash />, value: data?.totals.channels },
  ];

  const metricCfg: ChartConfig = { [metric]: { label: t(`admin.${metric}` as Key), color: GREEN } };
  const kindCfg: ChartConfig = Object.fromEntries((data?.kinds ?? []).map((k) => [k.kind, { label: t(`kind.${k.kind}` as Key), color: KIND_COLOR[k.kind] ?? AMBER }]));
  const kindTotal = (data?.kinds ?? []).reduce((n, k) => n + k.count, 0);
  const fmtDay = (d: string) => new Date(d).toLocaleDateString(undefined, { day: "numeric", month: "short" });

  return (
    <>
      <AppBar title={t("admin.title")} back />
      <div className="min-h-0 flex-1 overflow-y-auto overscroll-contain">
        <div className="mx-auto w-full max-w-3xl space-y-4 px-4 pb-10 pt-4">
          {error && !data && <p className="text-center text-sm text-muted-foreground">{t("err.load")}</p>}

          {/* KPI strip (ShadcnSpace statistics-02 layout): one card, divided cells */}
          <Card className="gap-0 p-0 shadow-xs">
            <CardContent className="grid grid-cols-2 p-0 sm:grid-cols-3">
              {kpis.map((k, i) => (
                <div key={k.key} className={cn("flex items-start justify-between gap-2 border-border p-4", i % 2 === 0 && "border-e sm:border-e", i < kpis.length - 2 && "border-b", i < kpis.length - 3 ? "sm:border-b" : "sm:border-b-0", (i + 1) % 3 !== 0 ? "sm:border-e" : "sm:border-e-0", i % 2 !== 0 && "max-sm:border-e-0")}>
                  <div className="flex min-w-0 flex-col gap-2">
                    <p className="truncate text-sm font-medium text-muted-foreground">{t(k.key)}</p>
                    <div className="flex flex-wrap items-center gap-x-2 gap-y-1">
                      {k.value == null ? <Skeleton className="h-7 w-14" /> : <span className="text-2xl font-semibold tabular-nums">{k.value.toLocaleString()}</span>}
                      <TrendBadge value={k.trend ?? null} />
                    </div>
                  </div>
                  <span className="grid size-9 shrink-0 place-items-center rounded-pill border border-border text-muted-foreground [&_svg]:size-4">{k.icon}</span>
                </div>
              ))}
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <CardTitle>{t("admin.activity")}</CardTitle>
              <CardDescription>{t("admin.activityHint")}</CardDescription>
              <ToggleGroup aria-label={t("admin.activity")} value={[metric]} onValueChange={(v) => { if (v[0]) { haptic.selection(); setMetric(v[0] as Metric); } }} variant="outline" size="sm" spacing={1} className="pt-1">
                {(["posts", "comments", "users"] as const).map((m) => <ToggleGroupItem key={m} value={m} className="rounded-pill px-3">{t(`admin.${m}` as Key)}</ToggleGroupItem>)}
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
                  <ol className="flex flex-col">
                    {data.channels.map((c, i) => {
                      const top = data.channels[0]?.count || 1;
                      return (
                        <li key={c.id}>
                          {i > 0 && <Separator className="my-3" />}
                          <div className="flex items-center gap-3">
                            <span className="grid size-8 shrink-0 place-items-center rounded-pill bg-primary/12 text-xs font-semibold text-primary">{i + 1}</span>
                            <div className="min-w-0 flex-1 space-y-1.5">
                              <div className="flex items-center justify-between gap-2">
                                <span className="truncate text-sm font-medium">{c.name}</span>
                                <span className="text-sm tabular-nums text-muted-foreground">{c.count.toLocaleString()}</span>
                              </div>
                              <Progress value={(c.count / top) * 100} className="h-1.5" />
                            </div>
                          </div>
                        </li>
                      );
                    })}
                  </ol>
                )}
              </CardContent>
            </Card>

            <Card>
              <CardHeader><CardTitle>{t("admin.kinds")}</CardTitle></CardHeader>
              <CardContent>
                {!data ? <Skeleton className="h-48 w-full" /> : data.kinds.length === 0 ? <p className="text-sm text-muted-foreground">{t("feed.emptyFeed")}</p> : (
                  <div className="flex flex-col gap-4">
                    <ChartContainer config={kindCfg} className="mx-auto aspect-square h-44">
                      <PieChart>
                        <ChartTooltip cursor={false} content={<ChartTooltipContent hideLabel nameKey="kind" />} />
                        <Pie data={data.kinds} dataKey="count" nameKey="kind" innerRadius={54} outerRadius={78} strokeWidth={3} paddingAngle={2}>
                          {data.kinds.map((k) => <Cell key={k.kind} fill={`var(--color-${k.kind})`} />)}
                          <Label content={({ viewBox }) => viewBox && "cx" in viewBox && "cy" in viewBox ? (
                            <text x={viewBox.cx} y={viewBox.cy} textAnchor="middle" dominantBaseline="middle">
                              <tspan x={viewBox.cx} y={(viewBox.cy ?? 0) - 8} className="fill-muted-foreground text-xs">{t("admin.total")}</tspan>
                              <tspan x={viewBox.cx} y={(viewBox.cy ?? 0) + 14} className="fill-foreground text-xl font-semibold">{kindTotal.toLocaleString()}</tspan>
                            </text>
                          ) : null} />
                        </Pie>
                      </PieChart>
                    </ChartContainer>
                    <ul className="space-y-2">
                      {data.kinds.map((k) => (
                        <li key={k.kind} className="flex items-center justify-between gap-2 text-sm">
                          <span className="flex items-center gap-2"><span aria-hidden className="h-4 w-1 rounded-full" style={{ background: KIND_COLOR[k.kind] ?? AMBER }} />{t(`kind.${k.kind}` as Key)}</span>
                          <span className="flex items-center gap-1.5 tabular-nums"><span className="font-medium">{k.count.toLocaleString()}</span><span className="text-muted-foreground">{kindTotal ? Math.round((k.count / kindTotal) * 100) : 0}%</span></span>
                        </li>
                      ))}
                    </ul>
                  </div>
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
          <AdminBot />
          <AdminReports />
          <AdminMembers />
        </div>
      </div>
    </>
  );
}
