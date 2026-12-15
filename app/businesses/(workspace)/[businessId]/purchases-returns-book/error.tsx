"use client";

import { BookErrorView } from "@/components/books/book-error-view";

type PurchasesReturnsBookErrorProps = {
  error: Error & { digest?: string };
  retry: () => void;
};

export default function PurchasesReturnsBookError({
  error,
  retry,
}: PurchasesReturnsBookErrorProps) {
  return (
    <BookErrorView
      error={error}
      retry={retry}
      title="We couldn't load this purchases returns book"
      message="Something went wrong while loading the purchase return activity. Try again, or return to the dashboard."
    />
  );
}
