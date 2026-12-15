"use client";

import { BookErrorView } from "@/components/books/book-error-view";

type CashBookErrorProps = {
  error: Error & { digest?: string };
  retry: () => void;
};

export default function CashBookError({ error, retry }: CashBookErrorProps) {
  return (
    <BookErrorView
      error={error}
      retry={retry}
      title="We couldn't load this cash book"
      message="Something went wrong while loading the money activity. Try again, or return to the dashboard."
    />
  );
}
