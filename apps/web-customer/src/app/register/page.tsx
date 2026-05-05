import { Suspense } from "react";
import { RegisterClient } from "./RegisterClient";

export default function RegisterPage() {
  return (
    <main className="container py-10">
      <Suspense
        fallback={
          <div className="card p-6 max-w-xl">
            <div className="text-sm text-[color:var(--muted)]">Loading...</div>
          </div>
        }
      >
        <RegisterClient />
      </Suspense>
    </main>
  );
}
