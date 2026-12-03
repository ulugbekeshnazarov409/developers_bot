import { Exo_2 } from "next/font/google";

/** Loaded on demand (dynamic import) — only when a user selects this family. */
export const font = Exo_2({ subsets: ["latin","latin-ext","cyrillic"], style: ["normal", "italic"], display: "swap", preload: false });
