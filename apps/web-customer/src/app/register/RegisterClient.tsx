"use client";

import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { useMemo, useState } from "react";
import { register } from "@/lib/clientApi";
import { setAuth } from "@/lib/auth";

export function RegisterClient() {
  const router = useRouter();
  const sp = useSearchParams();
  const nextUrl = useMemo(() => sp.get("next") || "/", [sp]);

  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  return (
    <div className="card p-6 max-w-xl">
      <div className="text-xs font-semibold tracking-widest text-[color:var(--muted)]">ACCOUNT</div>
      <h1 className="mt-2 text-2xl font-semibold">Create account</h1>
      <p className="mt-2 text-sm text-[color:var(--muted)]">Registering also logs you in.</p>

      <form
        className="mt-6 grid gap-3"
        onSubmit={async (e) => {
          e.preventDefault();
          setBusy(true);
          setError(null);
          try {
            const res = await register(email.trim(), password);
            setAuth({
              accessToken: res.accessToken,
              refreshToken: res.refreshToken,
              user: res.user,
            });
            router.replace(nextUrl);
          } catch (err: unknown) {
            setError(err instanceof Error ? err.message : "Registration failed");
          } finally {
            setBusy(false);
          }
        }}
      >
        <label className="grid gap-1 text-sm text-[color:var(--muted)]">
          Email
          <input
            className="input"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            placeholder="you@example.com"
            autoComplete="email"
          />
        </label>

        <label className="grid gap-1 text-sm text-[color:var(--muted)]">
          Password
          <input
            className="input"
            type="password"
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            autoComplete="new-password"
          />
        </label>

        {error ? (
          <div className="callout callout-danger text-sm">
            {error}
          </div>
        ) : null}

        <button
          className="btn btn-primary disabled:opacity-50"
          type="submit"
          disabled={busy || !email.trim() || password.length < 8}
        >
          {busy ? "Creating..." : "Create account"}
        </button>

        <div className="text-sm text-[color:var(--muted)]">
          Already have an account?{" "}
          <Link
            className="underline decoration-black/20 underline-offset-4"
            href={`/login?next=${encodeURIComponent(nextUrl)}`}
          >
            Login
          </Link>
        </div>
      </form>
    </div>
  );
}
