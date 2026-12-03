import { Permanent_Marker } from "next/font/google";

/** Loaded on demand (dynamic import) — only when a user selects this family. */
export const font = Permanent_Marker({ subsets: ["latin"], weight: ["400"], display: "swap", preload: false });
