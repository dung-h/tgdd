import type { Metadata } from "next";
import Link from "next/link";
import { Manrope, Playfair_Display } from "next/font/google";
import { HeaderClient } from "@/components/HeaderClient";
import "./globals.css";

const bodyFont = Manrope({
  subsets: ["latin"],
  variable: "--font-body",
  display: "swap",
});

const displayFont = Playfair_Display({
  subsets: ["latin"],
  variable: "--font-display",
  display: "swap",
  weight: ["500", "600", "700"],
});

export const metadata: Metadata = {
  title: "Atelier Shopfront",
  description: "Customer web for the graduation project",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en">
      <body className={`${bodyFont.variable} ${displayFont.variable}`}>
        <a
          href="#content"
          className="sr-only focus:not-sr-only focus:fixed focus:left-4 focus:top-4 focus:z-50 focus:rounded-xl focus:bg-white focus:px-4 focus:py-2 focus:text-sm"
        >
          Skip to content
        </a>
        <header className="sticky top-0 z-50 border-b border-black/10 bg-[rgba(247,244,238,0.9)] backdrop-blur md:fixed md:inset-x-0 md:top-0">
          <div className="container flex min-h-16 flex-wrap items-center justify-between gap-3 py-2">
            <Link
              href="/"
              className="font-display flex items-center gap-2 text-lg font-semibold tracking-tight"
            >
              <span className="inline-block h-2.5 w-2.5 rounded-full bg-[var(--brand)]" />
              <span>Atelier Retail</span>
            </Link>
            <HeaderClient />
          </div>
        </header>
        <div id="content" className="pt-0 md:pt-20">
          {children}
        </div>
        <footer className="mt-16 border-t border-black/10 py-10 text-[color:var(--muted)]">
          <div className="container text-sm">
            Premium minimal storefront concept: Web + API + Offline-first Android.
          </div>
        </footer>
      </body>
    </html>
  );
}
