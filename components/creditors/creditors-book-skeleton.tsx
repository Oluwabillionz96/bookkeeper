import { BookPageSkeleton } from "@/components/books/book-page-skeleton";

export function CreditorsBookSkeleton() {
  return (
    <BookPageSkeleton
      label="Loading creditors book"
      filterFieldCount={4}
      filterGridClassName="sm:grid-cols-2 lg:grid-cols-5"
    />
  );
}
