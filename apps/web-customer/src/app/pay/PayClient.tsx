"use client";

import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { useMemo, useState } from "react";
import { getAuth } from "@/lib/auth";
import { clearCart } from "@/lib/cart";
import { clearCouponCode } from "@/lib/coupon";
import { completeSandboxPayment, createPaymentIntent } from "@/lib/clientApi";

export function PayClient() {
  const router = useRouter();
  const sp = useSearchParams();
  const orderId = useMemo(() => sp.get("orderId") || "", [sp]);
  const paymentId = useMemo(() => sp.get("paymentId") || "", [sp]);

  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [status, setStatus] = useState<string | null>(null);

  async function simulate(result: "SUCCEEDED" | "FAILED") {
    const auth = getAuth();
    if (!auth?.accessToken) {
      router.replace(`/login?next=${encodeURIComponent(`/pay?orderId=${orderId}&paymentId=${paymentId}`)}`);
      return;
    }

    setBusy(true);
    setError(null);
    setStatus(null);
    try {
      const res = await completeSandboxPayment(paymentId, result);
      setStatus(res.status);
      if (res.status === "SUCCEEDED") {
        clearCart();
        clearCouponCode();
        router.replace(`/orders/${encodeURIComponent(orderId)}`);
      }
    } catch (e: unknown) {
      setError(e instanceof Error ? e.message : "Payment failed");
    } finally {
      setBusy(false);
    }
  }

  async function retryIntent() {
    if (!orderId) return;
    setBusy(true);
    setError(null);
    try {
      const intent = await createPaymentIntent(orderId);
      router.replace(`/pay?orderId=${encodeURIComponent(orderId)}&paymentId=${encodeURIComponent(intent.paymentId)}`);
    } catch (e: unknown) {
      setError(e instanceof Error ? e.message : "Failed to create payment intent");
    } finally {
      setBusy(false);
    }
  }

  return (
    <>
      <div className="flex items-end justify-between gap-4">
        <div>
          <div className="text-xs font-semibold tracking-widest text-[color:var(--muted)]">PAYMENT</div>
          <h1 className="mt-2 text-2xl font-semibold">Sandbox payment</h1>
          <div className="mt-2 text-sm text-[color:var(--muted)]">
            Order: <span className="font-medium text-[color:var(--text)]">{orderId || "(missing)"}</span>
          </div>
        </div>
        <Link className="chip" href="/orders">
          Back to orders
        </Link>
      </div>

      <section className="card mt-6 p-6 max-w-2xl">
        <div className="text-sm text-[color:var(--muted)]">
          This screen simulates a payment provider callback. Use it to complete the checkout flow end-to-end.
        </div>

        <div className="mt-4 text-sm text-[color:var(--muted)]">
          Payment ID: <span className="font-medium text-[color:var(--text)]">{paymentId || "(missing)"}</span>
        </div>

        {error ? (
          <div className="mt-4 callout callout-danger text-sm">
            {error}
          </div>
        ) : null}
        {status ? (
          <div className="mt-4 callout text-sm text-[color:var(--muted)]">
            Current status: <span className="font-medium text-[color:var(--text)]">{status}</span>
          </div>
        ) : null}

        <div className="mt-6 flex flex-wrap gap-2">
          <button
            className="btn btn-primary disabled:opacity-50"
            type="button"
            disabled={busy || !paymentId || !orderId}
            onClick={() => void simulate("SUCCEEDED")}
          >
            Simulate success
          </button>
          <button
            className="btn disabled:opacity-50"
            type="button"
            disabled={busy || !paymentId || !orderId}
            onClick={() => void simulate("FAILED")}
          >
            Simulate failure
          </button>
          <button className="chip" type="button" disabled={busy || !orderId} onClick={() => void retryIntent()}>
            New intent
          </button>
          {orderId ? (
            <Link className="chip" href={`/orders/${encodeURIComponent(orderId)}`}>
              View order
            </Link>
          ) : null}
        </div>
      </section>
    </>
  );
}
