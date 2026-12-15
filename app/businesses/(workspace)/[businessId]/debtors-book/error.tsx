"use client";

import { BookErrorView } from "@/components/books/book-error-view";

type DebtorsBookErrorProps = {
  error: Error & { digest?: string };
  retry: () => void;
};

export default function DebtorsBookError({
  error,
  retry,
}: DebtorsBookErrorProps) {
  return (
    <BookErrorView
      error={error}
      retry={retry}
      title="We couldn't load this debtors book"
      message="Something went wrong while loading customer receivables. Try again, or return to the dashboard."
    />
  );
}
