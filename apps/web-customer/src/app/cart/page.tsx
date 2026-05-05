"use client";

import Image from "next/image";
import Link from "next/link";
import { useEffect, useMemo, useState } from "react";
import { getCart, removeFromCart, updateQty, clearCart, type CartItem } from "@/lib/cart";
import { quoteCart } from "@/lib/clientApi";
import { formatVnd } from "@/lib/money";
import { clearCouponCode, getCouponCode, setCouponCode } from "@/lib/coupon";

type Quote = Awaited<ReturnType<typeof quoteCart>>;

export default function CartPage() {
  const [items, setItems] = useState<CartItem[]>([]);
  const [quote, setQuote] = useState<Quote | null>(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [couponInput, setCouponInput] = useState("");

  const totalQty = useMemo(() => items.reduce((s, i) => s + i.qty, 0), [items]);

  async function refresh() {
    const cart = getCart();
    setItems(cart);
    setCouponInput(getCouponCode());
    setError(null);
    if (!cart.length) {
      setQuote(null);
      return;
    }

    setBusy(true);
    try {
      const q = await quoteCart(cart);
      setQuote(q);
    } catch (e: unknown) {
      setQuote(null);
      setError(e instanceof Error ? e.message : "Failed to quote cart");
    } finally {
      setBusy(false);
    }
  }

  useEffect(() => {
    void refresh();
    const onChange = () => void refresh();
    window.addEventListener("cartchange", onChange);
    window.addEventListener("couponchange", onChange);
    window.addEventListener("storage", onChange);
    return () => {
      window.removeEventListener("cartchange", onChange);
      window.removeEventListener("couponchange", onChange);
      window.removeEventListener("storage", onChange);
    };
  }, []);

  return (
    <main className="container py-10">
      <div className="flex items-end justify-between gap-4">
        <div>
          <div className="text-xs font-semibold tracking-widest text-[color:var(--muted)]">CART</div>
          <h1 className="mt-2 text-2xl font-semibold">Your cart</h1>
          <div className="mt-2 text-sm text-[color:var(--muted)]">{totalQty} items</div>
        </div>
        <div className="flex flex-wrap gap-2">
          <Link className="chip" href="/products">
            Continue shopping
          </Link>
          <button
            className="chip"
            type="button"
            onClick={() => {
              clearCart();
              void refresh();
            }}
          >
            Clear
          </button>
        </div>
      </div>

      {items.length === 0 ? (
        <section className="card mt-6 p-6">
          <div className="text-[color:var(--text)]">Your cart is empty.</div>
          <div className="mt-2 text-sm text-[color:var(--muted)]">
            Browse products and add a few items to continue.
          </div>
          <div className="mt-4">
            <Link className="chip" href="/products">
              Browse products
            </Link>
          </div>
        </section>
      ) : (
        <div className="mt-6 grid gap-6 lg:grid-cols-3">
          <section className="card lg:col-span-2">
            <div className="border-b border-black/10 px-5 py-4 text-sm font-semibold">Items</div>
            <div className="divide-y divide-black/10">
              {(quote?.lines ?? []).map((line) => {
                const img =
                  line.product.imageUrl ??
                  "https://images.unsplash.com/photo-1621570070821-2e2b1358fae3?auto=format&fit=crop&fm=jpg&q=80&w=1200&h=1200";
                return (
                  <div key={line.variantId} className="grid gap-3 p-5 sm:grid-cols-[96px_1fr_auto]">
                    <div className="relative h-24 w-24 overflow-hidden rounded-2xl border border-black/10">
                      <Image src={img} alt={line.product.name} fill className="object-cover" sizes="96px" />
                    </div>
                    <div>
                      <Link
                        href={`/p/${line.product.slug}`}
                        className="font-medium underline decoration-black/20 underline-offset-4"
                      >
                        {line.product.name}
                      </Link>
                      <div className="mt-1 text-xs text-[color:var(--muted)]">SKU: {line.sku}</div>
                      <div className="mt-2 text-sm text-[color:var(--muted)]">
                        {formatVnd(line.unitPrice)} each
                      </div>
                      <div className="mt-3 flex items-center gap-2">
                        <label className="text-sm text-[color:var(--muted)]">Qty</label>
                        <input
                          className="input w-20 sm:w-24"
                          type="number"
                          min={1}
                          max={line.stockQty}
                          value={line.qty}
                          onChange={(e) => {
                            updateQty(line.variantId, Math.max(1, Number(e.target.value)));
                            void refresh();
                          }}
                        />
                        <button
                          className="chip"
                          type="button"
                          onClick={() => {
                            removeFromCart(line.variantId);
                            void refresh();
                          }}
                        >
                          Remove
                        </button>
                      </div>
                      {line.qty > line.stockQty ? (
                        <div className="mt-2 text-sm text-[color:var(--danger)]">
                          Stock changed. Max available: {line.stockQty}
                        </div>
                      ) : null}
                    </div>
                    <div className="text-right">
                      <div className="text-sm text-[color:var(--muted)]">Line total</div>
                      <div className="mt-1 text-lg font-semibold">{formatVnd(line.lineTotal)}</div>
                    </div>
                  </div>
                );
              })}
            </div>
          </section>

          <aside className="card p-5">
            <div className="text-sm font-semibold">Summary</div>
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
                    void refresh();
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
                    void refresh();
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

            <div className="mt-5 grid gap-2">
              <Link className="btn btn-primary text-center" href="/checkout">
                Proceed to checkout
              </Link>
              <button className="chip" type="button" onClick={() => void refresh()} disabled={busy}>
                {busy ? "Refreshing..." : "Refresh"}
              </button>
            </div>
          </aside>
        </div>
      )}
    </main>
  );
}

