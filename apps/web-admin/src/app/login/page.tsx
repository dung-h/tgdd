"use client";

import Link from "next/link";
import { useState } from "react";
import { login } from "@/lib/api";
import { setToken } from "@/lib/token";

export default function LoginPage() {
  const [email, setEmail] = useState("admin@example.com");
  const [password, setPassword] = useState("Admin@12345");
  const [error, setError] = useState<string | null>(null);
  const [ok, setOk] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  async function onSubmit(e: React.FormEvent) {
    e.preventDefault();
    setLoading(true);
    setError(null);
    setOk(null);
    try {
      const res = await login(email, password);
      setToken(res.accessToken);
      setOk(`Logged in as ${res.user.email} (${res.user.role})`);
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : "Login failed");
    } finally {
      setLoading(false);
    }
  }

  return (
    <main className="container py-6 sm:py-8 md:py-10">
      <section className="card mx-auto max-w-3xl p-5 sm:p-6 md:p-8">
        <div className="grid gap-6 md:grid-cols-[1fr_1.2fr] md:items-start">
          <aside className="surface-note p-4">
            <div className="text-xs font-semibold tracking-widest text-[color:var(--muted)]">ADMIN ACCESS</div>
            <h1 className="mt-2 text-2xl font-semibold">Sign in</h1>
            <p className="mt-2 text-sm text-[color:var(--muted)]">
              Use admin credentials to manage catalog, promotions, and orders.
            </p>
            <div className="mt-4 text-sm text-[color:var(--muted)]">
              Demo: <code>admin@example.com</code>
              <br />
              Password: <code>Admin@12345</code>
            </div>
            <div className="mt-4 text-sm">
              <Link href="/" className="btn">
                Back to control center
              </Link>
            </div>
          </aside>

          <form onSubmit={onSubmit} className="grid gap-3">
            <label className="grid gap-1 text-sm text-[color:var(--muted)]">
              Email
              <input className="input" value={email} onChange={(e) => setEmail(e.target.value)} />
            </label>
            <label className="grid gap-1 text-sm text-[color:var(--muted)]">
              Password
              <input
                className="input"
                type="password"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
              />
            </label>
            <button className="btn text-sm" type="submit" disabled={loading}>
              {loading ? "Logging in..." : "Login"}
            </button>
            {error ? <div className="surface-note p-3 text-sm text-[color:var(--danger)]">{error}</div> : null}
            {ok ? <div className="surface-note p-3 text-sm text-[color:var(--accent)]">{ok}</div> : null}
          </form>
        </div>
      </section>
    </main>
  );
}