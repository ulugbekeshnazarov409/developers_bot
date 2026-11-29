"use client";
import { useRouter } from "next/navigation";
import { Bell, Home, Languages, Palette, RotateCcw, Send, Trash2, UserPen, UserPlus, Vibrate, Type } from "@/components/icons";
import { toast } from "sonner";
import { AppBar } from "@/components/app-bar";
import { Cell, Section } from "@/components/kit/cell";
import { DropdownMenu } from "@/components/kit/menu";
import { Switch } from "@/components/ui/switch";
import { useConfirm } from "@/components/confirm-provider";
import { useTelegram } from "@/components/telegram-provider";
import { LANGS, tNow, useT } from "@/i18n";
import { ApiError, api } from "@/lib/api";
import { getTg } from "@/lib/telegram";
import { TelegramSection } from "./telegram-section";
import { inviteFriends, openBot } from "@/lib/share";
import { useApp } from "@/store/app-store";
import { useCommunity } from "@/store/community-store";
import { useState } from "react";

/** Settings hub. Grouped lists; Appearance and Typography Studio are dedicated pages. */
export function SettingsHome() {
  const { t, lang } = useT();
  const router = useRouter();
  const confirm = useConfirm();
  const { tg } = useTelegram();
  const { haptics, setHaptics, setLanguage, resetAll } = useApp();
  const { me, deleteAccount, updateMe } = useCommunity();
  const [home, setHome] = useState(false);
  const fail = (e: unknown) => toast.error(e instanceof ApiError ? e.message : tNow("err.network"));

  const changeLang = (l: string) => { setLanguage(l); api("/me", { method: "PATCH", json: { language: l } }).catch(() => null); };
  const wipe = async () => {
    if (!(await confirm({ title: t("prof.deleteTitle"), description: t("prof.deleteDesc"), confirmLabel: t("common.delete") }))) return;
    try { await deleteAccount(); resetAll(); router.replace("/onboarding"); } catch (e) { fail(e); }
  };
  const toggleBot = (on: boolean) => { if (on && tg?.requestWriteAccess) tg.requestWriteAccess(() => {}); updateMe({ notifyBot: on }).catch(fail); };

  return (
    <>
      <AppBar title={t("set.title")} back />
      <div className="min-h-0 flex-1 overflow-y-auto overscroll-contain">
        <div className="mx-auto w-full max-w-2xl space-y-6 p-4 pb-10 lg:p-6">
          <Section title={t("set.appearance")}>
            <Cell icon={<Palette className="size-[18px]" />} title={t("set.appearance")} subtitle={t("set.appearanceHint")} chevron onClick={() => router.push("/settings/appearance")} />
            <Cell icon={<Palette className="size-[18px]" />} title="shadcn/ui" subtitle="Base UI components" chevron onClick={() => router.push("/settings/components")} />
            <Cell icon={<Type className="size-[18px]" />} title={t("set.typography")} subtitle={t("set.typographyHint")} chevron onClick={() => router.push("/settings/typography")} />
          </Section>

          <Section title={t("prof.preferences")}>
            <DropdownMenu
              align="end"
              trigger={<button type="button" className="flex w-full items-center gap-3 px-3.5 py-2.5 text-left hover:bg-secondary"><Cell.Row icon={<Languages className="size-[18px]" />} title={t("prof.language")} value={LANGS.find((l) => l.id === lang)?.label ?? ""} /></button>}
              items={LANGS.map((l) => ({ label: l.label, checked: lang === l.id, onSelect: () => changeLang(l.id) }))}
            />
            <Cell icon={<Vibrate className="size-[18px]" />} title={t("prof.haptics")} trailing={<Switch checked={haptics} onCheckedChange={setHaptics} aria-label={t("prof.haptics")} />} />
          </Section>

          <Section title={t("set.notifications")}>
            <Cell icon={<Bell className="size-[18px]" />} title={t("prof.notifyBot")} subtitle={t("prof.notifyBotHint")} trailing={me ? <Switch checked={me.notifyBot} onCheckedChange={toggleBot} aria-label={t("prof.notifyBot")} /> : undefined} />
          </Section>

          <Section title={t("prof.telegram")}>
            <Cell icon={<Send className="size-[18px]" />} title={t("prof.openBot")} chevron onClick={openBot} />
            <Cell icon={<UserPlus className="size-[18px]" />} title={t("prof.invite")} chevron onClick={inviteFriends} />
            {!!getTg()?.addToHomeScreen && !home && <Cell icon={<Home className="size-[18px]" />} title={t("prof.homescreen")} chevron onClick={() => { getTg()?.addToHomeScreen?.(); setHome(true); }} />}
          </Section>

          <TelegramSection />

          <Section title={t("set.account")}>
            <Cell icon={<UserPen className="size-[18px]" />} title={t("dev.edit")} chevron onClick={() => router.push("/profile")} />
            <Cell icon={<RotateCcw className="size-[18px]" />} title={t("prof.redo")} onClick={() => { resetAll(); router.replace("/onboarding"); }} />
            <Cell icon={<Trash2 className="size-[18px]" />} destructive title={t("prof.deleteAcc")} onClick={wipe} />
          </Section>
        </div>
      </div>
    </>
  );
}
