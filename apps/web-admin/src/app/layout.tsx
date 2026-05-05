import type { Metadata } from "next";
import Link from "next/link";
import { DM_Sans, Space_Grotesk } from "next/font/google";
import { AdminHeaderClient } from "@/components/AdminHeaderClient";
import "./globals.css";

const bodyFont = DM_Sans({
  subsets: ["latin"],
  variable: "--font-body",
  display: "swap",
});

const displayFont = Space_Grotesk({
  subsets: ["latin"],
  variable: "--font-display",
  display: "swap",
  weight: ["500", "600", "700"],
});

export const metadata: Metadata = {
  title: "TGDD Ops Console",
  description: "Admin web for the graduation project",
};

const initThemeScript = `
(() => {
  try {
    const saved = localStorage.getItem("admin-theme");
    const prefersLight = window.matchMedia("(prefers-color-scheme: light)").matches;
    const fallback = prefersLight ? "light" : "dark";
    const theme = saved === "light" || saved === "dark" ? saved : fallback;
    document.documentElement.setAttribute("data-theme", theme);
  } catch {
    document.documentElement.setAttribute("data-theme", "dark");
  }
})();
`;

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en" suppressHydrationWarning>
      <head>
        <script dangerouslySetInnerHTML={{ __html: initThemeScript }} />
      </head>
      <body className={`${bodyFont.variable} ${displayFont.variable}`}>
        <a
          href="#content"
          className="sr-only focus:not-sr-only focus:fixed focus:left-4 focus:top-4 focus:z-50 focus:rounded-xl focus:bg-[color:var(--text)] focus:px-4 focus:py-2 focus:text-sm focus:text-[color:var(--bg)]"
        >
          Skip to content
        </a>
        <header className="admin-header sticky top-0 z-50 border-b md:fixed md:inset-x-0 md:top-0">
          <div className="container flex min-h-16 flex-wrap items-center justify-between gap-2 py-2">
            <Link href="/" className="font-display text-sm font-semibold tracking-tight sm:text-base">
              TGDD Ops Console
            </Link>
            <AdminHeaderClient />
          </div>
        </header>
        <div id="content" className="pt-0 md:pt-16">{children}</div>
        <footer className="admin-footer mt-16 border-t py-10 text-[color:var(--muted)]">
          <div className="container text-sm">
            Operations workspace for catalog, orders, promotions, and audit compliance.
          </div>
        </footer>
      </body>
    </html>
  );
}