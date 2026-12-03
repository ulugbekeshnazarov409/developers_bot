"use client";
import { useEffect, useState } from "react";
import { toast } from "sonner";
import { BadgeCheck, Copy, ExternalLink, Github } from "@/components/icons";
import { Drawer, DrawerContent, DrawerTitle } from "@/components/kit/drawer";
import { Button } from "@/components/ui/button";
import { InputGroup, InputGroupAddon, InputGroupInput } from "@/components/ui/input-group";
import { Spinner } from "@/components/ui/spinner";
import { useT } from "@/i18n";
import { api } from "@/lib/api";
import { haptic } from "@/lib/haptics";
import { openExternal } from "@/lib/share";

type State = { login: string | null; verified: boolean; code: string | null };

/** Link a GitHub username, then prove ownership by putting a one-off code in the GitHub bio. */
export function GithubConnectSheet({ open, onClose, onChanged, linked, verified }: { open: boolean; onClose: () => void; onChanged: () => void; linked: string | null; verified: boolean }) {
  const { t } = useT();
  const [st, setSt] = useState<State>({ login: linked, verified, code: null });
  const [login, setLogin] = useState(linked ?? "");
  const [busy, setBusy] = useState<"" | "link" | "check" | "unlink">("");

  useEffect(() => {
    if (!open) return;
    api<State>("/me/github").then((s) => { setSt(s); if (s.login) setLogin(s.login); }).catch(() => {});
  }, [open]);

  const link = async () => {
    const v = login.trim().replace(/^@/, "").replace(/^https?:\/\/github\.com\//i, "").replace(/\/.*$/, "");
    if (!v) return;
    setBusy("link");
    try { const s = await api<State>("/me/github", { method: "PUT", json: { login: v } }); setSt(s); setLogin(s.login ?? v); haptic.notify("success"); onChanged(); }
    catch (e) { haptic.notify("error"); toast.error((e as { status?: number })?.status === 404 ? t("gh.notFound") : t("gh.failed")); }
    finally { setBusy(""); }
  };
  const check = async () => {
    setBusy("check");
    try {
      const r = await api<{ verified: boolean }>("/me/github/verify", { method: "POST" });
      setSt((s) => ({ ...s, verified: r.verified }));
      if (r.verified) { haptic.notify("success"); toast.success(t("gh.verifiedOk")); onChanged(); } else { haptic.notify("warning"); toast(t("gh.codeMissing")); }
    } catch { toast.error(t("gh.failed")); } finally { setBusy(""); }
  };
  const unlink = async () => {
    setBusy("unlink");
    try { await api("/me/github", { method: "DELETE" }); setSt({ login: null, verified: false, code: null }); setLogin(""); onChanged(); onClose(); }
    catch { toast.error(t("gh.failed")); } finally { setBusy(""); }
  };

  return (
    <Drawer open={open} onOpenChange={(o) => { if (!o) onClose(); }}>
      <DrawerContent>
        <div className="px-5 pb-5 pt-3">
          <div className="flex items-center gap-3">
            <span className="grid size-11 place-items-center rounded-full bg-foreground text-background"><Github className="size-5" /></span>
            <div>
              <DrawerTitle className="text-[length:calc(1.125rem*var(--fs-scale))] font-bold">{t("gh.connect")}</DrawerTitle>
              <p className="t-meta">{t("gh.connectHint")}</p>
            </div>
          </div>

          <form className="mt-5 flex gap-2" onSubmit={(e) => { e.preventDefault(); void link(); }}>
            <InputGroup className="h-11 flex-1 rounded-xl">
              <InputGroupAddon className="font-mono text-muted-foreground">github.com/</InputGroupAddon>
              <InputGroupInput aria-label={t("gh.username")} placeholder="username" value={login} onChange={(e) => setLogin(e.target.value)} autoCapitalize="none" autoCorrect="off" spellCheck={false} className="font-mono" />
            </InputGroup>
            <Button type="submit" className="h-11 rounded-xl px-4" disabled={!!busy || !login.trim()}>{busy === "link" ? <Spinner className="size-4" /> : st.login ? t("gh.update") : t("gh.link")}</Button>
          </form>

          {st.login && (st.verified ? (
            <p className="mt-4 flex items-center gap-2 rounded-xl bg-primary/10 px-3 py-2.5 text-[length:calc(0.875rem*var(--fs-scale))] font-medium text-primary"><BadgeCheck className="size-4" />{t("gh.verifiedAs", { login: st.login })}</p>
          ) : st.code && (
            <div className="mt-4 rounded-2xl border border-border bg-card p-4">
              <p className="font-semibold">{t("gh.verifyTitle")}</p>
              <ol className="mt-2 list-decimal space-y-1 pl-5 text-[length:calc(0.8125rem*var(--fs-scale))] text-muted-foreground">
                <li>{t("gh.step1")}</li><li>{t("gh.step2")}</li><li>{t("gh.step3")}</li>
              </ol>
              <button type="button" onClick={() => { navigator.clipboard?.writeText(st.code!); haptic.selection(); toast.success(t("ed.copied")); }}
                className="mt-3 flex w-full items-center justify-between rounded-xl border border-dashed border-border bg-background px-3 py-2.5 font-mono text-[length:calc(0.9375rem*var(--fs-scale))] font-semibold outline-none focus-visible:ring-2 focus-visible:ring-ring">
                {st.code}<Copy className="size-4 text-muted-foreground" />
              </button>
              <div className="mt-3 flex gap-2">
                <Button variant="outline" className="h-10 flex-1 gap-1.5 rounded-xl" onClick={() => openExternal("https://github.com/settings/profile")}><ExternalLink className="size-4" />{t("gh.openSettings")}</Button>
                <Button className="h-10 flex-1 rounded-xl" disabled={!!busy} onClick={check}>{busy === "check" ? <Spinner className="size-4" /> : t("gh.check")}</Button>
              </div>
            </div>
          ))}

          {st.login && <Button variant="ghost" className="mt-3 w-full text-destructive hover:text-destructive" disabled={!!busy} onClick={unlink}>{t("gh.unlink")}</Button>}
        </div>
      </DrawerContent>
    </Drawer>
  );
}
