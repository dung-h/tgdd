"use client";

import { useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import { addToCart } from "@/lib/cart";
import { formatVnd } from "@/lib/money";

type Variant = {
  id: string;
  sku: string;
  price: number;
  promoPrice: number | null;
  stockQty: number;
};

function clampInt(n: number, min: number, max: number) {
  const i = Math.trunc(Number.isFinite(n) ? n : min);
  return Math.max(min, Math.min(max, i));
}

export function AddToCartCard(props: { variants: Variant[] }) {
  const router = useRouter();
  const options = props.variants;

  const [variantId, setVariantId] = useState(options[0]?.id ?? "");
  const [qty, setQty] = useState(1);
  const [note, setNote] = useState<string | null>(null);

  const selected = useMemo(
    () => options.find((v) => v.id === variantId) ?? null,
    [options, variantId],
  );

  const unitPrice = selected ? selected.promoPrice ?? selected.price : 0;
  const hasPromo = Boolean(
    selected && selected.promoPrice != null && selected.promoPrice < selected.price,
  );
  const maxQty = selected ? Math.max(1, selected.stockQty) : 1;
  const canSubmit = Boolean(selected && selected.stockQty > 0 && qty <= selected.stockQty);

  function addOnly() {
    if (!selected || !canSubmit) return;
    addToCart(selected.id, qty);
    setNote("Added to cart.");
    window.setTimeout(() => setNote(null), 2000);
  }

  function addAndCheckout() {
    if (!selected || !canSubmit) return;
    addToCart(selected.id, qty);
    router.push("/cart");
  }

  return (
    <aside className="card p-5 lg:sticky lg:top-[96px]">
      <div className="flex items-center justify-between">
        <div>
          <div className="text-sm font-semibold">Purchase options</div>
          <div className="text-xs text-[color:var(--muted)]">
            Select variant and quantity
          </div>
        </div>
        <span className="chip text-xs">Secure checkout</span>
      </div>

      <div className="mt-4 grid gap-2">
        {options.map((v) => {
          const active = v.id === variantId;
          const vPrice = v.promoPrice ?? v.price;
          const disabled = v.stockQty < 1;
          return (
            <button
              key={v.id}
              type="button"
              disabled={disabled}
              className={`rounded-xl border p-3 text-left transition ${
                active
                  ? "border-[var(--primary)] bg-blue-50"
                  : "border-black/10 bg-white/80 hover:border-black/25"
              } ${disabled ? "opacity-45" : ""}`}
              onClick={() => {
                setVariantId(v.id);
                setQty(1);
              }}
            >
              <div className="flex items-center justify-between gap-2">
                <div className="text-sm font-semibold text-[color:var(--text)]">{v.sku}</div>
                <div className="text-sm font-semibold text-[color:var(--text)]">
                  {formatVnd(vPrice)}
                </div>
              </div>
              <div className="mt-1 text-xs text-[color:var(--muted)]">
                Stock: {v.stockQty}
              </div>
            </button>
          );
        })}
      </div>

      <div className="mt-4 grid gap-2">
        <div className="text-sm text-[color:var(--muted)]">Quantity</div>
        <div className="inline-flex w-fit items-center overflow-hidden rounded-xl border border-black/10 bg-white/80">
          <button
            type="button"
            className="px-3 py-2 text-sm font-semibold"
            onClick={() => setQty((q) => clampInt(q - 1, 1, maxQty))}
            disabled={qty <= 1}
            aria-label="Decrease quantity"
          >
            -
          </button>
          <input
            className="w-12 bg-transparent text-center text-sm font-semibold outline-none"
            inputMode="numeric"
            value={qty}
            onChange={(e) => {
              const next = Number(e.target.value);
              setQty(clampInt(next, 1, maxQty));
            }}
            aria-label="Quantity"
          />
          <button
            type="button"
            className="px-3 py-2 text-sm font-semibold"
            onClick={() => setQty((q) => clampInt(q + 1, 1, maxQty))}
            disabled={qty >= maxQty}
            aria-label="Increase quantity"
          >
            +
          </button>
        </div>
      </div>

      {selected ? (
        <div className="callout mt-4">
          <div className="flex items-center justify-between text-sm text-[color:var(--muted)]">
            <span>Unit price</span>
            <span className="font-semibold text-[color:var(--text)]">{formatVnd(unitPrice)}</span>
          </div>
          {hasPromo ? (
            <div className="mt-1 flex items-center justify-between text-xs text-[color:var(--muted2)]">
              <span>Original</span>
              <span className="line-through">{formatVnd(selected.price)}</span>
            </div>
          ) : null}
          <div className="mt-2 flex items-center justify-between text-sm text-[color:var(--muted)]">
            <span>Subtotal</span>
            <span className="font-semibold text-[color:var(--text)]">{formatVnd(unitPrice * qty)}</span>
          </div>
        </div>
      ) : null}

      {note ? <div className="callout mt-3 text-sm text-[color:var(--muted)]">{note}</div> : null}

      <div className="mt-4 grid gap-2 sm:grid-cols-2">
        <button
          className="btn btn-primary"
          type="button"
          disabled={!canSubmit}
          onClick={addOnly}
        >
          Add to cart
        </button>
        <button
          className="btn btn-brand"
          type="button"
          disabled={!canSubmit}
          onClick={addAndCheckout}
        >
          Buy now
        </button>
      </div>

      <div className="mt-3 text-xs text-[color:var(--muted2)]">
        Free return in 7 days. Warranty support by serial number.
      </div>
    </aside>
  );
}
