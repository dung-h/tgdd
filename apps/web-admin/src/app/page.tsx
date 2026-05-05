export default function Home() {
  const swaggerUrl = process.env.NEXT_PUBLIC_API_BASE_URL
    ? `${process.env.NEXT_PUBLIC_API_BASE_URL}/docs`
    : "http://localhost:35400/api/docs";

  return (
    <main className="container py-6 sm:py-8 md:py-10">
      <section className="card p-5 sm:p-6 md:p-8">
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div>
            <div className="text-xs font-semibold tracking-widest text-[color:var(--muted)]">OPS CONSOLE</div>
            <h1 className="mt-2 text-3xl font-semibold">Admin Control Center</h1>
            <p className="mt-3 max-w-2xl text-sm text-[color:var(--muted)]">
              One place for catalog updates, order processing, promotion rules, and audit visibility.
            </p>
          </div>
          <div className="surface-note px-3 py-2 text-xs text-[color:var(--muted)]">
            Environment: Local Demo
          </div>
        </div>

        <div className="mt-6 grid gap-4 lg:grid-cols-[1.3fr_1fr]">
          <div className="grid gap-3 text-sm sm:grid-cols-2">
            <div className="kpi-card">
              <div className="text-[color:var(--muted)]">Catalog</div>
              <div className="mt-1 font-semibold">Products, variants, images</div>
            </div>
            <div className="kpi-card">
              <div className="text-[color:var(--muted)]">Order Ops</div>
              <div className="mt-1 font-semibold">Pack, ship, deliver, refund</div>
            </div>
            <div className="kpi-card">
              <div className="text-[color:var(--muted)]">Promotions</div>
              <div className="mt-1 font-semibold">Coupon lifecycle control</div>
            </div>
            <div className="kpi-card">
              <div className="text-[color:var(--muted)]">Audit</div>
              <div className="mt-1 font-semibold">Trace admin and API actions</div>
            </div>
          </div>

          <aside className="surface-note p-4">
            <div className="text-sm font-semibold">Quick start</div>
            <ol className="mt-3 grid gap-2 text-sm text-[color:var(--muted)]">
              <li>1. Login with admin account</li>
              <li>2. Update catalog and verify customer web</li>
              <li>3. Process order lifecycle on Orders page</li>
              <li>4. Review audit traces before demo</li>
            </ol>
          </aside>
        </div>

        <div className="mt-6 flex flex-wrap gap-3 text-sm">
          <a className="btn" href="/dashboard">
            Open dashboard
          </a>
          <a className="btn" href="/catalog">
            Manage catalog
          </a>
          <a className="btn" href="/orders">
            Process orders
          </a>
          <a className="btn" href="/promotions">
            Promotions
          </a>
          <a className="btn" href={swaggerUrl}>
            API docs
          </a>
        </div>
      </section>

      <section className="mt-6 surface-note p-5 sm:p-6 text-sm text-[color:var(--muted)]">
        Admin account: <code>admin@example.com</code> / <code>Admin@12345</code>
      </section>
    </main>
  );
}