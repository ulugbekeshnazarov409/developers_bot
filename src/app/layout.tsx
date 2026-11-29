import type { Metadata, Viewport } from "next";
import Script from "next/script";
import { Toaster } from "sonner";
import { AppearanceApplier } from "@/components/appearance-applier";
import { TelegramProvider } from "@/components/telegram-provider";
import { Inter, JetBrains_Mono } from "next/font/google";
import { BOOT_SCRIPT } from "@/lib/boot-script";
import "./globals.css";

// Only the default UI + code families are preloaded. Everything else is loaded on demand (see lib/font-loader.ts).
const inter = Inter({ variable: "--font-inter", subsets: ["latin", "latin-ext", "cyrillic"], display: "swap" });
// Code font: not preloaded — fetched the first time a code block is actually rendered.
const jetbrains = JetBrains_Mono({ variable: "--font-jetbrains", subsets: ["latin", "latin-ext", "cyrillic"], display: "swap", preload: false });

export const metadata: Metadata = {
  title: "DevBot — AI developer assistant",
  description: "Stack'ingiz, darajangiz va uslubingizga moslashadigan AI developer hamkor.",
};

export const viewport: Viewport = {
  width: "device-width",
  initialScale: 1,
  viewportFit: "cover",
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html
      lang="uz"
      suppressHydrationWarning
      data-style="expressive"
      className={`${inter.variable} ${jetbrains.variable} style-nova h-full antialiased`}
    >
      <head>
        <Script src="https://telegram.org/js/telegram-web-app.js" strategy="beforeInteractive" />
        <script dangerouslySetInnerHTML={{ __html: BOOT_SCRIPT }} />
      </head>
      <body className="min-h-full"><TelegramProvider><AppearanceApplier>{children}</AppearanceApplier></TelegramProvider>
        <Toaster position="top-center" richColors /></body>
    </html>
  );
}
