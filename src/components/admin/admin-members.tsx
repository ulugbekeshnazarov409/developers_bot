"use client";
import { useEffect, useState } from "react";
import { ArrowDown, ChevronLeftIcon, ChevronRightIcon, Search } from "@/components/icons";
import { Avatar } from "@/components/kit/avatar";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { InputGroup, InputGroupAddon, InputGroupInput } from "@/components/ui/input-group";
import { Skeleton } from "@/components/ui/skeleton";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { useT, type Key } from "@/i18n";
import { api } from "@/lib/api";
import { haptic } from "@/lib/haptics";
import { cn } from "@/lib/utils";
import type { AdminUsers } from "@/lib/types";

type Sort = "joined" | "reputation" | "posts" | "comments";
const COLS: { sort: Sort; key: Key; num: boolean }[] = [
  { sort: "joined", key: "admin.joined", num: false },
  { sort: "posts", key: "dev.tab.posts", num: true },
  { sort: "comments", key: "admin.comments", num: true },
  { sort: "reputation", key: "dev.reputation", num: true },
];

/** Sortable, searchable, paged member table (ShadcnSpace table-01 layout) backed by /api/admin/users. */
export function AdminMembers() {
  const { t } = useT();
  const [q, setQ] = useState("");
  const [term, setTerm] = useState("");
  const [sort, setSort] = useState<Sort>("joined");
  const [page, setPage] = useState(0);
  const [data, setData] = useState<AdminUsers | null>(null);
  const [error, setError] = useState(false);

  useEffect(() => { const id = setTimeout(() => { setTerm(q.trim()); setPage(0); }, 300); return () => clearTimeout(id); }, [q]);
  useEffect(() => {
    let live = true;
    api<AdminUsers>(`/admin/users?${new URLSearchParams({ q: term, sort, page: String(page) })}`)
      .then((r) => { if (live) { setData(r); setError(false); } }).catch(() => live && setError(true));
    return () => { live = false; };
  }, [term, sort, page]);

  const pages = data ? Math.max(1, Math.ceil(data.total / data.pageSize)) : 1;
  const fmt = (d: string) => new Date(d).toLocaleDateString(undefined, { day: "numeric", month: "short", year: "2-digit" });

  return (
    <Card>
      <CardHeader className="gap-3">
        <CardTitle className="flex items-center justify-between gap-2">
          {t("admin.members")}
          {data && <Badge variant="secondary" className="tabular-nums">{data.total.toLocaleString()}</Badge>}
        </CardTitle>
        <InputGroup>
          <InputGroupAddon><Search /></InputGroupAddon>
          <InputGroupInput value={q} onChange={(e) => setQ(e.target.value)} placeholder={t("mem.search")} aria-label={t("mem.search")} />
        </InputGroup>
      </CardHeader>
      <CardContent className="px-0">
        {error && !data ? <p className="px-4 text-center text-sm text-muted-foreground">{t("err.load")}</p> : (
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead className="pl-4">{t("admin.member")}</TableHead>
                {COLS.map((c) => (
                  <TableHead key={c.sort} className={cn(c.num && "text-right", "last:pr-4")} aria-sort={sort === c.sort ? "descending" : "none"}>
                    <button type="button" onClick={() => { haptic.selection(); setSort(c.sort); setPage(0); }} className={cn("inline-flex items-center gap-1 whitespace-nowrap outline-none focus-visible:underline", sort === c.sort ? "text-foreground" : "text-muted-foreground")}>
                      {t(c.key)}{sort === c.sort && <ArrowDown className="size-3" />}
                    </button>
                  </TableHead>
                ))}
              </TableRow>
            </TableHeader>
            <TableBody>
              {!data ? Array.from({ length: 5 }, (_, i) => (
                <TableRow key={i}><TableCell colSpan={5} className="px-4"><Skeleton className="h-9 w-full" /></TableCell></TableRow>
              )) : data.items.length === 0 ? (
                <TableRow><TableCell colSpan={5} className="py-6 text-center text-muted-foreground">{t("feed.empty")}</TableCell></TableRow>
              ) : data.items.map((u) => (
                <TableRow key={u.id}>
                  <TableCell className="pl-4">
                    <div className="flex min-w-40 items-center gap-2.5">
                      <Avatar name={u.name} id={u.id} src={u.photoUrl ?? undefined} className="size-8" />
                      <div className="min-w-0">
                        <p className="truncate font-medium">{u.name}</p>
                        <p className="truncate text-xs text-muted-foreground">{u.username ? `@${u.username}` : u.role || "—"}</p>
                      </div>
                    </div>
                  </TableCell>
                  <TableCell className="whitespace-nowrap text-muted-foreground">{fmt(u.joined)}</TableCell>
                  <TableCell className="text-right tabular-nums">{u.posts}</TableCell>
                  <TableCell className="text-right tabular-nums">{u.comments}</TableCell>
                  <TableCell className="pr-4 text-right tabular-nums">{u.reputation}</TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        )}
        <div className="flex items-center justify-between gap-2 px-4 pt-3">
          <span className="text-xs tabular-nums text-muted-foreground">{page + 1} / {pages}</span>
          <div className="flex gap-2">
            <Button variant="outline" size="icon" aria-label="Previous" disabled={page === 0} onClick={() => setPage((p) => p - 1)}><ChevronLeftIcon /></Button>
            <Button variant="outline" size="icon" aria-label="Next" disabled={page + 1 >= pages} onClick={() => setPage((p) => p + 1)}><ChevronRightIcon /></Button>
          </div>
        </div>
      </CardContent>
    </Card>
  );
}
