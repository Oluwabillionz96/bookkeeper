import { ArrowUpRight } from "lucide-react";
import Link from "next/link";

import { getBookHref, type BookDefinition } from "@/libs/books";

type BookCardProps = {
  book: BookDefinition;
  businessId: string;
};

export function BookCard({ book, businessId }: BookCardProps) {
  const Icon = book.icon;

  return (
    <Link
      href={getBookHref(book.id, businessId)}
      className="group flex flex-col rounded-xl border border-border bg-surface p-4 transition hover:border-border-strong hover:bg-surface-muted focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-primary/25"
    >
      <div className="flex items-start justify-between gap-3">
        <span className="grid h-9 w-9 place-items-center rounded-lg bg-surface-muted text-muted transition group-hover:bg-surface group-hover:text-foreground">
          <Icon className="h-4 w-4" aria-hidden="true" />
        </span>
        <ArrowUpRight
          className="h-4 w-4 text-subtle transition group-hover:text-foreground"
          aria-hidden="true"
        />
      </div>
      <p className="mt-4 text-[11px] font-medium uppercase tracking-[0.14em] text-subtle">
        {book.group}
      </p>
      <h3 className="mt-1 font-display text-[1.2rem] leading-tight tracking-[-0.01em]">
        {book.name}
      </h3>
      <p className="mt-1.5 text-sm leading-6 text-muted">{book.description}</p>
    </Link>
  );
}
