import { PT_Serif } from "next/font/google";

/** Loaded on demand (dynamic import) — only when a user selects this family. */
export const font = PT_Serif({ subsets: ["latin","latin-ext","cyrillic"], weight: ["400","700"], style: ["normal", "italic"], display: "swap", preload: false });
