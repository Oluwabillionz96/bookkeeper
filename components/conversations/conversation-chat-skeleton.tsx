export function ConversationChatSkeleton() {
  return (
    <div
      aria-busy="true"
      className="mx-auto flex w-full max-w-5xl flex-1 flex-col py-6 sm:py-8"
    >
      <span className="sr-only">Loading conversation</span>

      <div className="h-4 w-36 animate-pulse rounded bg-border/70" />

      <div className="mt-4 flex flex-wrap items-end justify-between gap-x-6 gap-y-2">
        <div>
          <div className="h-4 w-24 animate-pulse rounded bg-border/70" />
          <div className="mt-2 h-10 w-56 max-w-full animate-pulse rounded bg-border/70 sm:h-11 sm:w-64" />
        </div>
        <div className="h-4 w-full max-w-sm animate-pulse rounded bg-border/70 sm:pb-1" />
      </div>

      <div className="mt-5 grid gap-5 lg:grid-cols-[minmax(0,1fr)_24rem] lg:items-start xl:grid-cols-[minmax(0,1fr)_27rem]">
        <div className="flex h-[62dvh] min-h-[26rem] flex-col overflow-hidden rounded-2xl border border-border bg-surface lg:h-[min(42rem,calc(100dvh_-_19rem))] lg:min-h-[30rem]">
          <div className="flex items-center justify-between border-b border-border px-4 py-2.5 sm:px-5">
            <div className="h-6 w-24 animate-pulse rounded-full bg-border/70" />
            <div className="h-7 w-36 animate-pulse rounded-lg bg-border/70" />
          </div>

          <div className="min-h-0 flex-1 space-y-3 px-4 py-4 sm:px-5">
            {Array.from({ length: 4 }).map((_, index) => (
              <div
                key={index}
                className={`flex ${index % 2 === 0 ? "justify-start" : "justify-end"}`}
              >
                <div
                  className={`rounded-2xl border border-border bg-surface-muted px-3.5 py-2.5 ${
                    index % 2 === 0 ? "w-3/4" : "w-2/3"
                  }`}
                >
                  <div className="h-3 w-20 animate-pulse rounded bg-border/70" />
                  <div className="mt-1.5 h-4 w-full animate-pulse rounded bg-border/70" />
                  <div className="mt-1.5 h-4 w-5/6 animate-pulse rounded bg-border/70" />
                </div>
              </div>
            ))}
          </div>

          <div className="border-t border-border px-4 py-3 sm:px-5">
            <div className="h-14 w-full animate-pulse rounded-xl bg-border/70" />
            <div className="mt-1.5 h-3 w-52 animate-pulse rounded bg-border/70" />
          </div>
        </div>

        <div className="h-40 rounded-2xl border border-border bg-surface p-4">
          <div className="h-4 w-28 animate-pulse rounded bg-border/70" />
          <div className="mt-2 h-6 w-36 animate-pulse rounded bg-border/70" />
          <div className="mt-4 h-1.5 w-full animate-pulse rounded-full bg-border/70" />
          <div className="mt-4 space-y-2.5">
            {Array.from({ length: 3 }).map((_, index) => (
              <div key={index} className="flex justify-between gap-3">
                <div className="h-4 w-16 animate-pulse rounded bg-border/70" />
                <div className="h-4 w-20 animate-pulse rounded bg-border/70" />
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}
