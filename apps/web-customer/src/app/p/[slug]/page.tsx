import Link from "next/link";
import { AddToCartCard } from "@/components/AddToCartCard";
import { ProductGalleryClient } from "@/components/ProductGalleryClient";
import { getProduct } from "@/lib/api";
import { formatVnd } from "@/lib/money";

type Params = { slug: string };

type Primitive = string | number | boolean;

function isPrimitive(v: unknown): v is Primitive {
  return (
    typeof v === "string" || typeof v === "number" || typeof v === "boolean"
  );
}

function formatSpecValue(v: Primitive) {
  if (typeof v === "boolean") return v ? "Yes" : "No";
  return String(v);
}

export default async function ProductPage(props: {
  params: Params | Promise<Params>;
}) {
  const { slug } = await props.params;
  const product = await getProduct(slug);

  const variants = [...(product.variants ?? [])].sort((a, b) => {
    const aPrice = a.promoPrice ?? a.price;
    const bPrice = b.promoPrice ?? b.price;
    return aPrice - bPrice;
  });

  const cheapest = variants[0] ?? null;
  const minPrice = cheapest ? cheapest.promoPrice ?? cheapest.price : 0;
  const hasPromo = Boolean(
    cheapest &&
      cheapest.promoPrice != null &&
      cheapest.promoPrice < cheapest.price,
  );
  const discountPct = hasPromo
    ? Math.round((1 - (cheapest!.promoPrice as number) / cheapest!.price) * 100)
    : 0;
  const totalStock = variants.reduce((sum, v) => sum + Math.max(0, v.stockQty), 0);

  const specs = Object.entries(cheapest?.attributes ?? {}).reduce<
    Array<{ key: string; value: string }>
  >((acc, [key, value]) => {
    if (acc.length >= 6) return acc;
    if (!isPrimitive(value)) return acc;
    acc.push({ key, value: formatSpecValue(value) });
    return acc;
  }, []);

  return (
    <main className="container py-10">
      <div className="text-sm text-[color:var(--muted)]">
        <Link href="/" className="underline decoration-black/20 underline-offset-4">
          Home
        </Link>{" "}
        /{" "}
        <Link href="/products" className="underline decoration-black/20 underline-offset-4">
          Products
        </Link>{" "}
        / <span className="text-[color:var(--text)]">{product.name}</span>
      </div>

      <section className="mt-4 grid gap-6 lg:grid-cols-[minmax(0,1.1fr)_minmax(0,0.9fr)]">
        <ProductGalleryClient
          name={product.name}
          images={(product.images ?? []).map((img) => ({
            id: img.id,
            url: img.url,
            alt: product.name,
          }))}
        />

        <div className="grid gap-4">
          <article className="card p-6">
            <div className="flex flex-wrap items-center gap-2 text-xs text-[color:var(--muted)]">
              <span className="chip">{product.brand?.name ?? "Brand"}</span>
              <span className="chip">{product.category?.name ?? "Category"}</span>
              {totalStock > 0 ? (
                <span className="chip">In stock: {totalStock}</span>
              ) : (
                <span className="chip">Out of stock</span>
              )}
            </div>

            <h1 className="mt-3 font-display text-3xl font-semibold leading-tight">
              {product.name}
            </h1>

            <div className="mt-4 flex flex-wrap items-end gap-3">
              <div className="text-3xl font-semibold text-[color:var(--text)]">
                {formatVnd(minPrice)}
              </div>
              {hasPromo ? (
                <>
                  <div className="text-sm text-[color:var(--muted2)] line-through">
                    {formatVnd(cheapest!.price)}
                  </div>
                  <div className="rounded-full border border-blue-200 bg-blue-50 px-2 py-1 text-xs font-semibold text-blue-700">
                    Save {discountPct}%
                  </div>
                </>
              ) : null}
            </div>

            <p className="mt-4 text-sm leading-6 text-[color:var(--muted)]">
              {product.description ||
                "A practical product detail layout with clear pricing, stock visibility, and faster purchase actions."}
            </p>

            <div className="mt-5 grid gap-2 sm:grid-cols-3">
              <div className="callout">
                <div className="text-xs text-[color:var(--muted)]">Delivery</div>
                <div className="mt-1 text-sm font-semibold">Nationwide in 48h</div>
              </div>
              <div className="callout">
                <div className="text-xs text-[color:var(--muted)]">Warranty</div>
                <div className="mt-1 text-sm font-semibold">12-24 months</div>
              </div>
              <div className="callout">
                <div className="text-xs text-[color:var(--muted)]">Support</div>
                <div className="mt-1 text-sm font-semibold">24/7 assistance</div>
              </div>
            </div>

            {specs.length > 0 ? (
              <div className="mt-5">
                <div className="text-sm font-semibold">Key specs</div>
                <div className="mt-2 grid gap-2 sm:grid-cols-2">
                  {specs.map((s) => (
                    <div key={s.key} className="callout flex items-center justify-between">
                      <span className="text-xs uppercase tracking-wide text-[color:var(--muted2)]">
                        {s.key}
                      </span>
                      <span className="text-sm font-semibold text-[color:var(--text)]">
                        {s.value}
                      </span>
                    </div>
                  ))}
                </div>
              </div>
            ) : null}
          </article>

          <AddToCartCard
            variants={variants.map((v) => ({
              id: v.id,
              sku: v.sku,
              price: v.price,
              promoPrice: v.promoPrice,
              stockQty: v.stockQty,
            }))}
          />
        </div>
      </section>
    </main>
  );
}

