import { getTg } from "@/lib/telegram";
import { useApp } from "@/store/app-store";

const on = () => useApp.getState().haptics;

/** Telegram haptic feedback; silently no-ops outside Telegram or when disabled in settings. */
export const haptic = {
  impact: (s: "light" | "medium" | "heavy" | "rigid" | "soft" = "light") => { if (on()) getTg()?.HapticFeedback?.impactOccurred(s); },
  selection: () => { if (on()) getTg()?.HapticFeedback?.selectionChanged(); },
  notify: (t: "error" | "success" | "warning") => { if (on()) getTg()?.HapticFeedback?.notificationOccurred(t); },
};
