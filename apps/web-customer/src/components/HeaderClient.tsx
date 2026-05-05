"use client";

import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import { clearAuth, getAuth } from "@/lib/auth";
import { getCart } from "@/lib/cart";

function cartCount() {
  return getCart().reduce((s, i) => s + i.qty, 0);
}

function itemClass(active: boolean) {
  return active ? "chip chip-active" : "chip";
}

export function HeaderClient() {
  const router = useRouter();
  const pathname = usePathname();
  const [count, setCount] = useState(0);
  const [email, setEmail] = useState<string | null>(null);
  const [q, setQ] = useState("");

  useEffect(() => {
    const refresh = () => {
      setCount(cartCount());
      setEmail(getAuth()?.user.email ?? null);
    };
    refresh();

    window.addEventListener("cartchange", refresh);
    window.addEventListener("authchange", refresh);
    window.addEventListener("storage", refresh);
    return () => {
      window.removeEventListener("cartchange", refresh);
      window.removeEventListener("authchange", refresh);
      window.removeEventListener("storage", refresh);
    };
  }, []);

  return (
    <div className="header-nav">
      <nav className="header-links text-sm text-[color:var(--muted)]" aria-label="Primary">
        <Link className={itemClass(pathname === "/")} href="/">
          Home
        </Link>
        <Link className={itemClass(pathname.startsWith("/products"))} href="/products">
          Products
        </Link>
        <Link className={itemClass(pathname.startsWith("/cart"))} href="/cart">
          Cart ({count})
        </Link>
        <Link className={itemClass(pathname.startsWith("/orders"))} href="/orders">
          Orders
        </Link>
        {email ? (
          <button
            className="chip"
            type="button"
            onClick={() => {
              clearAuth();
              location.href = "/";
            }}
          >
            Logout
          </button>
        ) : (
          <Link className={itemClass(pathname.startsWith("/login"))} href="/login">
            Login
          </Link>
        )}
      </nav>

      <form
        className="header-search"
        onSubmit={(e) => {
          e.preventDefault();
          const keyword = q.trim();
          router.push(keyword ? `/products?q=${encodeURIComponent(keyword)}` : "/products");
        }}
      >
        <input
          className="input input-compact"
          value={q}
          onChange={(e) => setQ(e.target.value)}
          placeholder="Search products..."
          aria-label="Search products"
        />
        <button className="btn btn-primary btn-compact" type="submit">
          Search
        </button>
      </form>
    </div>
  );
}
