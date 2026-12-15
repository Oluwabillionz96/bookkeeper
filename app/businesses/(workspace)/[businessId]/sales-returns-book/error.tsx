"use client";

import { BookErrorView } from "@/components/books/book-error-view";

type SalesReturnsBookErrorProps = {
  error: Error & { digest?: string };
  retry: () => void;
};

export default function SalesReturnsBookError({
  error,
  retry,
}: SalesReturnsBookErrorProps) {
  return (
    <BookErrorView
      error={error}
      retry={retry}
      title="We couldn't load this sales returns book"
      message="Something went wrong while loading the sales return activity. Try again, or return to the dashboard."
    />
  );
}
