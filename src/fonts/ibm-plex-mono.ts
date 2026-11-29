import { IBM_Plex_Mono } from "next/font/google";

/** Loaded on demand (dynamic import) — only when a user selects this family. */
export const font = IBM_Plex_Mono({ subsets: ["latin", "latin-ext", "cyrillic"], display: "swap", preload: false,
  weight: ["300", "400", "500", "600", "700"], });
