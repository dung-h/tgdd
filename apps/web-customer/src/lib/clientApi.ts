import { clearAuth, getAuth, setAuth, type AuthTokens } from "./auth";
import { getCouponCode } from "./coupon";

const API_BASE =
  process.env.NEXT_PUBLIC_API_BASE_URL || "http://localhost:35400/api";

async function apiFetch<T>(
  path: string,
  init?: RequestInit & {
    auth?: AuthTokens | null;
    idempotencyKey?: string;
    disableAutoRefresh?: boolean;
  },
): Promise<T> {
  const auth = init?.auth ?? getAuth();
  const res = await fetch(`${API_BASE}${path}`, {
    ...init,
    headers: {
      ...(init?.headers ?? {}),
      "content-type": "application/json",
      ...(auth?.accessToken
        ? { authorization: `Bearer ${auth.accessToken}` }
        : {}),
      ...(init?.idempotencyKey
        ? { "idempotency-key": init.idempotencyKey }
        : {}),
    },
  });

  // Best-effort auto refresh for demo UX (avoids random 401s during a presentation).
  if (res.status === 401 && auth?.refreshToken && !init?.disableAutoRefresh) {
    try {
      const refreshed = await fetch(`${API_BASE}/auth/refresh`, {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ refreshToken: auth.refreshToken }),
      });
      if (refreshed.ok) {
        const next = (await refreshed.json()) as {
          user: { id: string; email: string; role: string };
          accessToken: string;
          refreshToken: string;
        };
        setAuth({
          user: next.user,
          accessToken: next.accessToken,
          refreshToken: next.refreshToken,
        });
        return apiFetch<T>(path, {
          ...init,
          auth: {
            user: next.user,
            accessToken: next.accessToken,
            refreshToken: next.refreshToken,
          },
          disableAutoRefresh: true,
        });
      }
    } catch {
      // ignore and fall through to the original error
    }
    clearAuth();
  }

  if (!res.ok) {
    const text = await res.text().catch(() => "");
    throw new Error(`API ${res.status}: ${text}`);
  }
  return (await res.json()) as T;
}

export async function register(email: string, password: string) {
  return apiFetch<{
    user: { id: string; email: string; role: string };
    accessToken: string;
    refreshToken: string;
  }>("/auth/register", {
    method: "POST",
    body: JSON.stringify({ email, password }),
  });
}

export async function login(email: string, password: string) {
  return apiFetch<{
    user: { id: string; email: string; role: string };
    accessToken: string;
    refreshToken: string;
  }>("/auth/login", {
    method: "POST",
    body: JSON.stringify({ email, password }),
  });
}

export async function quoteCart(
  items: Array<{ variantId: string; qty: number }>,
) {
  return apiFetch<{
    lines: Array<{
      variantId: string;
      sku: string;
      qty: number;
      unitPrice: number;
      lineTotal: number;
      stockQty: number;
      product: {
        id: string;
        name: string;
        slug: string;
        imageUrl: string | null;
      };
    }>;
    totals: {
      subtotal: number;
      shippingFee: number;
      discount: number;
      total: number;
      currency: string;
    };
    coupon: null | { code: string; kind: string; discount: number };
    couponError: null | string;
  }>("/cart/quote", {
    method: "POST",
    body: JSON.stringify({ items, couponCode: getCouponCode() || undefined }),
  });
}

export type OrderTotals = {
  subtotal: number;
  shippingFee: number;
  discount: number;
  total: number;
  currency: string;
};

export type Order = {
  id: string;
  userId: string;
  status: string;
  paymentStatus: string;
  totals: OrderTotals;
  shippingAddress: Record<string, unknown>;
  createdAt: string;
  updatedAt: string;
  items: Array<{
    id: string;
    orderId: string;
    variantId: string;
    qty: number;
    unitPriceSnapshot: number;
    discountSnapshot: number;
    variant?: {
      id: string;
      sku: string;
      price: number;
      promoPrice: number | null;
      stockQty: number;
      product?: {
        id: string;
        name: string;
        slug: string;
        images?: Array<{ id: string; url: string; sortOrder: number }>;
      };
    };
  }>;
  payment: null | { id: string; status: string; provider: string };
  shipment: null | {
    id: string;
    status: string;
    events: Array<{
      id: string;
      status: string;
      note: string | null;
      createdAt: string;
    }>;
  };
  events: Array<{
    id: string;
    status: string;
    note: string;
    actor: string;
    createdAt: string;
  }>;
};

export async function createOrder(params: {
  items: Array<{ variantId: string; qty: number }>;
  shippingAddress: {
    fullName: string;
    phone: string;
    line1: string;
    city: string;
    note?: string;
  };
  idempotencyKey: string;
}) {
  return apiFetch<{ orderId: string; status: string }>("/orders", {
    method: "POST",
    idempotencyKey: params.idempotencyKey,
    body: JSON.stringify({
      items: params.items,
      shippingAddress: params.shippingAddress,
      paymentMethod: "SANDBOX",
      couponCode: getCouponCode() || undefined,
    }),
  });
}

export async function createPaymentIntent(orderId: string) {
  return apiFetch<{
    orderId: string;
    paymentId: string;
    status: string;
    provider: string;
  }>("/payments/intents", {
    method: "POST",
    body: JSON.stringify({ orderId }),
  });
}

export async function completeSandboxPayment(
  paymentId: string,
  status: "SUCCEEDED" | "FAILED",
) {
  return apiFetch<{ ok: boolean; paymentId: string; status: string }>(
    "/payments/sandbox/complete",
    {
      method: "POST",
      body: JSON.stringify({ paymentId, status }),
    },
  );
}

export async function listOrders() {
  return apiFetch<Order[]>("/orders", { method: "GET" });
}

export async function getOrder(orderId: string) {
  return apiFetch<Order>(`/orders/${encodeURIComponent(orderId)}`, {
    method: "GET",
  });
}

export async function cancelOrder(orderId: string) {
  return apiFetch<{ ok: boolean }>(
    `/orders/${encodeURIComponent(orderId)}/cancel`,
    { method: "POST" },
  );
}

