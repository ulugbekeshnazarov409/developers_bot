"use client";
import { motion } from "motion/react";
import { MessageSquare, Trash2 } from "lucide-react";
import { Avatar } from "@/components/ui/avatar";
import { Button } from "@/components/ui/button";
import { Cell, Section } from "@/components/ui/cell";
import { Drawer, DrawerContent, DrawerTitle } from "@/components/ui/drawer";
import { useT, type Key } from "@/i18n";
import { ROLES } from "@/lib/onboarding-data";
import { useApp } from "@/store/app-store";

export function MenuDrawer({ open, onOpenChange }: { open: boolean; onOpenChange: (o: boolean) => void }) {
  const { t } = useT();
  const { conversations, activeId, setActive, deleteConversation, newConversation, profile } = useApp();
  const role = ROLES.find((r) => r.id === profile.role) ? t(`role.${profile.role}.l` as Key) : "";
  const close = () => onOpenChange(false);

  return (
    <Drawer open={open} onOpenChange={onOpenChange}>
      <DrawerContent>
        <div className="space-y-5 px-4 pb-4 pt-2">
          <DrawerTitle className="sr-only">{t("chat.menu")}</DrawerTitle>
          <div className="flex items-center gap-3.5 px-1">
            <Avatar name={profile.name || "D"} id="me" className="size-14 text-xl" />
            <div className="min-w-0">
              <p className="truncate text-[19px] font-semibold leading-tight">{profile.name}</p>
              <p className="truncate text-[14px] text-muted-foreground">{role} · {profile.stack.slice(0, 3).join(", ")}</p>
            </div>
          </div>

          <Button className="w-full" size="lg" onClick={() => { newConversation(); close(); }}>{t("menu.new")}</Button>

          <Section title={t("menu.convs")}>
            {conversations.length === 0 && <Cell title={t("menu.none")} />}
            {conversations.map((c, i) => (
              <motion.div key={c.id} initial={{ opacity: 0, x: -12 }} animate={{ opacity: 1, x: 0 }} transition={{ delay: i * 0.03 }}>
                <Cell
                  icon={<MessageSquare className="size-[18px]" />}
                  title={c.title}
                  selected={c.id === activeId}
                  onClick={() => { setActive(c.id); close(); }}
                  trailing={
                    <span role="button" aria-label={t("menu.delete")} onClick={(e) => { e.stopPropagation(); deleteConversation(c.id); }} className="rounded-full p-2 text-muted-foreground active:text-destructive">
                      <Trash2 className="size-4" />
                    </span>
                  }
                />
              </motion.div>
            ))}
          </Section>
        </div>
      </DrawerContent>
    </Drawer>
  );
}
