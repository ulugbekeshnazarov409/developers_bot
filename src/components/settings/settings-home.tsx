"use client";
import { useState } from "react";
import { useRouter } from "next/navigation";
import { toast } from "sonner";
import { Bell, Fullscreen, Home, Info, LifeBuoy, RotateCcw, Send, ShieldCheck, Trash2, UserPen, UserPlus, Vibrate } from "@/components/icons";
import { AppBar } from "@/components/app-bar";
import { EditProfileSheet } from "@/components/community/edit-profile-sheet";
import { useConfirm } from "@/components/confirm-provider";
import { Avatar } from "@/components/kit/avatar";
import { Cell, Section } from "@/components/kit/cell";
import { Select } from "@/components/kit/select";
import { useTelegram } from "@/components/telegram-provider";
import { Button } from "@/components/ui/button";
import { Switch } from "@/components/ui/switch";
import { LANGS, useT } from "@/i18n";
import { api } from "@/lib/api";
import { errorText } from "@/lib/error-text";
import { inviteFriends, openBot } from "@/lib/share";
import { canFullscreen, fullscreenPref, getTg, setFullscreen } from "@/lib/telegram";
import { useApp } from "@/store/app-store";
import { useCommunity } from "@/store/community-store";
import { AppearanceSection } from "./appearance-section";
import { TelegramSection } from "./telegram-section";

const VERSION = process.env.NEXT_PUBLIC_APP_VERSION ?? "0.1.0";

/**
 * The single settings hub: Account → Appearance → Preferences → Telegram → Application → danger zone.
 * Everything is edited in place (or in a sheet); no sub-pages.
 */
export function SettingsHome() {
  const { t, lang } = useT();
  const router = useRouter();
  const confirm = useConfirm();
  const { tg } = useTelegram();
  const { haptics, setHaptics, setLanguage, resetAll } = useApp();
  const { me, deleteAccount, updateMe } = useCommunity();
  const [editing, setEditing] = useState(false);
  const [home, setHome] = useState(false);
  const [full, setFull] = useState(fullscreenPref);
  const fail = (e: unknown) => toast.error(errorText(e));

  const changeLang = (l: string) => { setLanguage(l); api("/me", { method: "PATCH", json: { language: l } }).catch(() => null); };
  const wipe = async () => {
    if (!(await confirm({ title: t("prof.deleteTitle"), description: t("prof.deleteDesc"), confirmLabel: t("common.delete") }))) return;
    try { await deleteAccount(); resetAll(); router.replace("/onboarding"); } catch (e) { fail(e); }
  };
  const toggleBot = (on: boolean) => { if (on && tg?.requestWriteAccess) tg.requestWriteAccess((granted) => { if (granted) void api("/me/bot-access", { method: "POST" }).catch(() => null); }); updateMe({ notifyBot: on }).catch(fail); };
  const ico = "size-[18px]";

  return (
    <>
      <AppBar title={t("set.title")} back />
      <div className="min-h-0 flex-1 overflow-y-auto overscroll-contain">
        <div className="mx-auto w-full max-w-xl space-y-6 px-4 pb-10 pt-4">
          {me && (
            <section className="flex items-center gap-3.5 rounded-2xl border border-border bg-card p-4">
              <Avatar name={me.name} id={me.id} src={me.photoUrl ?? undefined} className="size-14" />
              <div className="min-w-0 flex-1">
                <p className="truncate font-semibold leading-tight">{me.name}</p>
                <p className="t-meta truncate">{me.username ? `@${me.username}` : t("menu.account")}</p>
              </div>
              <Button size="sm" variant="outline" className="shrink-0 rounded-pill" onClick={() => setEditing(true)} aria-label={t("dev.edit")}><UserPen /><span className="hidden min-[400px]:inline">{t("dev.edit")}</span></Button>
            </section>
          )}

          <TelegramSection />

          {me?.isAdmin && (
            <Section title={t("admin.title")}>
              <Cell icon={<ShieldCheck className={ico} />} title={t("admin.open")} chevron onClick={() => router.push("/admin")} />
            </Section>
          )}

          <AppearanceSection />

          <Section title={t("prof.preferences")}>
            <Cell
              icon={<span className="text-[13px] font-semibold uppercase">{lang}</span>} title={t("prof.language")}
              trailing={<Select aria-label={t("prof.language")} className="w-36" value={lang} onValueChange={changeLang} items={LANGS.map((l) => ({ value: l.id, label: l.label }))} />}
            />
            <Cell icon={<Vibrate className={ico} />} title={t("prof.haptics")} trailing={<Switch checked={haptics} onCheckedChange={setHaptics} aria-label={t("prof.haptics")} />} />
            <Cell icon={<Bell className={ico} />} title={t("prof.notifyBot")} subtitle={t("prof.notifyBotHint")} trailing={me ? <Switch checked={me.notifyBot} onCheckedChange={toggleBot} aria-label={t("prof.notifyBot")} /> : undefined} />
          </Section>

          <Section title={t("prof.telegram")}>
            <Cell icon={<Send className={ico} />} title={t("prof.openBot")} chevron onClick={() => openBot()} />
            <Cell icon={<UserPlus className={ico} />} title={t("prof.invite")} chevron onClick={inviteFriends} />
            {canFullscreen() && <Cell icon={<Fullscreen className={ico} />} title={t("set.fullscreen")} subtitle={t("set.fullscreenHint")} trailing={<Switch checked={full} onCheckedChange={(v) => { setFull(v); setFullscreen(v); }} aria-label={t("set.fullscreen")} />} />}
            {!!getTg()?.addToHomeScreen && !home && <Cell icon={<Home className={ico} />} title={t("prof.homescreen")} chevron onClick={() => { getTg()?.addToHomeScreen?.(); setHome(true); }} />}
          </Section>

          <Section title={t("set.about")} footer={t("set.synced")}>
            <Cell icon={<LifeBuoy className={ico} />} title={t("set.help")} subtitle={t("set.helpHint")} chevron onClick={() => openBot("help")} />
            <Cell icon={<Info className={ico} />} title={t("set.version")} value={`DevBot ${VERSION}`} />
          </Section>

          <Section title={t("set.danger")}>
            <Cell icon={<RotateCcw className={ico} />} title={t("prof.redo")} onClick={() => { resetAll(); router.replace("/onboarding"); }} />
            <Cell icon={<Trash2 className={ico} />} destructive title={t("prof.deleteAcc")} onClick={wipe} />
          </Section>
        </div>
      </div>
      {me && <EditProfileSheet me={me} open={editing} onClose={() => setEditing(false)} />}
    </>
  );
}
