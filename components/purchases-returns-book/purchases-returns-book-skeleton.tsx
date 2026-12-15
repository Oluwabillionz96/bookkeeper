import { BookPageSkeleton } from "@/components/books/book-page-skeleton";

export function PurchasesReturnsBookSkeleton() {
  return (
    <BookPageSkeleton
      label="Loading purchases returns book"
      filterFieldCount={3}
      filterGridClassName="sm:grid-cols-2 lg:grid-cols-4"
    />
  );
}
