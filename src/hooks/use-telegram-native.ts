"use client";
import { useCallback } from "react";
import { getTg } from "@/lib/telegram";

export type Coords = { latitude: number; longitude: number };
export type LocationResult = { ok: true; coords: Coords } | { ok: false; reason: "denied" | "unavailable" };

/** Native location: Telegram's LocationManager inside Telegram, the browser Geolocation API elsewhere. */
export function getNativeLocation(): Promise<LocationResult> {
  const lm = getTg()?.LocationManager;
  if (lm) {
    return new Promise((resolve) => {
      const read = () => {
        if (!lm.isLocationAvailable) return resolve({ ok: false, reason: "unavailable" });
        lm.getLocation((d) => resolve(d ? { ok: true, coords: { latitude: d.latitude, longitude: d.longitude } } : { ok: false, reason: "denied" }));
      };
      if (lm.isInited) read(); else lm.init(read);
    });
  }
  return new Promise((resolve) => {
    if (!navigator.geolocation) return resolve({ ok: false, reason: "unavailable" });
    navigator.geolocation.getCurrentPosition(
      (p) => resolve({ ok: true, coords: { latitude: p.coords.latitude, longitude: p.coords.longitude } }),
      (e) => resolve({ ok: false, reason: e.code === e.PERMISSION_DENIED ? "denied" : "unavailable" }),
      { enableHighAccuracy: false, timeout: 10_000, maximumAge: 60_000 },
    );
  });
}

export const openLocationSettings = () => getTg()?.LocationManager?.openSettings();

/** Asks Telegram for the user's own contact. The number is delivered to our bot webhook, never to the page. */
export function useRequestContact() {
  return useCallback(() => new Promise<boolean | "unsupported">((resolve) => {
    const tg = getTg();
    if (!tg?.requestContact) return resolve("unsupported");
    tg.requestContact((shared) => resolve(shared));
  }), []);
}
