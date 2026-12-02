"use client";
import { Toaster } from "@/components/ui/sonner";
import { useApp } from "@/store/app-store";

/** shadcn Sonner wrapper, themed from the app's own appearance preference (not next-themes). */
export function AppToaster() {
  const theme = useApp((s) => s.theme);
  return <Toaster position="top-center" richColors theme={theme === "dark" || theme === "light" ? theme : "system"} />;
}
