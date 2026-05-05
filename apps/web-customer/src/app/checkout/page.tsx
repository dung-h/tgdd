"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useMemo, useState } from "react";
import { getAuth } from "@/lib/auth";
import { getCart, type CartItem } from "@/lib/cart";
import { createOrder, createPaymentIntent, quoteCart } from "@/lib/clientApi";
import { formatVnd } from "@/lib/money";
import { getCouponCode, setCouponCode, clearCouponCode } from "@/lib/coupon";

type Quote = Awaited<ReturnType<typeof quoteCart>>;

export default function CheckoutPage() {
  const router = useRouter();
  const [items, setItems] = useState<CartItem[]>([]);
  const [quote, setQuote] = useState<Quote | null>(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [authed, setAuthed] = useState(false);

  const [fullName, setFullName] = useState("Demo Customer");
  const [phone, setPhone] = useState("0900000000");
  const [line1, setLine1] = useState("123 Demo Street");
  const [city, setCity] = useState("Ho Chi Minh City");
  const [note, setNote] = useState("");
  const [couponInput, setCouponInput] = useState("");

  const totalQty = useMemo(() => items.reduce((s, i) => s + i.qty, 0), [items]);

  useEffect(() => {
    const refreshAuth = () => setAuthed(Boolean(getAuth()?.accessToken));
    refreshAuth();
    window.addEventListener("authchange", refreshAuth);
    window.addEventListener("storage", refreshAuth);
    return () => {
      window.removeEventListener("authchange", refreshAuth);
      window.removeEventListener("storage", refreshAuth);
    };
  }, []);

  useEffect(() => {
    const refresh = () => {
      const cart = getCart();
      setItems(cart);
      setCouponInput(getCouponCode());

      if (!cart.length) {
        setQuote(null);
        setError(null);
        return;
      }
      if (!getAuth()?.accessToken) {
        // Avoid noisy 401s in the UI when a user has items but is not logged in yet.
        setQuote(null);
        setError(null);
        return;
      }

      setBusy(true);
      quoteCart(cart)
        .then((q) => setQuote(q))
        .catch((e: unknown) => setError(e instanceof Error ? e.message : "Failed to quote cart"))
        .finally(() => setBusy(false));
    };

    refresh();
    window.addEventListener("cartchange", refresh);
    window.addEventListener("authchange", refresh);
    window.addEventListener("couponchange", refresh);
    return () => {
      window.removeEventListener("cartchange", refresh);
      window.removeEventListener("authchange", refresh);
      window.removeEventListener("couponchange", refresh);
    };
  }, []);

  async function placeOrder() {
    const auth = getAuth();
    if (!auth?.accessToken) {
      router.replace(`/login?next=${encodeURIComponent("/checkout")}`);
      return;
    }

    setBusy(true);
    setError(null);
    try {
      const idempotencyKey = crypto.randomUUID();
      const res = await createOrder({
        items,
        shippingAddress: {
          fullName: fullName.trim(),
          phone: phone.trim(),
          line1: line1.trim(),
          city: city.trim(),
          note: note.trim() || undefined,
        },
        idempotencyKey,
      });

      const intent = await createPaymentIntent(res.orderId);
      router.replace(`/pay?orderId=${encodeURIComponent(res.orderId)}&paymentId=${encodeURIComponent(intent.paymentId)}`);
    } catch (e: unknown) {
      setError(e instanceof Error ? e.message : "Checkout failed");
    } finally {
      setBusy(false);
    }
  }

  return (
    <main className="container py-10">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <div className="text-xs font-semibold tracking-widest text-[color:var(--muted)]">CHECKOUT</div>
          <h1 className="mt-2 text-2xl font-semibold">Shipping and payment</h1>
          <div className="mt-2 text-sm text-[color:var(--muted)]">{totalQty} items</div>
        </div>
        <Link className="chip" href="/cart">
          Back to cart
        </Link>
      </div>

      {items.length === 0 ? (
        <section className="card mt-6 p-6">
          <div className="text-[color:var(--text)]">Your cart is empty.</div>
          <div className="mt-2 text-sm text-[color:var(--muted)]">Add items before checking out.</div>
          <div className="mt-4">
            <Link className="chip" href="/products">
              Browse products
            </Link>
          </div>
        </section>
      ) : (
        <div className="mt-6 grid gap-6 lg:grid-cols-3">
          <section className="card p-5 lg:col-span-2">
            <div className="text-sm font-semibold">Shipping address</div>
            <div className="mt-4 grid gap-3 sm:grid-cols-2">
              <label className="grid gap-1 text-sm text-[color:var(--muted)]">
                Full name
                <input
                  className="input"
                  value={fullName}
                  onChange={(e) => setFullName(e.target.value)}
                />
              </label>
              <label className="grid gap-1 text-sm text-[color:var(--muted)]">
                Phone
                <input
                  className="input"
                  value={phone}
                  onChange={(e) => setPhone(e.target.value)}
                />
              </label>
              <label className="grid gap-1 text-sm text-[color:var(--muted)] sm:col-span-2">
                Address line
                <input
                  className="input"
                  value={line1}
                  onChange={(e) => setLine1(e.target.value)}
                />
              </label>
              <label className="grid gap-1 text-sm text-[color:var(--muted)]">
                City
                <input
                  className="input"
                  value={city}
                  onChange={(e) => setCity(e.target.value)}
                />
              </label>
              <label className="grid gap-1 text-sm text-[color:var(--muted)] sm:col-span-2">
                Note (optional)
                <input
                  className="input"
                  value={note}
                  onChange={(e) => setNote(e.target.value)}
                />
              </label>
            </div>

            <div className="mt-8 text-sm font-semibold">Payment method</div>
            <div className="mt-2 text-sm text-[color:var(--muted)]">
              Sandbox only: after placing the order, you can simulate payment success/failure.
            </div>
          </section>

          <aside className="card p-5">
            <div className="text-sm font-semibold">Order summary</div>
            <div className="mt-4 grid gap-2 text-sm">
              <div className="flex items-center justify-between text-[color:var(--muted)]">
                <span>Subtotal</span>
                <span>{quote ? formatVnd(quote.totals.subtotal) : "..."}</span>
              </div>
              <div className="flex items-center justify-between text-[color:var(--muted)]">
                <span>Shipping</span>
                <span>{quote ? formatVnd(quote.totals.shippingFee) : "..."}</span>
              </div>
              <div className="flex items-center justify-between text-[color:var(--muted)]">
                <span>Discount</span>
                <span>{quote ? formatVnd(quote.totals.discount) : "..."}</span>
              </div>
              {quote?.coupon ? (
                <div className="flex items-center justify-between text-[color:var(--muted)]">
                  <span>Coupon</span>
                  <span className="font-medium text-[color:var(--text)]">{quote.coupon.code}</span>
                </div>
              ) : null}
              <div className="mt-2 flex items-center justify-between border-t border-black/10 pt-3">
                <span className="text-[color:var(--text)]">Total</span>
                <span className="text-lg font-semibold">{quote ? formatVnd(quote.totals.total) : "..."}</span>
              </div>
            </div>

            <div className="mt-4 grid gap-2">
              <label className="grid gap-1 text-sm text-[color:var(--muted)]">
                Coupon code
                <input
                  className="input"
                  value={couponInput}
                  onChange={(e) => setCouponInput(e.target.value.toUpperCase())}
                  placeholder="SAVE10"
                />
              </label>
              <div className="flex flex-wrap gap-2">
                <button
                  className="btn text-sm"
                  type="button"
                  onClick={() => {
                    setCouponCode(couponInput);
                  }}
                >
                  Apply coupon
                </button>
                <button
                  className="btn text-sm"
                  type="button"
                  onClick={() => {
                    clearCouponCode();
                    setCouponInput("");
                  }}
                >
                  Remove
                </button>
              </div>
              {quote?.couponError ? (
                <div className="callout callout-danger text-sm">Coupon: {quote.couponError}</div>
              ) : null}
            </div>

            {error ? (
              <div className="mt-4 callout callout-danger text-sm">
                {error}
              </div>
            ) : null}

            {!authed ? (
              <div className="mt-4 callout text-sm text-[color:var(--muted)]">
                You are not logged in. Please log in to see accurate totals and place the order.
                <div className="mt-3">
                  <Link className="btn btn-primary w-full" href={`/login?next=${encodeURIComponent("/checkout")}`}>
                    Login to checkout
                  </Link>
                </div>
              </div>
            ) : null}

            <button
              className="btn btn-primary mt-5 w-full disabled:opacity-50"
              type="button"
              disabled={
                busy ||
                !authed ||
                !fullName.trim() ||
                !phone.trim() ||
                !line1.trim() ||
                !city.trim() ||
                !items.length
              }
              onClick={() => void placeOrder()}
            >
              {busy ? "Placing order..." : "Place order"}
            </button>
          </aside>
        </div>
      )}
    </main>
  );
}

