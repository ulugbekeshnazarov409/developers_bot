"use client";
import { useCallback, useEffect, useMemo, useState } from "react";
import { createPortal } from "react-dom";
import { useRouter } from "next/navigation";
import { AnimatePresence, motion } from "motion/react";
import { toast } from "sonner";
import { Download, Forward, ScanQr, X } from "@/components/icons";
import { Avatar } from "@/components/kit/avatar";
import { EASE } from "@/components/motion/reveal";
import { useTelegram } from "@/components/telegram-provider";
import { useBackButton } from "@/hooks/use-telegram-buttons";
import { useT } from "@/i18n";
import { routeStartParam } from "@/lib/deep-link";
import { haptic } from "@/lib/haptics";
import { devLink, parseStartParam, shareDev } from "@/lib/share";
import { cn } from "@/lib/utils";
import { qrSvg } from "./qr-svg";

export type QrPerson = { id: string; name: string; username: string | null; photoUrl: string | null };

/** Background gradient (from → to) + QR ink. The first one echoes Telegram's own profile-QR blue. */
const THEMES = [
  { from: "#5b7cfa", to: "#8db4ff", ink: "#4a67e8" },
  { from: "#0ea5e9", to: "#22d3ee", ink: "#0284c7" },
  { from: "#10b981", to: "#a3e635", ink: "#059669" },
  { from: "#f97316", to: "#facc15", ink: "#ea580c" },
  { from: "#ec4899", to: "#f97316", ink: "#db2777" },
  { from: "#8b5cf6", to: "#ec4899", ink: "#7c3aed" },
  { from: "#18181b", to: "#52525b", ink: "#18181b" },
] as const;
const THEME_KEY = "devbot-qr-theme";

/** Shrinks long @usernames so they always fit on one line of the ~16rem card (Telegram does the same). */
const labelPx = (label: string) => `${Math.max(13, Math.min(22, Math.floor(250 / (label.length * 0.68))))}px`;

const readTheme = () => { try { const v = Number(localStorage.getItem(THEME_KEY)); return v >= 0 && v < THEMES.length ? v : 0; } catch { return 0; } };

/**
 * Full-screen profile QR (Telegram-style): gradient backdrop, white card with a liquid-module QR that deep-links
 * into the Mini App (`startapp=dev_<id>`), colour themes, share / save, and Telegram's native scanner.
 */
export function QrSheet({ open, onClose, person }: { open: boolean; onClose: () => void; person: QrPerson }) {
  // mounted lazily on first open (always client-side then), and kept so AnimatePresence can play the exit
  const [mounted, setMounted] = useState(false);
  if (open && !mounted) setMounted(true);
  useBackButton(open ? onClose : null);
  useEffect(() => {
    if (!open) return;
    const k = (e: KeyboardEvent) => { if (e.key === "Escape") onClose(); };
    window.addEventListener("keydown", k);
    return () => window.removeEventListener("keydown", k);
  }, [open, onClose]);
  if (!mounted) return null;
  return createPortal(<AnimatePresence>{open && <QrScreen key="qr" onClose={onClose} person={person} />}</AnimatePresence>, document.body);
}

