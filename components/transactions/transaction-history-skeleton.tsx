export function TransactionHistorySkeleton() {
  return (
    <div
      aria-busy="true"
      className="mx-auto flex w-full max-w-4xl flex-1 flex-col py-10 sm:py-14"
    >
      <span className="sr-only">Loading transaction history</span>

      <div className="h-4 w-36 animate-pulse rounded bg-border/70" />

      <div className="mt-6 flex flex-col gap-6 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <div className="h-3 w-28 animate-pulse rounded bg-border/70" />
          <div className="mt-4 h-11 w-64 max-w-full animate-pulse rounded bg-border/70 sm:h-12 sm:w-80" />
          <div className="mt-4 h-4 w-full max-w-md animate-pulse rounded bg-border/70" />
        </div>
        <div className="h-10 w-full animate-pulse rounded-lg bg-border/70 sm:w-40" />
      </div>

      <div className="mt-8 flex flex-col gap-3 border-b border-border pb-4 sm:flex-row sm:items-end sm:justify-between">
        <div className="h-4 w-32 animate-pulse rounded bg-border/70" />
        <div className="w-full sm:w-64">
          <div className="h-3 w-24 animate-pulse rounded bg-border/70" />
          <div className="mt-1.5 h-11 w-full animate-pulse rounded-lg bg-border/70" />
        </div>
      </div>

      <div className="mt-4 overflow-hidden rounded-xl border border-border bg-surface">
        {Array.from({ length: 4 }).map((_, index) => (
          <div
            key={index}
            className="flex items-center justify-between gap-4 border-b border-border px-4 py-4 last:border-b-0"
          >
            <div className="min-w-0 flex-1">
              <div className="flex items-center gap-2">
                <div className="h-4 w-2/3 animate-pulse rounded bg-border/70" />
                <div className="h-4 w-24 animate-pulse rounded-full bg-border/70" />
              </div>
              <div className="mt-2 h-3 w-36 animate-pulse rounded bg-border/70" />
            </div>
            <div className="h-4 w-24 animate-pulse rounded bg-border/70" />
          </div>
        ))}
      </div>
    </div>
  );
}
