"use client";
import { useT } from "@/i18n";

export function SkipLink() {
  const { t } = useT();
  return <a href="#main" className="sr-only focus:not-sr-only focus:absolute focus:left-3 focus:top-3 focus:z-50 focus:rounded-md focus:bg-primary focus:px-3 focus:py-2 focus:text-primary-foreground">{t("nav.skip")}</a>;
}
