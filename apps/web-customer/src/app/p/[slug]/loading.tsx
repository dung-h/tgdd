export default function Loading() {
  return (
    <main className="container py-10">
      <div className="skeleton h-4 w-80" />

      <div className="mt-4 grid gap-6 lg:grid-cols-[minmax(0,1.1fr)_minmax(0,0.9fr)]">
        <div className="card overflow-hidden">
          <div className="skeleton aspect-[4/3] w-full md:aspect-square" />
          <div className="grid grid-cols-5 gap-2 p-3">
            {Array.from({ length: 5 }).map((_, i) => (
              <div key={i} className="skeleton aspect-square rounded-xl" />
            ))}
          </div>
        </div>

        <div className="grid gap-4">
          <div className="card p-6">
            <div className="flex gap-2">
              <div className="skeleton h-8 w-24 rounded-full" />
              <div className="skeleton h-8 w-24 rounded-full" />
            </div>
            <div className="mt-3 skeleton h-10 w-4/5" />
            <div className="mt-4 skeleton h-9 w-40" />
            <div className="mt-4 skeleton h-4 w-full" />
            <div className="mt-2 skeleton h-4 w-5/6" />
            <div className="mt-5 grid gap-2 sm:grid-cols-3">
              <div className="skeleton h-20" />
              <div className="skeleton h-20" />
              <div className="skeleton h-20" />
            </div>
          </div>

          <div className="card p-5">
            <div className="skeleton h-4 w-32" />
            <div className="mt-4 grid gap-2">
              <div className="skeleton h-16 w-full" />
              <div className="skeleton h-16 w-full" />
            </div>
            <div className="mt-4 skeleton h-11 w-40" />
            <div className="mt-4 grid gap-2 sm:grid-cols-2">
              <div className="skeleton h-11" />
              <div className="skeleton h-11" />
            </div>
          </div>
        </div>
      </div>
    </main>
  );
}
