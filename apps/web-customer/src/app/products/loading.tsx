export default function Loading() {
  return (
    <main className="container py-10">
      <div className="flex items-end justify-between gap-4">
        <div>
          <div className="skeleton h-3 w-28" />
          <div className="mt-3 skeleton h-8 w-64" />
          <div className="mt-3 skeleton h-4 w-72" />
        </div>
        <div className="skeleton h-10 w-28 rounded-full" />
      </div>

      <section className="card mt-6 p-5">
        <div className="grid gap-3 md:grid-cols-4">
          <div className="grid gap-2">
            <div className="skeleton h-4 w-20" />
            <div className="skeleton h-11 w-full" />
          </div>
          <div className="grid gap-2">
            <div className="skeleton h-4 w-20" />
            <div className="skeleton h-11 w-full" />
          </div>
          <div className="grid gap-2">
            <div className="skeleton h-4 w-20" />
            <div className="skeleton h-11 w-full" />
          </div>
          <div className="grid gap-2">
            <div className="skeleton h-4 w-20" />
            <div className="skeleton h-11 w-full" />
          </div>
          <div className="md:col-span-4 skeleton h-11 w-full" />
        </div>
      </section>

      <section className="mt-6">
        <div className="skeleton h-4 w-44" />
        <div className="mt-4 grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
          {Array.from({ length: 8 }).map((_, i) => (
            <div key={i} className="card overflow-hidden">
              <div className="skeleton aspect-square w-full" />
              <div className="p-4">
                <div className="skeleton h-3 w-32" />
                <div className="mt-2 skeleton h-4 w-48" />
                <div className="mt-3 skeleton h-4 w-24" />
              </div>
            </div>
          ))}
        </div>
      </section>
    </main>
  );
}

