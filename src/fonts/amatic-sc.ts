import { Amatic_SC } from "next/font/google";

/** Loaded on demand (dynamic import) — only when a user selects this family. */
export const font = Amatic_SC({ subsets: ["latin","latin-ext","cyrillic"], weight: ["400","700"], display: "swap", preload: false });
