import { Kurale } from "next/font/google";

/** Loaded on demand (dynamic import) — only when a user selects this family. */
export const font = Kurale({ subsets: ["latin","latin-ext","cyrillic"], weight: ["400"], display: "swap", preload: false });
