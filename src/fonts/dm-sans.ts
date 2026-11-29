import { DM_Sans } from "next/font/google";

/** Loaded on demand (dynamic import) — only when a user selects this family. */
export const font = DM_Sans({ subsets: ["latin", "latin-ext"], display: "swap", preload: false, });
