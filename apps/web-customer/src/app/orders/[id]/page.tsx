"use client";

import Image from "next/image";
import Link from "next/link";
import { useParams, useRouter } from "next/navigation";
import { useEffect, useMemo, useState } from "react";
import { getAuth } from "@/lib/auth";
import {
  cancelOrder,
  createPaymentIntent,
  getOrder,
  type Order,
} from "@/lib/clientApi";
import { formatVnd } from "@/lib/money";

export default function OrderDetailPage() {
  const router = useRouter();
  const params = useParams<{ id: string }>();
  const orderId = useMemo(
    () => (params?.id ? String(params.id) : ""),
    [params],
  );

  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [order, setOrder] = useState<Order | null>(null);

  useEffect(() => {
    const auth = getAuth();
    if (!auth?.accessToken) {
      router.replace(`/login?next=${encodeURIComponent(`/orders/${orderId}`)}`);
      return;
    }
    if (!orderId) return;

    let cancelled = false;
    queueMicrotask(() => {
      if (cancelled) return;
      setBusy(true);
      setError(null);
      getOrder(orderId)
        .then((o) => {
          if (!cancelled) setOrder(o);
        })
        .catch((e: unknown) => {
          if (!cancelled)
            setError(e instanceof Error ? e.message : "Failed to load order");
        })
        .finally(() => {
          if (!cancelled) setBusy(false);
        });
    });
    return () => {
      cancelled = true;
    };
  }, [orderId, router]);

  async function refresh() {
    if (!orderId) return;
    setBusy(true);
    setError(null);
    try {
      setOrder(await getOrder(orderId));
    } catch (e: unknown) {
      setError(e instanceof Error ? e.message : "Failed to load order");
    } finally {
      setBusy(false);
    }
  }

  async function startPayment() {
    if (!orderId) return;
    setBusy(true);
    setError(null);
    try {
      const intent = await createPaymentIntent(orderId);
      router.replace(
        `/pay?orderId=${encodeURIComponent(orderId)}&paymentId=${encodeURIComponent(intent.paymentId)}`,
      );
    } catch (e: unknown) {
      setError(
        e instanceof Error ? e.message : "Failed to create payment intent",
      );
    } finally {
      setBusy(false);
    }
  }

  async function doCancel() {
    if (!orderId) return;
    setBusy(true);
    setError(null);
    try {
      await cancelOrder(orderId);
      await refresh();
    } catch (e: unknown) {
      setError(e instanceof Error ? e.message : "Failed to cancel order");
    } finally {
      setBusy(false);
    }
  }

  return (
    <main className="container py-10">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <div className="text-xs font-semibold tracking-widest text-[color:var(--muted)]">
            ORDER
          </div>
          <h1 className="mt-2 text-2xl font-semibold">Order details</h1>
          <div className="mt-2 text-sm text-[color:var(--muted)]">
            ID: {orderId}
          </div>
        </div>
        <div className="flex flex-wrap gap-2">
          <Link className="chip" href="/orders">
            Back
          </Link>
          <button
            className="chip"
            type="button"
            onClick={() => void refresh()}
            disabled={busy}
          >
            {busy ? "Loading..." : "Refresh"}
          </button>
        </div>
      </div>

      {error ? (
        <div className="mt-6 callout callout-danger text-sm">{error}</div>
      ) : null}

      {busy && !order ? (
        <div className="mt-6 text-sm text-[color:var(--muted)]">Loading...</div>
      ) : order ? (
        <div className="mt-6 grid gap-6 lg:grid-cols-3">
          <section className="card p-5 lg:col-span-2">
            <div className="flex items-start justify-between gap-3">
              <div>
                <div className="text-sm text-[color:var(--muted)]">
                  Created: {new Date(order.createdAt).toLocaleString("en-US")}
                </div>
                <div className="mt-1 text-xs text-[color:var(--muted)]">
                  Status: {order.status} | Payment: {order.paymentStatus}
                </div>
              </div>
              <div className="flex flex-wrap gap-2">
                {order.status === "CREATED" ? (
                  <button
                    className="btn btn-primary disabled:opacity-50"
                    type="button"
                    disabled={busy}
                    onClick={() => void startPayment()}
                  >
                    Pay (sandbox)
                  </button>
                ) : null}
                {order.status === "CREATED" ? (
                  <button
                    className="chip"
                    type="button"
                    disabled={busy}
                    onClick={() => void doCancel()}
                  >
                    Cancel
                  </button>
                ) : null}
              </div>
            </div>

            <div className="mt-5 text-sm font-semibold">Items</div>
            <div className="mt-3 grid gap-3">
              {(order.items ?? []).map((it) => {
                const p = it.variant?.product;
                const img =
                  p?.images?.[0]?.url ??
                  "https://images.unsplash.com/photo-1520715201072-c02a4aecd012?auto=format&fit=crop&fm=jpg&q=80&w=1200&h=1200";
                const unit = Number(it.unitPriceSnapshot ?? 0);
                return (
                  <div
                    key={it.id}
                    className="grid gap-3 rounded-2xl border border-black/10 bg-black/[0.02] p-4 sm:grid-cols-[72px_1fr_auto] sm:items-center"
                  >
                    <div className="relative h-16 w-16 overflow-hidden rounded-2xl border border-black/10 sm:h-20 sm:w-20">
                      <Image
                        src={img}
                        alt={p?.name ?? "Product"}
                        fill
                        className="object-cover"
                        sizes="80px"
                      />
                    </div>
                    <div>
                      <div className="text-sm font-medium">
                        {p?.name ?? it.variantId}
                      </div>
                      <div className="mt-1 text-xs text-[color:var(--muted)]">
                        SKU: {it.variant?.sku ?? "-"}
                      </div>
                      <div className="mt-1 text-xs text-[color:var(--muted)]">
                        Qty: {it.qty}
                      </div>
                    </div>
                    <div className="text-right">
                      <div className="text-xs text-[color:var(--muted)]">
                        Unit
                      </div>
                      <div className="text-sm">{formatVnd(unit)}</div>
                      <div className="mt-1 text-xs text-[color:var(--muted)]">
                        Line
                      </div>
                      <div className="text-sm font-semibold">
                        {formatVnd(unit * Number(it.qty ?? 0))}
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
          </section>

          <aside className="grid gap-6">
            <section className="card p-5">
              <div className="text-sm font-semibold">Totals</div>
              <div className="mt-4 grid gap-2 text-sm">
                <div className="flex items-center justify-between text-[color:var(--muted)]">
                  <span>Subtotal</span>
                  <span>{formatVnd(order.totals?.subtotal ?? 0)}</span>
                </div>
                <div className="flex items-center justify-between text-[color:var(--muted)]">
                  <span>Shipping</span>
                  <span>{formatVnd(order.totals?.shippingFee ?? 0)}</span>
                </div>
                <div className="flex items-center justify-between text-[color:var(--muted)]">
                  <span>Discount</span>
                  <span>{formatVnd(order.totals?.discount ?? 0)}</span>
                </div>
                <div className="mt-2 flex items-center justify-between border-t border-black/10 pt-3">
                  <span className="text-[color:var(--text)]">Total</span>
                  <span className="text-lg font-semibold">
                    {formatVnd(order.totals?.total ?? 0)}
                  </span>
                </div>
              </div>
            </section>

            <section className="card p-5">
              <div className="text-sm font-semibold">Shipping</div>
              {order.shipment ? (
                <div className="mt-3">
                  <div className="text-sm text-[color:var(--muted)]">
                    Status: {order.shipment.status}
                  </div>
                  <div className="mt-3 grid gap-2">
                    {(order.shipment.events ?? []).map((ev) => (
                      <div
                        key={ev.id}
                        className="rounded-2xl border border-black/10 bg-black/[0.02] px-3 py-2"
                      >
                        <div className="text-sm">{ev.status}</div>
                        <div className="text-xs text-[color:var(--muted)]">
                          {new Date(ev.createdAt).toLocaleString("en-US")}
                        </div>
                        {ev.note ? (
                          <div className="mt-1 text-xs text-[color:var(--muted)]">
                            {ev.note}
                          </div>
                        ) : null}
                      </div>
                    ))}
                  </div>
                  <div className="mt-4 text-xs text-[color:var(--muted)]">
                    Tip: Admin can advance shipment statuses from the Admin API
                    for the demo.
                  </div>
                </div>
              ) : (
                <div className="mt-3 text-sm text-[color:var(--muted)]">
                  No shipment yet. Once payment succeeds, a shipment is created
                  in the sandbox flow.
                </div>
              )}
            </section>

            <section className="card p-5">
              <div className="text-sm font-semibold">Order timeline</div>
              {(order.events ?? []).length > 0 ? (
                <div className="mt-3 grid gap-2">
                  {(order.events ?? []).map((ev) => (
                    <div
                      key={ev.id}
                      className="rounded-2xl border border-black/10 bg-black/[0.02] px-3 py-2"
                    >
                      <div className="text-sm">{ev.status}</div>
                      <div className="text-xs text-[color:var(--muted)]">
                        {new Date(ev.createdAt).toLocaleString("en-US")} |{" "}
                        {ev.actor}
                      </div>
                      {ev.note ? (
                        <div className="mt-1 text-xs text-[color:var(--muted)]">
                          {ev.note}
                        </div>
                      ) : null}
                    </div>
                  ))}
                </div>
              ) : (
                <div className="mt-3 text-sm text-[color:var(--muted)]">
                  No timeline events yet.
                </div>
              )}
            </section>
          </aside>
        </div>
      ) : (
        <div className="mt-6 text-sm text-[color:var(--muted)]">No data.</div>
      )}
    </main>
  );
}

