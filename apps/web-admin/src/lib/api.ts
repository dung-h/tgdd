const API_BASE =
  process.env.NEXT_PUBLIC_API_BASE_URL ||
  process.env.API_INTERNAL_BASE_URL ||
  "http://localhost:35400/api";

export type LoginResponse = {
  user: { id: string; email: string; role: string };
  accessToken: string;
  refreshToken: string;
};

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

export type AdminProduct = {
  id: string;
  name: string;
  slug: string;
  status: string;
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

export type AdminOrder = {
  id: string;
  createdAt: string;
  status: string;
  paymentStatus: string;
  totals: { total: number; subtotal: number; shippingFee: number; discount: number; currency: string };
  user?: { id: string; email: string; role: string };
  shipment?: null | { id: string; status: string };
  availableActions?: Array<"PACK" | "SHIP" | "DELIVER" | "CANCEL" | "REFUND">;
};

export type AuditLog = {
  id: string;
  createdAt: string;
  method: string;
  path: string;
  statusCode: number;
  durationMs: number;
  ip: string | null;
  userAgent: string | null;
  meta: Record<string, unknown>;
  user?: null | { id: string; email: string; role: string };
};

export type Promotion = {
  id: string;
  code: string;
  type: "PERCENT" | "FIXED" | string;
  rules: Record<string, unknown>;
  activeFrom: string | null;
  activeTo: string | null;
  createdAt: string;
  updatedAt: string;
};

export async function apiFetch<T>(
  path: string,
  init?: RequestInit & { token?: string },
): Promise<T> {
  const res = await fetch(`${API_BASE}${path}`, {
    ...init,
    headers: {
      "content-type": "application/json",
      ...(init?.token ? { authorization: `Bearer ${init.token}` } : {}),
      ...(init?.headers ?? {}),
    },
  });
  if (!res.ok) {
    const text = await res.text().catch(() => "");
    throw new Error(`API ${res.status}: ${text}`);
  }
  return (await res.json()) as T;
}

export function login(email: string, password: string) {
  return apiFetch<LoginResponse>("/auth/login", {
    method: "POST",
    body: JSON.stringify({ email, password }),
  });
}

export function register(email: string, password: string) {
  return apiFetch<LoginResponse>("/auth/register", {
    method: "POST",
    body: JSON.stringify({ email, password }),
  });
}

export function createCategory(token: string, name: string, slug?: string) {
  return apiFetch("/admin/categories", {
    method: "POST",
    token,
    body: JSON.stringify({ name, slug }),
  });
}

export function createBrand(token: string, name: string, slug?: string) {
  return apiFetch("/admin/brands", {
    method: "POST",
    token,
    body: JSON.stringify({ name, slug }),
  });
}

export function listCategories() {
  return apiFetch<Category[]>("/categories", { method: "GET" });
}

export function listBrands() {
  return apiFetch<Brand[]>("/brands", { method: "GET" });
}

export function adminStats(token: string) {
  return apiFetch<{ users: number; products: number; variants: number; orders: number }>(
    "/admin/stats",
    {
      method: "GET",
      token,
    },
  );
}

export function listAdminProducts(token: string) {
  return apiFetch<{ items: AdminProduct[]; total: number; take: number; skip: number }>(
    "/admin/products",
    { method: "GET", token },
  );
}

export function listAdminOrders(token: string) {
  return apiFetch<AdminOrder[]>("/admin/orders", { method: "GET", token });
}

export function runAdminOrderAction(
  token: string,
  orderId: string,
  action: "PACK" | "SHIP" | "DELIVER" | "CANCEL" | "REFUND",
) {
  return apiFetch<AdminOrder>(`/admin/orders/${encodeURIComponent(orderId)}/action`, {
    method: "POST",
    token,
    body: JSON.stringify({ action }),
  });
}

export function listAuditLogs(token: string, params?: { take?: number; skip?: number; q?: string }) {
  const qs = new URLSearchParams();
  if (params?.take) qs.set("take", String(params.take));
  if (params?.skip) qs.set("skip", String(params.skip));
  if (params?.q) qs.set("q", params.q);
  const suffix = qs.toString() ? `?${qs.toString()}` : "";
  return apiFetch<AuditLog[]>(`/admin/audit-logs${suffix}`, { method: "GET", token });
}

export function advanceShipment(token: string, shipmentId: string) {
  return apiFetch(`/admin/shipments/${encodeURIComponent(shipmentId)}/advance`, { method: "POST", token });
}

export function listPromotions(token: string) {
  return apiFetch<Promotion[]>("/admin/promotions", { method: "GET", token });
}

export function upsertPromotion(
  token: string,
  data: {
    code: string;
    kind: "PERCENT" | "FIXED";
    percent?: number;
    amount?: number;
    minSubtotal?: number;
    maxDiscount?: number;
    activeFrom?: string;
    activeTo?: string;
  },
) {
  return apiFetch<Promotion>("/admin/promotions", {
    method: "POST",
    token,
    body: JSON.stringify(data),
  });
}

export function deletePromotion(token: string, id: string) {
  return apiFetch<{ id: string }>("/admin/promotions/" + encodeURIComponent(id), {
    method: "DELETE",
    token,
  });
}

export function createProduct(
  token: string,
  data: {
    name: string;
    slug?: string;
    description?: string;
    categoryId: string;
    brandId: string;
    variants?: Array<{ sku: string; attributes: Record<string, unknown>; price: number; stockQty?: number }>;
    images?: Array<{ url: string; sortOrder?: number }>;
  },
) {
  return apiFetch("/admin/products", {
    method: "POST",
    token,
    body: JSON.stringify(data),
  });
}

export function addVariant(
  token: string,
  productId: string,
  data: { sku: string; attributes: Record<string, unknown>; price: number; promoPrice?: number; stockQty?: number },
) {
  return apiFetch(`/admin/products/${encodeURIComponent(productId)}/variants`, {
    method: "POST",
    token,
    body: JSON.stringify(data),
  });
}

export function addImage(token: string, productId: string, data: { url: string; sortOrder?: number }) {
  return apiFetch(`/admin/products/${encodeURIComponent(productId)}/images`, {
    method: "POST",
    token,
    body: JSON.stringify(data),
  });
}

