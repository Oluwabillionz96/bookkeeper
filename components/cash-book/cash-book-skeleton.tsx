import { BookPageSkeleton } from "@/components/books/book-page-skeleton";

export function CashBookSkeleton() {
  return (
    <BookPageSkeleton
      label="Loading cash book"
      filterFieldCount={4}
      filterGridClassName="sm:grid-cols-2 lg:grid-cols-5"
    />
  );
}
