"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { getAuth } from "@/lib/auth";
import { listOrders, type Order } from "@/lib/clientApi";
import { formatVnd } from "@/lib/money";

export default function OrdersPage() {
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [orders, setOrders] = useState<Order[] | null>(null);

  useEffect(() => {
    const auth = getAuth();
    if (!auth?.accessToken) return;

    let cancelled = false;
    queueMicrotask(() => {
      if (cancelled) return;
      setBusy(true);
      setError(null);
      listOrders()
        .then((o) => {
          if (!cancelled) setOrders(o);
        })
        .catch((e: unknown) => {
          if (!cancelled) setError(e instanceof Error ? e.message : "Failed to load orders");
        })
        .finally(() => {
          if (!cancelled) setBusy(false);
        });
    });
    return () => {
      cancelled = true;
    };
  }, []);

  const auth = typeof window !== "undefined" ? getAuth() : null;

  return (
    <main className="container py-10">
      <div className="flex items-end justify-between gap-4">
        <div>
          <div className="text-xs font-semibold tracking-widest text-[color:var(--muted)]">ORDERS</div>
          <h1 className="mt-2 text-2xl font-semibold">Order history</h1>
          <div className="mt-2 text-sm text-[color:var(--muted)]">
            {auth?.user.email ? `Signed in as ${auth.user.email}` : "Not signed in"}
          </div>
        </div>
        <Link className="chip" href="/">
          Home
        </Link>
      </div>

      {!auth?.accessToken ? (
        <section className="card mt-6 p-6">
          <div className="text-[color:var(--text)]">Login required.</div>
          <div className="mt-2 text-sm text-[color:var(--muted)]">Sign in to view your orders.</div>
          <div className="mt-4">
            <Link className="chip" href={`/login?next=${encodeURIComponent("/orders")}`}>
              Login
            </Link>
          </div>
        </section>
      ) : (
        <section className="card mt-6 overflow-hidden">
          <div className="border-b border-black/10 px-5 py-4 text-sm font-semibold">Recent orders</div>

          {error ? (
            <div className="m-5 callout callout-danger text-sm">
              {error}
            </div>
          ) : null}

          {busy ? (
            <div className="p-5 text-sm text-[color:var(--muted)]">Loading...</div>
          ) : orders && orders.length === 0 ? (
            <div className="p-5 text-sm text-[color:var(--muted)]">No orders yet.</div>
          ) : orders ? (
            <div className="divide-y divide-black/10">
              {orders.map((o) => (
                <div key={o.id} className="grid gap-2 p-5 sm:grid-cols-[1fr_auto] sm:items-center">
                  <div>
                    <div className="text-sm text-[color:var(--muted)]">
                      <span className="font-medium text-[color:var(--text)]">#{String(o.id).slice(0, 8)}</span>{" "}
                      <span className="text-[color:var(--muted2)]">({new Date(o.createdAt).toLocaleString("en-US")})</span>
                    </div>
                    <div className="mt-1 text-xs text-[color:var(--muted)]">
                      Status: {o.status} | Payment: {o.paymentStatus}
                    </div>
                    <div className="mt-2 text-sm">
                      Total: <span className="font-semibold">{formatVnd(o.totals?.total ?? 0)}</span>
                    </div>
                  </div>
                  <div className="flex gap-2">
                    <Link className="chip" href={`/orders/${encodeURIComponent(o.id)}`}>
                      View
                    </Link>
                  </div>
                </div>
              ))}
            </div>
          ) : (
            <div className="p-5 text-sm text-[color:var(--muted)]">No data.</div>
          )}
        </section>
      )}
    </main>
  );
}
