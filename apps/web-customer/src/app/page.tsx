import Image from "next/image";
import Link from "next/link";
import { getCategories, getProducts } from "@/lib/api";
import { ProductCardClient, type ProductCardModel } from "@/components/ProductCardClient";

export default async function Home() {
  const [categories, products] = await Promise.all([
    getCategories(),
    getProducts({ take: 12 }),
  ]);

  return (
    <main className="container py-10">
      <section className="signature-shell p-5 sm:p-6 lg:p-8">
        <div className="grid gap-8 lg:grid-cols-2 lg:items-center">
          <div>
            <div className="kicker">
              <span className="inline-block h-2 w-2 rounded-full bg-[var(--brand)]" />
              Premium Minimal Retail
            </div>
            <h1 className="mt-4 font-display text-3xl font-semibold leading-tight sm:text-4xl lg:text-5xl">
              Curated electronics with a refined shopping experience.
            </h1>
            <p className="mt-4 max-w-xl text-[color:var(--muted)]">
              Clean composition, clear pricing, and practical purchase flow designed to feel premium without noise.
            </p>

            <div className="signal-band">
              <span className="signal-item">Nationwide delivery in 48h</span>
              <span className="signal-item">Warranty from 12 months</span>
              <span className="signal-item">Trusted support channels</span>
            </div>

            <div className="mt-6 flex flex-wrap gap-2">
              {categories.slice(0, 8).map((c) => (
                <span key={c.id} className="chip">
                  {c.name}
                </span>
              ))}
            </div>

            <div className="mt-6 flex flex-wrap gap-2">
              <Link className="btn btn-primary" href="/products">
                Explore catalog
              </Link>
              <Link className="btn" href="/cart">
                Open cart
              </Link>
              <Link className="btn btn-brand" href="/orders">
                Track orders
              </Link>
            </div>
          </div>

          <div className="grid gap-3 md:grid-cols-2">
            <div className="relative aspect-square overflow-hidden rounded-2xl border border-black/10 bg-white/60">
              <Image
                src="https://images.unsplash.com/photo-1520715201072-c02a4aecd012?auto=format&fit=crop&fm=jpg&q=80&w=1400&h=1400"
                alt="Electronics showcase"
                fill
                className="object-cover"
                sizes="(max-width: 1024px) 100vw, 40vw"
                priority
              />
            </div>
            <div className="grid gap-3">
              <div className="metric-chip">
                <div className="metric-label">Architecture</div>
                <div className="metric-value">Web + API + Android</div>
              </div>
              <div className="metric-chip">
                <div className="metric-label">Core strength</div>
                <div className="metric-value">Offline-first sync</div>
              </div>
              <div className="metric-chip">
                <div className="metric-label">Deployment</div>
                <div className="metric-value">Docker + VPS</div>
              </div>
            </div>
          </div>
        </div>
      </section>

      <section className="mt-10">
        <div className="flex items-end justify-between">
          <h2 className="font-display text-2xl font-semibold">Featured products</h2>
          <div className="text-sm text-[color:var(--muted)]">Total: {products.total}</div>
        </div>

        <div className="product-grid mt-4 grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-2 xl:grid-cols-3">
          {products.items.map((p) => (
            <ProductCardClient
              key={p.id}
              p={{
                id: p.id,
                slug: p.slug,
                name: p.name,
                brandName: p.brand?.name,
                categoryName: p.category?.name,
                images: (p.images ?? []).map((i) => ({ url: i.url })),
                variants: (p.variants ?? []).map((v) => ({
                  id: v.id,
                  price: v.price,
                  promoPrice: v.promoPrice,
                  stockQty: v.stockQty,
                })),
              } as ProductCardModel}
            />
          ))}
        </div>
      </section>
    </main>
  );
}

