"use client";

import { useEffect, useMemo, useState } from "react";
import {
  addImage,
  addVariant,
  createBrand,
  createCategory,
  createProduct,
  listAdminProducts,
  listBrands,
  listCategories,
  type AdminProduct,
  type Brand,
  type Category,
} from "@/lib/api";
import { clearToken, getToken } from "@/lib/token";

export default function CatalogPage() {
  const token = useMemo(() => getToken(), []);
  const [err, setErr] = useState<string | null>(null);
  const [msg, setMsg] = useState<string | null>(null);

  const [categories, setCategories] = useState<Category[]>([]);
  const [brands, setBrands] = useState<Brand[]>([]);
  const [products, setProducts] = useState<AdminProduct[]>([]);

  const [catName, setCatName] = useState("Smartphones");
  const [brandName, setBrandName] = useState("Xiaomi");

  const [prodName, setProdName] = useState("Premium Product");
  const [categoryId, setCategoryId] = useState("");
  const [brandId, setBrandId] = useState("");
  const [price, setPrice] = useState(1999000);
  const [stockQty, setStockQty] = useState(10);
  const [imageUrl, setImageUrl] = useState(
    "https://images.unsplash.com/photo-1621570070821-2e2b1358fae3?auto=format&fit=crop&fm=jpg&q=80&w=1200&h=1200",
  );

  const [selectedProductId, setSelectedProductId] = useState("");
  const [variantSku, setVariantSku] = useState("");
  const [variantPrice, setVariantPrice] = useState(1599000);

  async function refreshAll() {
    setErr(null);
    setMsg(null);
    try {
      const [cats, brs] = await Promise.all([listCategories(), listBrands()]);
      setCategories(cats);
      setBrands(brs);
      if (token) {
        const ap = await listAdminProducts(token);
        setProducts(ap.items);
      }

      if (!categoryId && cats[0]) setCategoryId(cats[0].id);
      if (!brandId && brs[0]) setBrandId(brs[0].id);
    } catch (e: unknown) {
      setErr(e instanceof Error ? e.message : "Failed to refresh");
    }
  }

  useEffect(() => {
    void refreshAll();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  async function run<T>(fn: () => Promise<T>) {
    setMsg(null);
    setErr(null);
    try {
      const res = await fn();
      setMsg(JSON.stringify(res, null, 2));
      await refreshAll();
    } catch (e: unknown) {
      setErr(e instanceof Error ? e.message : "Request failed");
    }
  }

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
            <h1 className="text-2xl font-semibold">Catalog Operations</h1>
            <div className="mt-1 text-sm text-[color:var(--muted)]">
              Manage categories, brands, products, variants, and media from a single workspace.</div>
          </div>
          <div className="flex flex-wrap gap-2">
            <button className="btn text-sm" onClick={() => void refreshAll()}>
              Refresh
            </button>
            <button
              className="btn text-sm"
              onClick={() => {
                clearToken();
                location.href = "/login";
              }}
            >
              Logout
            </button>
          </div>
        </div>

        <div className="mt-6 grid gap-6 lg:grid-cols-3">
          <div className="card p-5">
            <div className="text-sm font-medium">Create Category</div>
            <input
              aria-label="Category name"
              className="input mt-3"
              value={catName}
              onChange={(e) => setCatName(e.target.value)}
            />
            <button className="btn mt-3 text-sm" onClick={() => run(() => createCategory(token, catName))}>
              Create
            </button>
          </div>

          <div className="card p-5">
            <div className="text-sm font-medium">Create Brand</div>
            <input
              aria-label="Brand name"
              className="input mt-3"
              value={brandName}
              onChange={(e) => setBrandName(e.target.value)}
            />
            <button className="btn mt-3 text-sm" onClick={() => run(() => createBrand(token, brandName))}>
              Create
            </button>
          </div>

          <div className="card p-5">
            <div className="text-sm font-medium">Create Product</div>
            <div className="mt-3 grid gap-2">
              <input
                aria-label="Product name"
                className="input"
                value={prodName}
                onChange={(e) => setProdName(e.target.value)}
              />
              <select
                aria-label="Product category"
                className="input"
                value={categoryId}
                onChange={(e) => setCategoryId(e.target.value)}
              >
                {categories.map((c) => (
                  <option key={c.id} value={c.id}>
                    {c.name}
                  </option>
                ))}
              </select>
              <select
                aria-label="Product brand"
                className="input"
                value={brandId}
                onChange={(e) => setBrandId(e.target.value)}
              >
                {brands.map((b) => (
                  <option key={b.id} value={b.id}>
                    {b.name}
                  </option>
                ))}
              </select>
              <input
                aria-label="Product price"
                className="input"
                type="number"
                value={price}
                onChange={(e) => setPrice(Number(e.target.value))}
                placeholder="Price"
              />
              <input
                aria-label="Product stock"
                className="input"
                type="number"
                value={stockQty}
                onChange={(e) => setStockQty(Number(e.target.value))}
                placeholder="Stock"
              />
              <input
                aria-label="Product image url"
                className="input"
                value={imageUrl}
                onChange={(e) => setImageUrl(e.target.value)}
              />
            </div>
            <button
              data-testid="create-product"
              className="btn mt-3 text-sm"
              onClick={() =>
                run(() =>
                  createProduct(token, {
                    name: prodName,
                    categoryId,
                    brandId,
                    variants: [
                      {
                        sku: `SKU-${Date.now()}`,
                        attributes: { option: "Default" },
                        price,
                        stockQty,
                      },
                    ],
                    images: [{ url: imageUrl, sortOrder: 0 }],
                  }),
                )
              }
              disabled={!categoryId || !brandId}
            >
              Create
            </button>
          </div>
        </div>
      </section>

      <section className="mt-6 grid gap-6 lg:grid-cols-2">
        <div className="card p-5 sm:p-6">
          <div className="text-sm font-medium">Existing Products</div>
          <div className="mt-3 text-xs text-[color:var(--muted)]">
            Total: {products.length} (admin list). Customer site only shows ACTIVE & not deleted.</div>
          <div className="mt-3 grid gap-2">
            <select
              aria-label="Select product"
              className="input"
              value={selectedProductId}
              onChange={(e) => setSelectedProductId(e.target.value)}
            >
              <option value="">-- Select a product --</option>
              {products.map((p) => (
                <option key={p.id} value={p.id}>
                  {p.name} ({p.slug})
                </option>
              ))}
            </select>
            <div className="text-xs text-[color:var(--muted)]">
              ProductId: <code>{selectedProductId || "(none)"}</code>
            </div>
          </div>

          <div className="mt-5 grid gap-4 md:grid-cols-2">
            <div className="card p-4">
              <div className="text-sm font-medium">Add Variant</div>
              <input
                aria-label="Variant sku"
                className="input mt-2"
                value={variantSku}
                onChange={(e) => setVariantSku(e.target.value)}
                placeholder="SKU (unique)"
              />
              <input
                aria-label="Variant price"
                className="input mt-2"
                type="number"
                value={variantPrice}
                onChange={(e) => setVariantPrice(Number(e.target.value))}
              />
              <button
                className="btn mt-3 text-sm"
                disabled={!selectedProductId || !variantSku}
                onClick={() =>
                  run(() =>
                    addVariant(token, selectedProductId, {
                      sku: variantSku,
                      attributes: { option: "Extra" },
                      price: variantPrice,
                      stockQty: 5,
                    }),
                  )
                }
              >
                Add
              </button>
            </div>

            <div className="card p-4">
              <div className="text-sm font-medium">Add Image</div>
              <input
                aria-label="Image url"
                className="input mt-2"
                value={imageUrl}
                onChange={(e) => setImageUrl(e.target.value)}
              />
              <button
                className="btn mt-3 text-sm"
                disabled={!selectedProductId}
                onClick={() => run(() => addImage(token, selectedProductId, { url: imageUrl, sortOrder: 0 }))}
              >
                Add
              </button>
            </div>
          </div>
        </div>

        <div className="card p-5 sm:p-6">
          <div className="text-sm font-medium">Response</div>
          {err ? (
            <pre data-testid="response-error" className="mt-3 whitespace-pre-wrap text-sm text-[color:var(--danger)]">
              {err}
            </pre>
          ) : null}
          {msg ? (
            <pre data-testid="response-json" className="mt-3 whitespace-pre-wrap text-xs text-[color:var(--muted)]">
              {msg}
            </pre>
          ) : null}
          {!err && !msg ? <div className="mt-3 text-sm text-[color:var(--muted)]">No requests yet. Run an action to see API response details.</div> : null}
        </div>
      </section>
    </main>
  );
}


