"use client";
import { useEffect, useRef } from "react";
import { api } from "@/lib/api";
import { useCommunity } from "@/store/community-store";
import { usePrefs } from "@/store/prefs-store";

/**
 * Keeps preferences in sync with the user profile:
 *  - adopts the server copy when it is newer (new device / reinstall),
 *  - pushes local changes (debounced) so every device follows.
 */
export function PrefsSync() {
  const serverPrefs = useCommunity((s) => s.me?.preferences);
  const synced = useRef(0);

  useEffect(() => {
    if (serverPrefs) { usePrefs.getState().hydrateFromServer(serverPrefs); synced.current = Math.max(synced.current, serverPrefs.updatedAt); }
  }, [serverPrefs]);

  useEffect(() => {
    let timer: ReturnType<typeof setTimeout> | undefined;
    const unsub = usePrefs.subscribe((s) => {
      if (!s.updatedAt || s.updatedAt <= synced.current) return;
      clearTimeout(timer);
      timer = setTimeout(() => {
        const snap = usePrefs.getState().snapshot();
        api("/me", { method: "PATCH", json: { preferences: snap } }).then(() => { synced.current = snap.updatedAt; }).catch(() => null);
      }, 1500);
    });
    return () => { unsub(); clearTimeout(timer); };
  }, []);

  return null;
}
