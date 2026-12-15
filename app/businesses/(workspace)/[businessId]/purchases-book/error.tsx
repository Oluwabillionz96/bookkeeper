"use client";

import { BookErrorView } from "@/components/books/book-error-view";

type PurchasesBookErrorProps = {
  error: Error & { digest?: string };
  retry: () => void;
};

export default function PurchasesBookError({
  error,
  retry,
}: PurchasesBookErrorProps) {
  return (
    <BookErrorView
      error={error}
      retry={retry}
      title="We couldn't load this purchases book"
      message="Something went wrong while loading the purchase activity. Try again, or return to the dashboard."
    />
  );
}