function QrScreen({ onClose, person }: { onClose: () => void; person: QrPerson }) {
  const { t } = useT();
  const router = useRouter();
  const { tg } = useTelegram();
  const [ti, setTi] = useState(readTheme);
  const theme = THEMES[ti];
  const link = devLink(person.id);
  const svg = useMemo(() => qrSvg(link, theme.ink), [link, theme.ink]);
  const label = person.username ? `@${person.username}` : person.name;
  const canScan = !!tg?.showScanQrPopup;

  const pickTheme = (i: number) => { haptic.selection(); setTi(i); try { localStorage.setItem(THEME_KEY, String(i)); } catch { /* private mode */ } };

  const scan = useCallback(() => {
    if (!tg?.showScanQrPopup) return;
    haptic.impact("light");
    tg.showScanQrPopup({ text: t("qr.scanHint") }, (text) => {
      const sp = parseStartParam(text);
      if (sp && routeStartParam(sp, router.push)) { haptic.notify("success"); onClose(); return true; }
      if (/^https?:\/\//i.test(text)) { tg.closeScanQrPopup?.(); if (tg.openLink) tg.openLink(text); else window.open(text, "_blank", "noopener"); return true; }
      tg.closeScanQrPopup?.();
      haptic.notify("error");
      toast.error(t("qr.unknown"));
      return true;
    });
  }, [tg, t, router, onClose]);

  const save = async () => {
    haptic.impact("light");
    try {
      const blob = await renderPng(svg, theme, label);
      const file = new File([blob], `${(person.username || person.name).replace(/[^\w-]+/g, "_")}-qr.png`, { type: "image/png" });
      if (navigator.canShare?.({ files: [file] })) { await navigator.share({ files: [file] }); return; }
      const url = URL.createObjectURL(blob);
      const a = Object.assign(document.createElement("a"), { href: url, download: file.name });
      document.body.appendChild(a); a.click(); a.remove();
      setTimeout(() => URL.revokeObjectURL(url), 4000);
      toast.success(t("qr.saved"));
    } catch (e) {
      if ((e as Error)?.name !== "AbortError") toast.error(t("qr.saveFailed"));
    }
  };

  const glass = "grid place-items-center bg-white/20 text-white outline-none ring-1 ring-white/25 backdrop-blur-md transition active:scale-95 focus-visible:ring-2 focus-visible:ring-white";

  return (
    <motion.div
      role="dialog" aria-modal="true" aria-label={t("qr.title")}
      initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} transition={{ duration: 0.25, ease: EASE }}
      className="fixed inset-0 z-[75] flex flex-col overflow-hidden pb-[calc(var(--tg-safe-bottom,0px)+env(safe-area-inset-bottom,0px))] pt-[calc(var(--tg-safe-top,0px)+env(safe-area-inset-top,0px))] text-white"
    >
      {/* backdrop: two-stop gradient + a soft radial glow; cross-fades between themes */}
      <AnimatePresence initial={false}>
        <motion.div key={ti} aria-hidden className="absolute inset-0"
          initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} transition={{ duration: 0.45, ease: EASE }}
          style={{ background: `radial-gradient(120% 70% at 50% 45%, ${theme.to}cc 0%, transparent 70%), linear-gradient(160deg, ${theme.from}, ${theme.to} 55%, ${theme.from})` }} />
      </AnimatePresence>

      <div className="relative flex items-center justify-between px-4 pt-3">
        <button type="button" aria-label={t("common.close")} onClick={onClose} className={cn(glass, "size-11 rounded-pill")}><X className="size-5" /></button>
        {canScan && (
          <button type="button" onClick={scan} className={cn(glass, "flex h-11 gap-2 rounded-pill px-4 text-[0.9375rem] font-semibold")}>
            <ScanQr className="size-5" />{t("qr.scan")}
          </button>
        )}
      </div>

      <div className="relative flex min-h-0 flex-1 items-center justify-center px-8">
        <motion.div
          initial={{ opacity: 0, y: 24, scale: 0.94 }} animate={{ opacity: 1, y: 0, scale: 1 }} exit={{ opacity: 0, y: 16, scale: 0.96 }}
          transition={{ type: "spring", stiffness: 320, damping: 30 }}
          className="relative w-full max-w-[20rem] rounded-4xl bg-white px-7 pb-6 pt-12 text-center shadow-2xl shadow-black/20"
        >
          <div className="absolute -top-9 left-1/2 -translate-x-1/2 rounded-full bg-white p-1 shadow-lg shadow-black/10">
            <Avatar name={person.name} id={person.id} src={person.photoUrl ?? undefined} className="size-[4.25rem] text-xl" />
          </div>
          <div aria-label={t("qr.title")} role="img" className="mx-auto aspect-square w-full [&>svg]:size-full" dangerouslySetInnerHTML={{ __html: svg }} />
          <p className="mt-4 whitespace-nowrap font-extrabold uppercase leading-tight tracking-tight transition-colors duration-300" style={{ color: theme.ink, fontSize: labelPx(label) }}>{label}</p>
          <p className="mt-1 text-[0.8125rem] text-zinc-500">{t("qr.hint")}</p>
        </motion.div>
      </div>

      <div className="relative flex items-center justify-between gap-2 px-4 pb-5">
        <button type="button" aria-label={t("qr.share")} onClick={() => { haptic.impact("light"); shareDev(person.id, person.name); }} className={cn(glass, "size-12 shrink-0 rounded-pill")}><Forward className="size-[1.375rem]" /></button>
        <div role="radiogroup" aria-label={t("qr.theme")} className={cn(glass, "no-scrollbar flex h-12 min-w-0 items-center gap-1.5 overflow-x-auto rounded-pill px-2.5")}>
          {THEMES.map((th, i) => (
            <button key={th.from} type="button" role="radio" aria-checked={i === ti} aria-label={`${t("qr.theme")} ${i + 1}`} onClick={() => pickTheme(i)}
              className={cn("size-[1.625rem] shrink-0 rounded-full outline-none ring-white transition-transform focus-visible:ring-2", i === ti ? "scale-110 ring-2 ring-offset-2 ring-offset-transparent" : "opacity-90 active:scale-90")}
              style={{ background: `linear-gradient(135deg, ${th.from}, ${th.to})` }} />
          ))}
        </div>
        <button type="button" aria-label={t("qr.save")} onClick={save} className={cn(glass, "size-12 shrink-0 rounded-pill")}><Download className="size-[1.375rem]" /></button>
      </div>
    </motion.div>
  );
}

