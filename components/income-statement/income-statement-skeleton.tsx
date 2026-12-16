import { BookPageSkeleton } from "@/components/books/book-page-skeleton";

export function IncomeStatementSkeleton() {
  return (
    <BookPageSkeleton
      label="Loading income statement"
      filterFieldCount={2}
      filterGridClassName="sm:grid-cols-2 lg:grid-cols-3"
    />
  );
}
