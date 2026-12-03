import { Neucha } from "next/font/google";

/** Loaded on demand (dynamic import) — only when a user selects this family. */
export const font = Neucha({ subsets: ["latin","cyrillic"], weight: ["400"], display: "swap", preload: false });
