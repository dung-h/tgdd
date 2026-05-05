"use client";

const KEY = "coupon_code_v1";

export function getCouponCode() {
  if (typeof window === "undefined") return "";
  return (window.localStorage.getItem(KEY) ?? "").trim().toUpperCase();
}

export function setCouponCode(code: string) {
  if (typeof window === "undefined") return;
  const c = code.trim().toUpperCase();
  if (!c) {
    window.localStorage.removeItem(KEY);
  } else {
    window.localStorage.setItem(KEY, c);
  }
  window.dispatchEvent(new Event("couponchange"));
}

export function clearCouponCode() {
  if (typeof window === "undefined") return;
  window.localStorage.removeItem(KEY);
  window.dispatchEvent(new Event("couponchange"));
}

