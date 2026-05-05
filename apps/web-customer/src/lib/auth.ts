export type AuthTokens = {
  accessToken: string;
  refreshToken: string;
  user: { id: string; email: string; role: string };
};

const KEY = "customer_auth_v1";

export function getAuth(): AuthTokens | null {
  if (typeof window === "undefined") return null;
  const raw = window.localStorage.getItem(KEY);
  if (!raw) return null;
  try {
    return JSON.parse(raw) as AuthTokens;
  } catch {
    return null;
  }
}

export function setAuth(tokens: AuthTokens) {
  window.localStorage.setItem(KEY, JSON.stringify(tokens));
  window.dispatchEvent(new Event("authchange"));
}

export function clearAuth() {
  window.localStorage.removeItem(KEY);
  window.dispatchEvent(new Event("authchange"));
}

