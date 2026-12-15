import { BookPageSkeleton } from "@/components/books/book-page-skeleton";

export function SalesBookSkeleton() {
  return (
    <BookPageSkeleton
      label="Loading sales book"
      filterFieldCount={3}
      filterGridClassName="sm:grid-cols-2 lg:grid-cols-4"
    />
  );
}
