import { BookPageSkeleton } from "@/components/books/book-page-skeleton";

export function SalesReturnsBookSkeleton() {
  return (
    <BookPageSkeleton
      label="Loading sales returns book"
      filterFieldCount={3}
      filterGridClassName="sm:grid-cols-2 lg:grid-cols-4"
    />
  );
}
