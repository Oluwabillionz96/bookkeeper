export function BusinessDashboardSkeleton() {
  return (
    <div
      aria-busy="true"
      className="mx-auto flex w-full max-w-5xl flex-1 flex-col py-14"
    >
      <span className="sr-only">Loading business dashboard</span>

      <div className="h-4 w-36 animate-pulse rounded bg-border/70" />

      <div className="mt-6 flex flex-col gap-6 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <div className="h-3 w-28 animate-pulse rounded bg-border/70" />
          <div className="mt-4 h-11 w-64 max-w-full animate-pulse rounded bg-border/70 sm:h-14 sm:w-80" />
        </div>
        <div className="h-10 w-full animate-pulse rounded-lg bg-border/70 sm:w-40" />
      </div>

      <div className="mt-8 grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
        {Array.from({ length: 4 }).map((_, index) => (
          <div
            key={index}
            className="rounded-xl border border-border bg-surface px-4 py-4"
          >
            <div className="h-2.5 w-20 animate-pulse rounded bg-border/70" />
            <div className="mt-3 h-6 w-28 animate-pulse rounded bg-border/70" />
          </div>
        ))}
      </div>

      <div className="mt-10">
        <div className="h-6 w-24 animate-pulse rounded bg-border/70" />
        <div className="mt-2 h-4 w-72 max-w-full animate-pulse rounded bg-border/70" />
        <div className="mt-4 grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
          {Array.from({ length: 2 }).map((_, index) => (
            <div
              key={index}
              className="rounded-xl border border-border bg-surface p-4"
            >
              <div className="h-9 w-9 animate-pulse rounded-lg bg-border/70" />
              <div className="mt-4 h-2.5 w-14 animate-pulse rounded bg-border/70" />
              <div className="mt-2 h-5 w-32 animate-pulse rounded bg-border/70" />
              <div className="mt-2 h-4 w-full animate-pulse rounded bg-border/70" />
            </div>
          ))}
        </div>
      </div>

      <div className="mt-10">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="h-6 w-40 animate-pulse rounded bg-border/70" />
          <div className="h-4 w-16 animate-pulse rounded bg-border/70" />
        </div>
        <div className="mt-4 overflow-hidden rounded-xl border border-border bg-surface">
          {Array.from({ length: 3 }).map((_, index) => (
            <div
              key={index}
              className="flex items-center justify-between gap-4 border-b border-border px-4 py-3.5 last:border-b-0"
            >
              <div className="min-w-0 flex-1">
                <div className="h-4 w-2/3 animate-pulse rounded bg-border/70" />
                <div className="mt-2 h-3 w-24 animate-pulse rounded bg-border/70" />
              </div>
              <div className="h-4 w-24 animate-pulse rounded bg-border/70" />
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
