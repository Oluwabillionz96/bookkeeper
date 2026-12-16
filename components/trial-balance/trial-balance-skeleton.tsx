import { BookPageSkeleton } from "@/components/books/book-page-skeleton";

export function TrialBalanceSkeleton() {
  return (
    <BookPageSkeleton
      label="Loading trial balance"
      filterFieldCount={2}
      filterGridClassName="sm:grid-cols-2 lg:grid-cols-3"
    />
  );
}
