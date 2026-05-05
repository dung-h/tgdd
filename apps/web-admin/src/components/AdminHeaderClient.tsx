"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useMemo, useState } from "react";

type Theme = "dark" | "light";

const NAV_ITEMS: Array<{ href: string; label: string }> = [
  { href: "/login", label: "Login" },
  { href: "/dashboard", label: "Dashboard" },
  { href: "/catalog", label: "Catalog" },
  { href: "/orders", label: "Orders" },
  { href: "/promotions", label: "Promotions" },
  { href: "/audit", label: "Audit Logs" },
];

function isActive(pathname: string, href: string) {
  if (href === "/") return pathname === "/";
  return pathname === href || pathname.startsWith(`${href}/`);
}

function nextTheme(theme: Theme): Theme {
  return theme === "dark" ? "light" : "dark";
}

function readInitialTheme(): Theme {
  if (typeof window === "undefined") return "dark";
  const docTheme = document.documentElement.getAttribute("data-theme");
  if (docTheme === "light" || docTheme === "dark") return docTheme;
  const saved = localStorage.getItem("admin-theme");
  if (saved === "light" || saved === "dark") return saved;
  return "dark";
}

export function AdminHeaderClient() {
  const pathname = usePathname();
  const [theme, setTheme] = useState<Theme>(readInitialTheme);

  const themeLabel = useMemo(() => (theme === "dark" ? "Dark" : "Light"), [theme]);

  return (
    <div className="admin-nav-wrap">
      <nav className="admin-nav text-sm text-[color:var(--muted)]" aria-label="Admin primary">
        {NAV_ITEMS.map((item) => (
          <Link
            key={item.href}
            href={item.href}
            className={isActive(pathname, item.href) ? "nav-link nav-link-active" : "nav-link"}
          >
            {item.label}
          </Link>
        ))}
      </nav>
      <button
        type="button"
        className="theme-switch"
        aria-label={`Switch to ${theme === "dark" ? "light" : "dark"} mode`}
        onClick={() => {
          const next = nextTheme(theme);
          document.documentElement.setAttribute("data-theme", next);
          localStorage.setItem("admin-theme", next);
          setTheme(next);
        }}
      >
        {themeLabel} mode
      </button>
    </div>
  );
}