"use client";
import { useRouter } from "next/navigation";
import { LogOut, MessageSquare, Plus, Trash2 } from "lucide-react";
import { Logo } from "@/components/logo";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";
import { useApp } from "@/store/app-store";
import { ROLES } from "@/lib/onboarding-data";
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuLabel, DropdownMenuSeparator, DropdownMenuTrigger } from "@/components/ui/dropdown-menu";

export function Sidebar({ onNavigate }: { onNavigate?: () => void }) {
  const router = useRouter();
  const { conversations, activeId, setActive, newConversation, deleteConversation, profile, resetAll } = useApp();
  const role = ROLES.find((r) => r.id === profile.role)?.label;

  return (
    <div className="flex h-full flex-col gap-4 p-4">
      <div className="flex items-center justify-between px-1 pt-1"><Logo /></div>

      <Button onClick={() => { newConversation(); onNavigate?.(); }} className="w-full justify-start" size="lg">
        <Plus /> Yangi suhbat
      </Button>

      <div className="-mx-1 flex-1 space-y-0.5 overflow-y-auto px-1">
        <p className="px-2 pb-2 pt-1 text-xs font-medium uppercase tracking-wider text-muted-foreground">Suhbatlar</p>
        {conversations.length === 0 && <p className="px-2 text-sm text-muted-foreground">Hali suhbat yo&apos;q</p>}
        {conversations.map((c) => (
          <div key={c.id} className={cn("group flex items-center rounded-lg transition-colors hover:bg-accent/60", c.id === activeId && "bg-accent")}>
            <button onClick={() => { setActive(c.id); onNavigate?.(); }} className="flex min-w-0 flex-1 items-center gap-2.5 px-2.5 py-2 text-left text-sm">
              <MessageSquare className="size-4 shrink-0 text-muted-foreground" />
              <span className="truncate">{c.title}</span>
            </button>
            <button aria-label="O'chirish" onClick={() => deleteConversation(c.id)} className="mr-1.5 rounded-md p-1.5 text-muted-foreground opacity-0 transition hover:text-destructive group-hover:opacity-100 focus-visible:opacity-100">
              <Trash2 className="size-3.5" />
            </button>
          </div>
        ))}
      </div>

      <DropdownMenu>
        <DropdownMenuTrigger asChild>
          <button className="flex items-center gap-3 rounded-xl border bg-card/70 p-3 text-left outline-none transition-colors hover:bg-accent/60">
            <span className="grid size-9 place-items-center rounded-full bg-gradient-to-br from-primary to-fuchsia-500 text-sm font-semibold text-primary-foreground">
              {(profile.name[0] ?? "D").toUpperCase()}
            </span>
            <span className="min-w-0 flex-1">
              <span className="block truncate text-sm font-medium">{profile.name}</span>
              <span className="block truncate text-xs text-muted-foreground">{role}</span>
            </span>
          </button>
        </DropdownMenuTrigger>
        <DropdownMenuContent align="start" side="top" className="w-60">
          <DropdownMenuLabel>{profile.stack.slice(0, 4).join(" · ")}</DropdownMenuLabel>
          <DropdownMenuSeparator />
          <DropdownMenuItem onSelect={() => { resetAll(); router.replace("/onboarding"); }}>
            <LogOut className="size-4" /> Onboarding&apos;ni qayta boshlash
          </DropdownMenuItem>
        </DropdownMenuContent>
      </DropdownMenu>
    </div>
  );
}
