"use client";

import Link from "next/link";
import { useEffect, useMemo, useState } from "react";
import { listAdminOrders, runAdminOrderAction, type AdminOrder } from "@/lib/api";
import { getToken } from "@/lib/token";

export default function AdminOrdersPage() {
  const token = useMemo(() => getToken(), []);
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState<string | null>(null);
  const [orders, setOrders] = useState<AdminOrder[] | null>(null);

  const actionLabel: Record<string, string> = {
    PACK: "Pack",
    SHIP: "Ship",
    DELIVER: "Deliver",
    CANCEL: "Cancel",
    REFUND: "Refund",
  };

  async function refresh() {
    if (!token) return;
    setBusy(true);
    setErr(null);
    try {
      setOrders(await listAdminOrders(token));
    } catch (e: unknown) {
      setErr(e instanceof Error ? e.message : "Failed to load orders");
    } finally {
      setBusy(false);
    }
  }

  useEffect(() => {
    void refresh();
    // eslint-disable-next-line react-hooks/exhaustive-deps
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
            <div className="text-xs font-semibold tracking-widest text-[color:var(--muted)]">OPERATIONS</div>
            <h1 className="mt-2 text-2xl font-semibold">Orders</h1>
            <div className="mt-1 text-sm text-[color:var(--muted)]">
              Process order lifecycle actions with clear state transitions and shipping visibility.
            </div>
          </div>
          <div className="flex flex-wrap gap-2">
            <button className="btn text-sm" onClick={() => void refresh()} disabled={busy}>
              {busy ? "Loading..." : "Refresh"}
            </button>
            <Link className="btn text-sm" href="/catalog">
              Catalog
            </Link>
          </div>
        </div>

        {err ? <div className="mt-6 text-sm text-[color:var(--danger)]">{err}</div> : null}

        <div className="mt-6 grid gap-3">
          {!orders ? (
            <div className="text-sm text-[color:var(--muted)]">No data.</div>
          ) : orders.length === 0 ? (
            <div className="text-sm text-[color:var(--muted)]">No orders yet.</div>
          ) : (
            orders.map((o) => (
              <div key={o.id} className="card p-5">
                <div className="flex flex-wrap items-start justify-between gap-3">
                  <div>
                    <div className="text-sm text-[color:var(--text)]">
                      <span className="font-semibold">#{String(o.id).slice(0, 8)}</span>{" "}
                      <span className="text-[color:var(--muted2)]">({new Date(o.createdAt).toLocaleString("en-US")})</span>
                    </div>
                    <div className="mt-1 text-xs text-[color:var(--muted)]">
                      Customer: {o.user?.email ?? "-"} | Status: {o.status} | Payment: {o.paymentStatus}
                    </div>
                    <div className="mt-2 text-xs text-[color:var(--muted)]">
                      Shipment: {o.shipment?.status ?? "NONE"}
                    </div>
                  </div>

                  <div className="flex flex-wrap gap-2">
                    {(o.availableActions ?? []).length === 0 ? (
                      <span className="text-sm text-[color:var(--muted2)]">No action</span>
                    ) : (
                      (o.availableActions ?? []).map((action) => (
                        <button
                          key={action}
                          className="btn text-sm"
                          type="button"
                          onClick={async () => {
                            try {
                              setBusy(true);
                              await runAdminOrderAction(token, o.id, action);
                              await refresh();
                            } catch (e: unknown) {
                              setErr(e instanceof Error ? e.message : "Order action failed");
                            } finally {
                              setBusy(false);
                            }
                          }}
                          disabled={busy}
                        >
                          {actionLabel[action] ?? action}
                        </button>
                      ))
                    )}
                  </div>
                </div>
              </div>
            ))
          )}
        </div>
      </section>
    </main>
  );
}

