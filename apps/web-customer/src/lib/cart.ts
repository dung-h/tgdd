export type CartItem = { variantId: string; qty: number };

const KEY = "cart_v1";

export function getCart(): CartItem[] {
  if (typeof window === "undefined") return [];
  const raw = window.localStorage.getItem(KEY);
  if (!raw) return [];
  try {
    const parsed = JSON.parse(raw) as CartItem[];
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

export function setCart(items: CartItem[]) {
  window.localStorage.setItem(KEY, JSON.stringify(items));
  window.dispatchEvent(new Event("cartchange"));
}

export function addToCart(variantId: string, qty: number) {
  const cart = getCart();
  const idx = cart.findIndex((c) => c.variantId === variantId);
  if (idx >= 0) cart[idx] = { ...cart[idx], qty: cart[idx].qty + qty };
  else cart.push({ variantId, qty });
  setCart(cart);
}

export function updateQty(variantId: string, qty: number) {
  const cart = getCart()
    .map((c) => (c.variantId === variantId ? { ...c, qty } : c))
    .filter((c) => c.qty > 0);
  setCart(cart);
}

export function removeFromCart(variantId: string) {
  setCart(getCart().filter((c) => c.variantId !== variantId));
}

export function clearCart() {
  setCart([]);
}

