"use client";

import { BookErrorView } from "@/components/books/book-error-view";

type SalesBookErrorProps = {
  error: Error & { digest?: string };
  retry: () => void;
};

export default function SalesBookError({ error, retry }: SalesBookErrorProps) {
  return (
    <BookErrorView
      error={error}
      retry={retry}
      title="We couldn't load this sales book"
      message="Something went wrong while loading the sales activity. Try again, or return to the dashboard."
    />
  );
}