/** Rasterises the QR card onto a 1080×1350 gradient poster (no remote images, so the canvas never taints). */
async function renderPng(svg: string, theme: (typeof THEMES)[number], label: string): Promise<Blob> {
  const W = 1080, H = 1350;
  const c = document.createElement("canvas"); c.width = W; c.height = H;
  const g = c.getContext("2d")!;
  const bg = g.createLinearGradient(0, 0, W, H);
  bg.addColorStop(0, theme.from); bg.addColorStop(0.55, theme.to); bg.addColorStop(1, theme.from);
  g.fillStyle = bg; g.fillRect(0, 0, W, H);

  const cw = 760, ch = 900, cx = (W - cw) / 2, cy = (H - ch) / 2;
  g.shadowColor = "rgba(0,0,0,0.18)"; g.shadowBlur = 60; g.shadowOffsetY = 20;
  g.fillStyle = "#fff"; g.beginPath(); g.roundRect(cx, cy, cw, ch, 72); g.fill();
  g.shadowColor = "transparent";

  const img = new Image();
  const url = URL.createObjectURL(new Blob([svg], { type: "image/svg+xml" }));
  await new Promise<void>((res, rej) => { img.onload = () => res(); img.onerror = rej; img.src = url; });
  const q = 620;
  g.drawImage(img, (W - q) / 2, cy + 70, q, q);
  URL.revokeObjectURL(url);

  g.fillStyle = theme.ink; g.textAlign = "center"; g.textBaseline = "alphabetic";
  let size = 64;
  const font = (s: number) => `800 ${s}px ui-sans-serif, system-ui, -apple-system, "Segoe UI", Roboto, sans-serif`;
  g.font = font(size);
  const text = label.toUpperCase();
  while (g.measureText(text).width > cw - 100 && size > 30) { size -= 2; g.font = font(size); }
  g.fillText(text, W / 2, cy + 70 + q + 110);

  return new Promise((res, rej) => c.toBlob((b) => (b ? res(b) : rej(new Error("toBlob"))), "image/png"));
}
