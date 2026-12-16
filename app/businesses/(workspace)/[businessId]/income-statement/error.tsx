"use client";

import { BookErrorView } from "@/components/books/book-error-view";

type IncomeStatementErrorProps = {
  error: Error & { digest?: string };
  retry: () => void;
};

export default function IncomeStatementError({
  error,
  retry,
}: IncomeStatementErrorProps) {
  return (
    <BookErrorView
      error={error}
      retry={retry}
      title="We couldn't load this income statement"
      message="Something went wrong while loading revenue and expenses. Try again, or return to the dashboard."
    />
  );
}
