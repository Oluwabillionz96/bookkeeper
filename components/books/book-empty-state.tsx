import Link from "next/link";

type BookEmptyStateProps = {
  title: string;
  message: string;
  clearHref?: string;
};

export function BookEmptyState({
  title,
  message,
  clearHref,
}: BookEmptyStateProps) {
  return (
    <div className="mt-4 rounded-xl border border-dashed border-border-strong bg-surface-muted px-6 py-10">
      <h3 className="font-display text-[1.35rem] leading-tight tracking-[-0.01em]">
        {title}
      </h3>
      <p className="mt-2 max-w-md text-sm leading-6 text-muted">{message}</p>
      {clearHref ? (
        <Link
          href={clearHref}
          className="mt-4 inline-flex items-center justify-center rounded-lg border border-border bg-surface min-h-11 px-4 py-3 text-sm font-medium text-foreground transition hover:bg-surface-muted focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-primary/25"
        >
          Clear filters
        </Link>
      ) : null}
    </div>
  );
}
