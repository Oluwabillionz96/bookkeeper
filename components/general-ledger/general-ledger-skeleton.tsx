import { BookPageSkeleton } from "@/components/books/book-page-skeleton";

export function GeneralLedgerSkeleton() {
  return (
    <BookPageSkeleton
      label="Loading general ledger"
      filterFieldCount={4}
      filterGridClassName="sm:grid-cols-2 lg:grid-cols-5"
    />
  );
}
