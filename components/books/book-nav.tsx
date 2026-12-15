import Link from "next/link";

import { BOOKS, getBookHref, type BookId } from "@/libs/books";

type BookNavProps = {
  businessId: string;
  activeBookId: BookId;
};

export function BookNav({ businessId, activeBookId }: BookNavProps) {
  return (
    <nav aria-label="Books" className="mt-6 flex flex-wrap gap-2">
      {BOOKS.map((book) => {
        const isActive = book.id === activeBookId;
        const Icon = book.icon;

        return (
          <Link
            key={book.id}
            href={getBookHref(book.id, businessId)}
            aria-current={isActive ? "page" : undefined}
            className={
              isActive
                ? "inline-flex items-center gap-1.5 rounded-lg border border-border-strong bg-surface min-h-11 px-3 py-2.5 text-sm font-medium text-foreground"
                : "inline-flex items-center gap-1.5 rounded-lg border border-transparent min-h-11 px-3 py-2.5 text-sm font-medium text-muted transition hover:bg-surface-muted hover:text-foreground focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-primary/25"
            }
          >
            <Icon className="h-4 w-4" aria-hidden="true" />
            {book.name}
          </Link>
        );
      })}
    </nav>
  );
}
