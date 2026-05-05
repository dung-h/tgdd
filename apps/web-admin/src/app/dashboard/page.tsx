"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { adminStats } from "@/lib/api";
import { getToken } from "@/lib/token";

export default function DashboardPage() {
  const token = getToken();
  const [stats, setStats] = useState<{ users: number; products: number; variants: number; orders: number } | null>(
    null,
  );
  const [err, setErr] = useState<string | null>(null);

  useEffect(() => {
    if (!token) return;
    adminStats(token)
      .then((s) => setStats(s))
      .catch((e: unknown) => setErr(e instanceof Error ? e.message : "Failed to load stats"));
  }, [token]);

  if (!token) {
    return (
      <main className="container py-6 sm:py-8 md:py-10">
        <section className="card p-5 sm:p-6 md:p-8">
          <div className="text-[color:var(--muted)]">Not logged in. Go to /login.</div>
        </section>
      </main>
    );
  }

  return (
    <main className="container py-6 sm:py-8 md:py-10">
      <section className="card p-5 sm:p-6 md:p-8">
        <div className="flex flex-wrap items-end justify-between gap-3">
          <div>
            <div className="text-xs font-semibold tracking-widest text-[color:var(--muted)]">OPERATIONS OVERVIEW</div>
            <h1 className="mt-2 text-2xl font-semibold">Dashboard</h1>
            <p className="mt-2 text-sm text-[color:var(--muted)]">
              Snapshot for user activity, catalog size, and order throughput.
            </p>
          </div>
          <div className="flex flex-wrap gap-2 text-sm">
            <Link className="btn" href="/orders">
              Open orders
            </Link>
            <Link className="btn" href="/catalog">
              Open catalog
            </Link>
          </div>
        </div>

        {err ? <div className="mt-6 text-sm text-[color:var(--danger)]">{err}</div> : null}

        {stats ? (
          <div className="mt-6 grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
            <div className="kpi-card">
              <div className="text-xs uppercase tracking-wide text-[color:var(--muted)]">Users</div>
              <div className="mt-2 text-3xl font-semibold">{stats.users}</div>
              <div className="mt-1 text-xs text-[color:var(--muted2)]">Registered accounts</div>
            </div>
            <div className="kpi-card">
              <div className="text-xs uppercase tracking-wide text-[color:var(--muted)]">Products</div>
              <div className="mt-2 text-3xl font-semibold">{stats.products}</div>
              <div className="mt-1 text-xs text-[color:var(--muted2)]">Catalog items</div>
            </div>
            <div className="kpi-card">
              <div className="text-xs uppercase tracking-wide text-[color:var(--muted)]">Variants</div>
              <div className="mt-2 text-3xl font-semibold">{stats.variants}</div>
              <div className="mt-1 text-xs text-[color:var(--muted2)]">Sellable SKUs</div>
            </div>
            <div className="kpi-card">
              <div className="text-xs uppercase tracking-wide text-[color:var(--muted)]">Orders</div>
              <div className="mt-2 text-3xl font-semibold">{stats.orders}</div>
              <div className="mt-1 text-xs text-[color:var(--muted2)]">Placed orders</div>
            </div>
          </div>
        ) : (
          <div className="mt-6 text-sm text-[color:var(--muted)]">Loading KPI cards...</div>
        )}
      </section>
    </main>
  );
}