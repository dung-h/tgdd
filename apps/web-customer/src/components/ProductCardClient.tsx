"use client";

import Image from "next/image";
import Link from "next/link";
import { useMemo, useState } from "react";
import { addToCart } from "@/lib/cart";
import { formatVnd } from "@/lib/money";

export type ProductCardModel = {
  id: string;
  slug: string;
  name: string;
  brandName?: string | null;
  categoryName?: string | null;
  images: Array<{ url: string }>;
  variants: Array<{
    id: string;
    price: number;
    promoPrice: number | null;
    stockQty: number;
  }>;
};

function clampInt(n: number, min: number, max: number) {
  const i = Math.trunc(Number.isFinite(n) ? n : min);
  return Math.max(min, Math.min(max, i));
}

export function ProductCardClient(props: { p: ProductCardModel }) {
  const p = props.p;
  const primaryImg = p.images?.[0]?.url ?? null;
  const secondaryImg = p.images?.[1]?.url ?? null;
  const cheapest = useMemo(() => p.variants?.[0] ?? null, [p.variants]);
  const minPrice = cheapest ? cheapest.promoPrice ?? cheapest.price : 0;
  const originalPrice = cheapest?.promoPrice ? cheapest.price : null;

  const [qty, setQty] = useState(1);
  const maxQty = cheapest ? Math.max(1, Math.min(9, cheapest.stockQty)) : 1;
  const canQuickAdd = Boolean(cheapest && cheapest.stockQty >= qty);
  const stockPercent = cheapest
    ? Math.max(6, Math.min(100, Math.round((cheapest.stockQty / 20) * 100)))
    : 0;

  return (
    <Link
      href={`/p/${p.slug}`}
      className="card group relative h-full cursor-pointer overflow-hidden"
      aria-label={`Open ${p.name}`}
    >
      <div className="relative aspect-square overflow-hidden bg-[#f1ede7]">
        {primaryImg ? (
          <Image
            src={primaryImg}
            alt={p.name}
            fill
            className="object-cover opacity-95 transition duration-200 group-hover:scale-[1.02] group-hover:opacity-0"
            sizes="(max-width: 640px) 100vw, (max-width: 1024px) 50vw, 25vw"
          />
        ) : null}
        {secondaryImg ? (
          <Image
            src={secondaryImg}
            alt={`${p.name} alt view`}
            fill
            className="object-cover opacity-0 transition duration-200 group-hover:scale-[1.02] group-hover:opacity-100"
            sizes="(max-width: 640px) 100vw, (max-width: 1024px) 50vw, 25vw"
          />
        ) : null}

        <div className="absolute left-3 top-3 max-w-[78%] truncate rounded-full border border-white/30 bg-black/30 px-3 py-1 text-[11px] text-white/95 backdrop-blur">
          {p.brandName ?? "Brand"} - {p.categoryName ?? "Category"}
        </div>

        <div className="card-cta absolute inset-x-0 bottom-0 bg-gradient-to-t from-black/68 via-black/16 to-transparent p-2 sm:p-3">
          <div className="flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
            <div className="flex w-full items-center justify-between overflow-hidden rounded-xl border border-white/25 bg-white/15 backdrop-blur sm:w-auto sm:justify-start">
              <button
                type="button"
                aria-label="Decrease quantity"
                className="cursor-pointer px-3 py-2 text-sm font-semibold text-white/95 hover:bg-white/10 disabled:opacity-50"
                onClick={(e) => {
                  e.preventDefault();
                  e.stopPropagation();
                  setQty((q) => clampInt(q - 1, 1, maxQty));
                }}
                disabled={qty <= 1}
              >
                -
              </button>
              <input
                inputMode="numeric"
                aria-label="Quantity"
                className="w-12 cursor-text bg-transparent text-center text-sm font-semibold text-white/95 outline-none"
                value={qty}
                onChange={(e) => {
                  const next = Number(e.target.value);
                  setQty(clampInt(next, 1, maxQty));
                }}
                onClick={(e) => {
                  e.preventDefault();
                  e.stopPropagation();
                }}
              />
              <button
                type="button"
                aria-label="Increase quantity"
                className="cursor-pointer px-3 py-2 text-sm font-semibold text-white/95 hover:bg-white/10 disabled:opacity-50"
                onClick={(e) => {
                  e.preventDefault();
                  e.stopPropagation();
                  setQty((q) => clampInt(q + 1, 1, maxQty));
                }}
                disabled={qty >= maxQty}
              >
                +
              </button>
            </div>

            <button
              type="button"
              className="btn btn-primary h-10 w-full cursor-pointer px-4 text-sm sm:w-auto"
              disabled={!canQuickAdd}
              onClick={(e) => {
                e.preventDefault();
                e.stopPropagation();
                if (!cheapest) return;
                addToCart(cheapest.id, qty);
              }}
            >
              {cheapest ? `Add (${qty})` : "View"}
            </button>
          </div>
          <div className="mt-2 hidden text-xs text-white/86 sm:block">
            Quick add or open product details.
          </div>
        </div>
      </div>

      <div className="p-4">
        <div className="text-xs text-[color:var(--muted)]">
          {p.brandName ?? "Brand"} | {p.categoryName ?? "Category"}
        </div>
        <div className="font-display mt-1 text-lg font-semibold leading-snug sm:text-xl">
          {p.name}
        </div>
        <div className="mt-2 flex items-center gap-2 text-sm text-[color:var(--muted)]">
          <span className="font-semibold text-[color:var(--text)]">{formatVnd(minPrice)}</span>
          {originalPrice ? (
            <span className="text-xs text-[color:var(--muted2)] line-through">{formatVnd(originalPrice)}</span>
          ) : null}
        </div>
        {cheapest ? (
          <div className="mt-2">
            <div className="mb-1 flex items-center justify-between text-xs text-[color:var(--muted2)]">
              <span>Stock level</span>
              <span>{cheapest.stockQty}</span>
            </div>
            <div className="stock-track">
              <div className="stock-fill" style={{ width: `${stockPercent}%` }} />
            </div>
          </div>
        ) : null}
      </div>
    </Link>
  );
}

