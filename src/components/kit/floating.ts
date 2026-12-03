/**
 * The one surface every floating control over the feed shares — tab bar, For you / Following switch,
 * "New posts" and back-to-top: opaque card, hairline border, soft two-layer drop shadow (Telegram's floating chrome).
 * Opaque on purpose: backdrop blur is costly in Android WebView.
 */
export const FLOAT_SURFACE = "border border-border/70 bg-card shadow-[0_8px_28px_-8px_rgb(0_0_0/0.22),0_2px_6px_-2px_rgb(0_0_0/0.08)]";
