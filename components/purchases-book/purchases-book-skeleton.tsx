import { BookPageSkeleton } from "@/components/books/book-page-skeleton";

export function PurchasesBookSkeleton() {
  return (
    <BookPageSkeleton
      label="Loading purchases book"
      filterFieldCount={3}
      filterGridClassName="sm:grid-cols-2 lg:grid-cols-4"
    />
  );
}
