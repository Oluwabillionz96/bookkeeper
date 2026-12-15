"use client";

import { BookErrorView } from "@/components/books/book-error-view";

type GeneralLedgerErrorProps = {
  error: Error & { digest?: string };
  retry: () => void;
};

export default function GeneralLedgerError({
  error,
  retry,
}: GeneralLedgerErrorProps) {
  return (
    <BookErrorView
      error={error}
      retry={retry}
      title="We couldn't load this general ledger"
      message="Something went wrong while loading the ledger accounts. Try again, or return to the dashboard."
    />
  );
}
