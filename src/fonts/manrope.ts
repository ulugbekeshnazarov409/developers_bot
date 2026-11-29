import { Manrope } from "next/font/google";

/** Loaded on demand (dynamic import) — only when a user selects this family. */
export const font = Manrope({ subsets: ["latin", "latin-ext", "cyrillic"], display: "swap", preload: false, });
