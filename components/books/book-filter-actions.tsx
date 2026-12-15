import Link from "next/link";

type BookFilterActionsProps = {
  clearHref: string;
  hasActiveFilters: boolean;
};

export function BookFilterActions({
  clearHref,
  hasActiveFilters,
}: BookFilterActionsProps) {
  return (
    <div className="flex items-end gap-2">
      <button
        type="submit"
        className="inline-flex h-[46px] w-full items-center justify-center rounded-lg bg-primary px-4 text-sm font-medium text-primary-foreground transition hover:bg-primary-hover focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-primary/25"
      >
        Apply filters
      </button>
      {hasActiveFilters ? (
        <Link
          href={clearHref}
          className="inline-flex h-[46px] shrink-0 items-center justify-center rounded-lg border border-border bg-surface px-3 text-sm font-medium text-foreground transition hover:bg-surface-muted focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-primary/25"
        >
          Clear
        </Link>
      ) : null}
    </div>
  );
}
