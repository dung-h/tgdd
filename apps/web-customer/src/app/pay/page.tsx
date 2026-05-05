import { Suspense } from "react";
import { PayClient } from "./PayClient";

export default function PayPage() {
  return (
    <main className="container py-10">
      <Suspense
        fallback={
          <div className="card mt-6 p-6 max-w-2xl">
            <div className="text-sm text-[color:var(--muted)]">Loading...</div>
          </div>
        }
      >
        <PayClient />
      </Suspense>
    </main>
  );
}
