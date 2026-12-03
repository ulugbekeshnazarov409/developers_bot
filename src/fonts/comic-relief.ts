import { Comic_Relief } from "next/font/google";

/** Loaded on demand (dynamic import) — only when a user selects this family. */
export const font = Comic_Relief({ subsets: ["latin","latin-ext","cyrillic"], weight: ["400","700"], display: "swap", preload: false });
