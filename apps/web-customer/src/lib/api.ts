export type Category = {
  id: string;
  name: string;
  slug: string;
};

export type Brand = {
  id: string;
  name: string;
  slug: string;
};

export type Product = {
  id: string;
  name: string;
  slug: string;
  description: string;
  brand: Brand;
  category: Category;
  images: Array<{ id: string; url: string; sortOrder: number }>;
  variants: Array<{
    id: string;
    sku: string;
    price: number;
    promoPrice: number | null;
    stockQty: number;
    attributes: Record<string, unknown>;
  }>;
};

function baseUrl() {
  return (
    process.env.API_INTERNAL_BASE_URL ||
    process.env.NEXT_PUBLIC_API_BASE_URL ||
    "http://localhost:35400/api"
  );
}

export async function apiGet<T>(path: string, init?: RequestInit): Promise<T> {
  const res = await fetch(`${baseUrl()}${path}`, {
    ...init,
    headers: {
      ...(init?.headers ?? {}),
    },
    cache: "no-store",
  });
  if (!res.ok) {
    const text = await res.text().catch(() => "");
    throw new Error(`API ${res.status} ${res.statusText}: ${text}`);
  }
  return (await res.json()) as T;
}

export function getCategories() {
  return apiGet<Category[]>("/categories");
}

export function getBrands() {
  return apiGet<Brand[]>("/brands");
}

export function getProducts(params?: {
  q?: string;
  categorySlug?: string;
  brandSlug?: string;
  take?: number;
  skip?: number;
  sort?: "price_asc" | "price_desc" | "newest";
}) {
  const qs = new URLSearchParams();
  if (params?.q) qs.set("q", params.q);
  if (params?.categorySlug) qs.set("categorySlug", params.categorySlug);
  if (params?.brandSlug) qs.set("brandSlug", params.brandSlug);
  if (params?.take != null) qs.set("take", String(params.take));
  if (params?.skip != null) qs.set("skip", String(params.skip));
  if (params?.sort) qs.set("sort", params.sort);
  const suffix = qs.toString() ? `?${qs.toString()}` : "";
  return apiGet<{ items: Product[]; total: number; take: number; skip: number }>(`/products${suffix}`);
}

export function getProduct(slug: string) {
  return apiGet<Product>(`/products/${encodeURIComponent(slug)}`);
}

