import { IBM_Plex_Sans } from "next/font/google";

/** Loaded on demand (dynamic import) — only when a user selects this family. */
export const font = IBM_Plex_Sans({ subsets: ["latin", "latin-ext", "cyrillic"], display: "swap", preload: false, });
