import { Comic_Neue } from "next/font/google";

/** Loaded on demand (dynamic import) — only when a user selects this family. */
export const font = Comic_Neue({ subsets: ["latin"], weight: ["300","400","700"], style: ["normal", "italic"], display: "swap", preload: false });
