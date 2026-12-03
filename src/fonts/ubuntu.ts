import { Ubuntu } from "next/font/google";

/** Loaded on demand (dynamic import) — only when a user selects this family. */
export const font = Ubuntu({ subsets: ["latin","latin-ext","cyrillic"], weight: ["300","400","500","700"], style: ["normal", "italic"], display: "swap", preload: false });
