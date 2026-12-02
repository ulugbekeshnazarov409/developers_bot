import { redirect } from "next/navigation";

/** Kept for old links and bookmarks: everything now lives in the single settings hub. */
export default function Page() {
  redirect("/settings");
}
