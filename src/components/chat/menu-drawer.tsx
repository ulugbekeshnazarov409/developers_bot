"use client";
import { useRouter } from "next/navigation";
import { MessageSquare, RotateCcw, Trash2, Vibrate } from "lucide-react";
import { Drawer, DrawerContent, DrawerTitle } from "@/components/ui/drawer";
import { Cell, Section } from "@/components/ui/cell";
import { Switch } from "@/components/ui/switch";
import { Button } from "@/components/ui/button";
import { ROLES } from "@/lib/onboarding-data";
import { useApp } from "@/store/app-store";

export function MenuDrawer({ open, onOpenChange }: { open: boolean; onOpenChange: (o: boolean) => void }) {
  const router = useRouter();
  const { conversations, activeId, setActive, deleteConversation, newConversation, profile, haptics, setHaptics, resetAll } = useApp();
  const role = ROLES.find((r) => r.id === profile.role)?.label;
  const close = () => onOpenChange(false);

  return (
    <Drawer open={open} onOpenChange={onOpenChange}>
      <DrawerContent>
        <div className="space-y-5 px-4 pb-4 pt-2">
          <DrawerTitle className="sr-only">Menyu</DrawerTitle>

          <div className="flex items-center gap-3.5 px-1">
            <span className="grid size-14 place-items-center rounded-full bg-gradient-to-br from-primary to-fuchsia-500 text-xl font-bold text-primary-foreground">{(profile.name[0] ?? "D").toUpperCase()}</span>
            <div className="min-w-0">
              <p className="truncate text-[19px] font-semibold leading-tight">{profile.name}</p>
              <p className="truncate text-[14px] text-muted-foreground">{role} · {profile.stack.slice(0, 3).join(", ")}</p>
            </div>
          </div>

          <Button className="w-full" size="lg" onClick={() => { newConversation(); close(); }}>Yangi suhbat</Button>

          <Section title="Suhbatlar">
            {conversations.length === 0 && <Cell title="Hali suhbat yo'q" />}
            {conversations.map((c) => (
              <Cell
                key={c.id}
                icon={<MessageSquare className="size-[18px]" />}
                title={c.title}
                selected={c.id === activeId}
                onClick={() => { setActive(c.id); close(); }}
                trailing={
                  <span
                    role="button"
                    aria-label="O'chirish"
                    onClick={(e) => { e.stopPropagation(); deleteConversation(c.id); }}
                    className="rounded-full p-2 text-muted-foreground active:text-destructive"
                  >
                    <Trash2 className="size-4" />
                  </span>
                }
              />
            ))}
          </Section>

          <Section title="Sozlamalar">
            <Cell icon={<Vibrate className="size-[18px]" />} title="Haptic feedback" trailing={<Switch checked={haptics} onCheckedChange={setHaptics} aria-label="Haptic feedback" />} />
            <Cell icon={<RotateCcw className="size-[18px]" />} title="Onboarding'ni qayta boshlash" destructive onClick={() => { resetAll(); router.replace("/onboarding"); }} />
          </Section>
        </div>
      </DrawerContent>
    </Drawer>
  );
}
