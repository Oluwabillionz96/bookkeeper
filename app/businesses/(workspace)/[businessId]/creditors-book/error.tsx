"use client";

import { BookErrorView } from "@/components/books/book-error-view";

type CreditorsBookErrorProps = {
  error: Error & { digest?: string };
  retry: () => void;
};

export default function CreditorsBookError({
  error,
  retry,
}: CreditorsBookErrorProps) {
  return (
    <BookErrorView
      error={error}
      retry={retry}
      title="We couldn't load this creditors book"
      message="Something went wrong while loading supplier payables. Try again, or return to the dashboard."
    />
  );
}
