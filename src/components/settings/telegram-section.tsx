"use client";
import { useRef, useState } from "react";
import { toast } from "sonner";
import { Crosshair, Phone, Trash2 } from "@/components/icons";
import { Cell, Section } from "@/components/kit/cell";
import { Switch } from "@/components/ui/switch";
import { Button } from "@/components/ui/button";
import { useConfirm } from "@/components/confirm-provider";
import { useT } from "@/i18n";
import { api, ApiError } from "@/lib/api";
import { haptic } from "@/lib/haptics";
import { openBot } from "@/lib/share";
import { timeAgo } from "@/lib/time";
import { getNativeLocation, openLocationSettings, useRequestContact } from "@/hooks/use-telegram-native";
import { useCommunity } from "@/store/community-store";
import type { Me } from "@/lib/types";

const setMe = (me: Me) => useCommunity.setState({ me });
const mask = (p: string) => p.replace(/^(\+?\d{3})\d+(\d{2})$/, "$1 ••• •• $2");

/**
 * Telegram-synced identity: phone number (via the bot's contact share, so it is verified by Telegram)
 * and coarse location (Telegram LocationManager / browser geolocation). Both are private by default.
 */
export function TelegramSection() {
  const { t } = useT();
  const confirm = useConfirm();
  const me = useCommunity((s) => s.me);
  const requestContact = useRequestContact();
  const [waiting, setWaiting] = useState(false);
  const [locating, setLocating] = useState(false);
  const polling = useRef(false);
  if (!me) return null;
  const fail = (e: unknown) => toast.error(e instanceof ApiError ? e.message : t("err.network"));

  const linkPhone = async () => {
    haptic.impact("light");
    const res = await requestContact();
    if (res === "unsupported") return openBot("phone"); // browser / old client: finish in the bot chat
    if (!res) return;
    // The number reaches us through the bot webhook, so poll briefly until it lands.
    setWaiting(true); polling.current = true;
    for (let i = 0; i < 12 && polling.current; i++) {
      await new Promise((r) => setTimeout(r, 1500));
      const fresh = await api<Me>("/me").catch(() => null);
      if (fresh?.phone) { setMe(fresh); haptic.notify("success"); toast.success(t("tg.phoneDone")); break; }
    }
    polling.current = false; setWaiting(false);
  };
  const removePhone = async () => {
    if (!(await confirm({ title: t("tg.phoneRemove"), description: t("tg.phonePrivate"), confirmLabel: t("common.delete") }))) return;
    api<Me>("/me/phone", { method: "DELETE" }).then(setMe).catch(fail);
  };

  const detect = async () => {
    haptic.impact("light"); setLocating(true);
    const r = await getNativeLocation();
    if (!r.ok) {
      setLocating(false); haptic.notify("error");
      toast.error(t("tg.locationDenied"), r.reason === "denied" ? { action: { label: "OK", onClick: openLocationSettings } } : undefined);
      return;
    }
    api<Me>("/me/location", { method: "PUT", json: r.coords }).then((m) => { setMe(m); haptic.notify("success"); toast.success(t("tg.locationSaved")); }).catch(fail).finally(() => setLocating(false));
  };
  const share = (shared: boolean) => api<Me>("/me/location", { method: "PATCH", json: { shared } }).then(setMe).catch(fail);
  const removeLocation = () => api<Me>("/me/location", { method: "DELETE" }).then(setMe).catch(fail);

  return (
    <Section title={t("tg.identity")} footer={t("tg.phonePrivate")}>
      <Cell
        icon={<Phone className="size-[18px]" />} title={t("tg.phone")}
        subtitle={waiting ? t("tg.phoneWait") : me.phone ? mask(me.phone) : t("tg.phoneNone")}
        trailing={me.phone
          ? <Button size="sm" variant="ghost" onClick={removePhone} aria-label={t("tg.phoneRemove")}><Trash2 className="size-4" /></Button>
          : <Button size="sm" variant="secondary" disabled={waiting} onClick={linkPhone}>{t("tg.phoneShare")}</Button>}
      />
      <Cell
        icon={<Crosshair className="size-[18px]" />} title={t("tg.location")}
        subtitle={me.locationAt ? t("tg.locationSet", { when: timeAgo(me.locationAt) }) : t("tg.locationNone")}
        trailing={<div className="flex items-center gap-1">
          {me.locationAt && <Button size="sm" variant="ghost" onClick={removeLocation} aria-label={t("tg.locationRemove")}><Trash2 className="size-4" /></Button>}
          <Button size="sm" variant="secondary" disabled={locating} onClick={detect}>{me.locationAt ? t("tg.locationUpdate") : t("tg.locationDetect")}</Button>
        </div>}
      />
      {me.locationAt && <Cell title={t("tg.locationShare")} subtitle={t("tg.locationShareHint")} trailing={<Switch checked={me.locationShared} onCheckedChange={share} aria-label={t("tg.locationShare")} />} />}
    </Section>
  );
}
