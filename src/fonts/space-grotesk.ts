import { Space_Grotesk } from "next/font/google";

/** Loaded on demand (dynamic import) — only when a user selects this family. */
export const font = Space_Grotesk({ subsets: ["latin", "latin-ext"], display: "swap", preload: false, });
