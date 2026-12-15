import { Building2, Plus } from "lucide-react";
import Link from "next/link";

import type { Business } from "@/db/schema";

type BusinessListProps = {
  businesses: Business[];
};

export function BusinessList({ businesses }: BusinessListProps) {
  return (
    <section aria-labelledby="business-list-heading" className="mt-10 max-w-xl">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h2
          id="business-list-heading"
          className="font-display text-[1.35rem] leading-tight tracking-[-0.01em]"
        >
          Your businesses
        </h2>
        <Link
          href="/businesses/new"
          className="inline-flex shrink-0 items-center gap-1.5 rounded-lg border border-border bg-surface px-3 py-2 text-sm font-medium text-foreground transition hover:bg-surface-muted focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-primary/25"
        >
          <Plus className="h-4 w-4" aria-hidden="true" />
          Add business
        </Link>
      </div>
      <ul className="mt-4 divide-y divide-border overflow-hidden rounded-xl border border-border bg-surface">
        {businesses.map((business) => (
          <li key={business.id}>
            <Link
              href={`/businesses/${business.id}`}
              className="flex items-center gap-3 px-4 py-3.5 text-sm font-medium text-foreground transition hover:bg-surface-muted focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-primary/25"
            >
              <span className="grid h-9 w-9 shrink-0 place-items-center rounded-lg bg-accent/15 text-accent">
                <Building2 className="h-4 w-4" aria-hidden="true" />
              </span>
              {business.name}
            </Link>
          </li>
        ))}
      </ul>
    </section>
  );
}
