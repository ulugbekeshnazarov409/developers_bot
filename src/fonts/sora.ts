import { Sora } from "next/font/google";

/** Loaded on demand (dynamic import) — only when a user selects this family. */
export const font = Sora({ subsets: ["latin", "latin-ext"], display: "swap", preload: false, });
