type BookPageSkeletonProps = {
  label: string;
  filterFieldCount: number;
  filterGridClassName: string;
};

export function BookPageSkeleton({
  label,
  filterFieldCount,
  filterGridClassName,
}: BookPageSkeletonProps) {
  return (
    <div
      aria-busy="true"
      className="mx-auto flex w-full max-w-5xl flex-1 flex-col py-10 sm:py-14"
    >
      <span className="sr-only">{label}</span>

      <div className="h-4 w-36 animate-pulse rounded bg-border/70" />

      <div className="mt-6">
        <div className="h-3 w-32 animate-pulse rounded bg-border/70" />
        <div className="mt-4 h-11 w-64 max-w-full animate-pulse rounded bg-border/70 sm:h-12 sm:w-80" />
        <div className="mt-4 h-4 w-full max-w-md animate-pulse rounded bg-border/70" />
      </div>

      <div
        className={`mt-8 grid gap-4 rounded-xl border border-border bg-surface p-4 ${filterGridClassName}`}
      >
        {Array.from({ length: filterFieldCount }).map((_, index) => (
          <div key={index}>
            <div className="h-3 w-14 animate-pulse rounded bg-border/70" />
            <div className="mt-2 h-11 w-full animate-pulse rounded-lg bg-border/70" />
          </div>
        ))}
        <div className="flex items-end">
          <div className="h-11 w-full animate-pulse rounded-lg bg-border/70" />
        </div>
      </div>

      <div className="mt-8">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="h-6 w-32 animate-pulse rounded bg-border/70" />
          <div className="h-4 w-44 animate-pulse rounded bg-border/70" />
        </div>
        <div className="mt-4 grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
          {Array.from({ length: 4 }).map((_, index) => (
            <div
              key={index}
              className="rounded-xl border border-border bg-surface px-4 py-4"
            >
              <div className="h-2.5 w-24 animate-pulse rounded bg-border/70" />
              <div className="mt-3 h-6 w-28 animate-pulse rounded bg-border/70" />
              <div className="mt-2 h-2.5 w-16 animate-pulse rounded bg-border/70" />
            </div>
          ))}
        </div>
      </div>

      <div className="mt-10">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="h-6 w-40 animate-pulse rounded bg-border/70" />
          <div className="h-4 w-24 animate-pulse rounded bg-border/70" />
        </div>
        <div className="mt-4 overflow-hidden rounded-xl border border-border bg-surface">
          {Array.from({ length: 4 }).map((_, index) => (
            <div
              key={index}
              className="flex items-center justify-between gap-4 border-b border-border px-4 py-4 last:border-b-0"
            >
              <div className="min-w-0 flex-1">
                <div className="h-4 w-2/3 animate-pulse rounded bg-border/70" />
                <div className="mt-2 h-3 w-36 animate-pulse rounded bg-border/70" />
              </div>
              <div className="h-4 w-28 animate-pulse rounded bg-border/70" />
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
