import { BookPageSkeleton } from "@/components/books/book-page-skeleton";

export function GeneralJournalSkeleton() {
  return (
    <BookPageSkeleton
      label="Loading general journal"
      filterFieldCount={3}
      filterGridClassName="sm:grid-cols-2 lg:grid-cols-4"
    />
  );
}
