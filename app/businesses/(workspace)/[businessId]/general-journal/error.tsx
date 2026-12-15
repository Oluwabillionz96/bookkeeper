"use client";

import { BookErrorView } from "@/components/books/book-error-view";

type GeneralJournalErrorProps = {
  error: Error & { digest?: string };
  retry: () => void;
};

export default function GeneralJournalError({
  error,
  retry,
}: GeneralJournalErrorProps) {
  return (
    <BookErrorView
      error={error}
      retry={retry}
      title="We couldn't load this general journal"
      message="Something went wrong while loading the journal entries. Try again, or return to the dashboard."
    />
  );
}
