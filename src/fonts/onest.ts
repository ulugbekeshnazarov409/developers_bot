import { Onest } from "next/font/google";

/** Loaded on demand (dynamic import) — only when a user selects this family. */
export const font = Onest({ subsets: ["latin", "latin-ext", "cyrillic"], display: "swap", preload: false, });
