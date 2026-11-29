"use client";
import { useRouter } from "next/navigation";
import { ChevronRight } from "lucide-react";
import { Avatar } from "@/components/ui/avatar";
import { Drawer, DrawerContent, DrawerTitle } from "@/components/ui/drawer";
import { useBackButton } from "@/hooks/use-telegram-buttons";
import { useT } from "@/i18n";
import { MORE_GROUPS } from "@/lib/nav";
import { haptic } from "@/lib/haptics";
import { useCommunity } from "@/store/community-store";
import { UnreadDot } from "./nav-parts";

/** Every section that does not fit the bottom bar, plus the account row. */
export function MoreSheet({ open, onClose }: { open: boolean; onClose: () => void }) {
  const { t } = useT();
  const router = useRouter();
  const me = useCommunity((s) => s.me);
  useBackButton(open ? onClose : null);
  const go = (href: string) => { haptic.selection(); onClose(); router.push(href); };

  return (
    <Drawer open={open} onOpenChange={(o) => !o && onClose()}>
      <DrawerContent>
        <div className="space-y-3 px-4 pb-3 pt-2">
          <DrawerTitle className="sr-only">{t("nav.sections")}</DrawerTitle>
          {me && (
            <button onClick={() => go("/profile")} className="surface flex w-full items-center gap-3 rounded-lg p-3 text-left active:bg-secondary">
              <Avatar name={me.name} id={me.id} src={me.photoUrl ?? undefined} className="size-10" />
              <span className="min-w-0 flex-1"><span className="block truncate font-semibold leading-tight">{me.name}</span><span className="t-meta block truncate">{me.username ? `@${me.username}` : t("menu.account")}</span></span>
              <ChevronRight className="size-4 text-subtle" />
            </button>
          )}
          {MORE_GROUPS.map((group, gi) => (
            <div key={gi} className="surface overflow-hidden rounded-lg [&>*+*]:border-t [&>*+*]:border-border">
              {group.map((item) => {
                const Icon = item.icon;
                return (
                  <button key={item.id} onClick={() => go(item.href)} className="flex w-full items-center gap-3 px-3.5 py-3 text-left hover:bg-secondary active:bg-secondary">
                    <Icon className="size-[18px] text-text-2" strokeWidth={1.8} />
                    <span className="flex-1 text-[length:calc(0.9375rem*var(--fs-scale))]">{t(item.key)}</span>
                    {item.id === "notifications" && <UnreadDot />}
                    <ChevronRight className="size-4 text-subtle" />
                  </button>
                );
              })}
            </div>
          ))}
        </div>
      </DrawerContent>
    </Drawer>
  );
}
