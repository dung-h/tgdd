import Link from "next/link";
import { getBrands, getCategories, getProducts } from "@/lib/api";
import { FiltersClient } from "./FiltersClient";
import { ProductCardClient, type ProductCardModel } from "@/components/ProductCardClient";

type Sort = "newest" | "price_asc" | "price_desc";

export default async function ProductsPage({
  searchParams,
}: {
  searchParams: Record<string, string | string[] | undefined>;
}) {
  const q = typeof searchParams.q === "string" ? searchParams.q : "";
  const categorySlug =
    typeof searchParams.categorySlug === "string" ? searchParams.categorySlug : "";
  const brandSlug =
    typeof searchParams.brandSlug === "string" ? searchParams.brandSlug : "";
  const sort =
    (typeof searchParams.sort === "string" ? searchParams.sort : "newest") as Sort;

  const [categories, brands, products] = await Promise.all([
    getCategories(),
    getBrands(),
    getProducts({
      q: q || undefined,
      categorySlug: categorySlug || undefined,
      brandSlug: brandSlug || undefined,
      sort,
      take: 24,
    }),
  ]);

  return (
    <main className="container py-10">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <div className="text-xs font-semibold tracking-widest text-[color:var(--muted)]">
            CATALOG
          </div>
          <h1 className="mt-2 font-display text-2xl font-semibold sm:text-3xl">Product collection</h1>
          <div className="mt-2 text-sm text-[color:var(--muted)]">
            Filter and compare products with a clean, distraction-free workflow.
          </div>
        </div>
        <div className="flex flex-wrap gap-2">
          <Link className="chip" href="/">
            Back to home
          </Link>
        </div>
      </div>

      <FiltersClient
        key={[q, categorySlug, brandSlug, sort].join("|")}
        categories={categories}
        brands={brands}
        initial={{ q, categorySlug, brandSlug, sort }}
      />

      <section className="mt-6">
        <div className="flex items-center justify-between">
          <div className="text-sm text-[color:var(--muted)]">
            Showing {products.items.length} / {products.total}
          </div>
        </div>

        {products.items.length === 0 ? (
          <div className="card mt-4 p-6">
            <div className="text-[color:var(--text)]">No products match your filters.</div>
            <div className="mt-2 text-sm text-[color:var(--muted)]">
              Try resetting filters or searching a different keyword.
            </div>
            <div className="mt-4">
              <Link className="chip" href="/products">
                Reset filters
              </Link>
            </div>
          </div>
        ) : (
          <div className="product-grid mt-4 grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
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
        )}
      </section>
    </main>
  );
}

