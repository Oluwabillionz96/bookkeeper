"use client";

import { BookErrorView } from "@/components/books/book-error-view";

type TrialBalanceErrorProps = {
  error: Error & { digest?: string };
  retry: () => void;
};

export default function TrialBalanceError({
  error,
  retry,
}: TrialBalanceErrorProps) {
  return (
    <BookErrorView
      error={error}
      retry={retry}
      title="We couldn't load this trial balance"
      message="Something went wrong while loading the account balances. Try again, or return to the dashboard."
    />
  );
}
