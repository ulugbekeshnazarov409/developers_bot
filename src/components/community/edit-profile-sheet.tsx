"use client";
import { useState } from "react";
import { toast } from "sonner";
import { Drawer, DrawerContent, DrawerTitle } from "@/components/ui/drawer";
import { Input } from "@/components/ui/input";
import { Select } from "@/components/ui/select";
import { Textarea } from "@/components/ui/textarea";
import { MainAction } from "@/components/main-action";
import { tNow, useT, type Key } from "@/i18n";
import { ApiError } from "@/lib/api";
import { ROLES, STACK } from "@/lib/onboarding-data";
import type { Me } from "@/lib/types";
import { Chip } from "@/components/onboarding/choice";
import { useCommunity } from "@/store/community-store";

function Form({ me, onClose }: { me: Me; onClose: () => void }) {
  const { t } = useT();
  const updateMe = useCommunity((s) => s.updateMe);
  const [name, setName] = useState(me.name);
  const [bio, setBio] = useState(me.bio);
  const [city, setCity] = useState(me.city);
  const [role, setRole] = useState(me.role);
  const [stack, setStack] = useState(me.stack);
  const [busy, setBusy] = useState(false);

  const save = async () => {
    setBusy(true);
    try { await updateMe({ name: name.trim(), bio: bio.trim(), city: city.trim(), role, stack }); onClose(); }
    catch (e) { toast.error(e instanceof ApiError ? e.message : tNow("err.network")); }
    finally { setBusy(false); }
  };
  const toggle = (s: string) => setStack((x) => (x.includes(s) ? x.filter((y) => y !== s) : [...x, s]));

  return (
    <>
      <div className="space-y-3 px-4 pb-2 pt-2">
        <DrawerTitle className="t-display">{t("prof.edit")}</DrawerTitle>
        <Input aria-label={t("prof.name")} placeholder={t("prof.name")} value={name} onChange={(e) => setName(e.target.value)} maxLength={60} />
        <Select aria-label={t("ob.role")} value={role} onValueChange={setRole} placeholder={t("ob.role")} items={ROLES.map((r) => ({ value: r.id, label: t(`role.${r.id}.l` as Key), icon: r.icon && <r.icon className="size-4" /> }))} />
        <Input aria-label={t("prof.city")} placeholder={t("prof.city")} value={city} onChange={(e) => setCity(e.target.value)} maxLength={60} />
        <Textarea aria-label="Bio" placeholder={t("prof.bio")} value={bio} onChange={(e) => setBio(e.target.value)} rows={3} maxLength={300} />
        <div>
          <p className="t-overline pb-2">{t("dev.stack")}</p>
          <div className="flex flex-wrap gap-1.5">{STACK.map((s) => <Chip compact key={s} label={s} selected={stack.includes(s)} onClick={() => toggle(s)} />)}</div>
        </div>
      </div>
      <MainAction text={t("post.save")} disabled={name.trim().length < 2} loading={busy} onClick={save} />
    </>
  );
}

export function EditProfileSheet({ me, open, onClose }: { me: Me; open: boolean; onClose: () => void }) {
  return (
    <Drawer open={open} onOpenChange={(o) => !o && onClose()}>
      <DrawerContent>{open && <Form me={me} onClose={onClose} />}</DrawerContent>
    </Drawer>
  );
}
