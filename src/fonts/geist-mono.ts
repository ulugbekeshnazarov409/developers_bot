import { Geist_Mono } from "next/font/google";

/** Loaded on demand (dynamic import) — only when a user selects this family. */
export const font = Geist_Mono({ subsets: ["latin", "latin-ext", "cyrillic"], display: "swap", preload: false, });
