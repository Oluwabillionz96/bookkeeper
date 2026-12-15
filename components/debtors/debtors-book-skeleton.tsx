import { BookPageSkeleton } from "@/components/books/book-page-skeleton";

export function DebtorsBookSkeleton() {
  return (
    <BookPageSkeleton
      label="Loading debtors book"
      filterFieldCount={4}
      filterGridClassName="sm:grid-cols-2 lg:grid-cols-5"
    />
  );
}
