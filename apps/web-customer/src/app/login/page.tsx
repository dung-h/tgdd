import { Suspense } from "react";
import { LoginClient } from "./LoginClient";

export default function LoginPage() {
  return (
    <main className="container py-10">
      <Suspense
        fallback={
          <div className="card p-6 max-w-xl">
            <div className="text-sm text-[color:var(--muted)]">Loading...</div>
          </div>
        }
      >
        <LoginClient />
      </Suspense>
    </main>
  );
}
