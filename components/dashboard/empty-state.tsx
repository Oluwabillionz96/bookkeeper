import { ArrowRight, Building2 } from "lucide-react";
import Link from "next/link";

export function DashboardEmptyState() {
  return (
    <section
      aria-labelledby="dashboard-empty-state-heading"
      className="mt-10 max-w-xl rounded-xl border border-dashed border-border-strong bg-surface-muted px-6 py-7"
    >
      <span className="grid h-11 w-11 place-items-center rounded-full bg-accent/15 text-accent">
        <Building2 className="h-5 w-5" aria-hidden="true" />
      </span>
      <h2
        id="dashboard-empty-state-heading"
        className="mt-4 font-display text-[1.35rem] leading-tight tracking-[-0.01em]"
      >
        No businesses yet
      </h2>
      <p className="mt-1.5 max-w-md text-sm leading-6 text-muted">
        Add your first business to give your income, expenses, and reports a
        home.
      </p>
      <Link
        href="/businesses/new"
        className="group mt-5 inline-flex w-full items-center justify-center gap-2 rounded-lg bg-primary min-h-11 px-4 py-3 text-sm font-medium text-primary-foreground transition hover:bg-primary-hover focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-primary/25 sm:w-auto"
      >
        Add your first business
        <ArrowRight
          className="h-4 w-4 transition-transform group-hover:translate-x-0.5 motion-reduce:transform-none"
          aria-hidden="true"
        />
      </Link>
    </section>
  );
}
