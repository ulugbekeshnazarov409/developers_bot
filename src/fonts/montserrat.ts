import { Montserrat } from "next/font/google";

/** Loaded on demand (dynamic import) — only when a user selects this family. */
export const font = Montserrat({ subsets: ["latin","latin-ext","cyrillic"], style: ["normal", "italic"], display: "swap", preload: false });
