"use client";

import { AlertCircle, ArrowLeft, RotateCw } from "lucide-react";
import Link from "next/link";
import { useParams } from "next/navigation";
import { useEffect } from "react";

type TransactionHistoryErrorProps = {
  error: Error & { digest?: string };
  retry: () => void;
};

export default function TransactionHistoryError({
  error,
  retry,
}: TransactionHistoryErrorProps) {
  const params = useParams<{ businessId: string }>();
  const businessId =
    typeof params.businessId === "string" ? params.businessId : null;

  useEffect(() => {
    console.error(error);
  }, [error]);

  return (
    <div className="mx-auto flex w-full max-w-3xl flex-1 items-center justify-center py-14">
      <div className="w-full max-w-md rounded-2xl border border-border bg-surface p-7 text-center">
        <span className="mx-auto grid h-12 w-12 place-items-center rounded-full bg-error-surface text-error">
          <AlertCircle className="h-5 w-5" aria-hidden="true" />
        </span>
        <h1 className="mt-5 font-display text-[1.65rem] leading-tight tracking-[-0.01em]">
          We couldn&apos;t load this transaction history
        </h1>
        <p className="mt-2 text-sm leading-6 text-muted">
          Something went wrong while loading the transactions. Try again, or
          return to the dashboard.
        </p>
        <div className="mt-6 flex flex-col gap-2 sm:flex-row sm:justify-center">
          <button
            type="button"
            onClick={() => retry()}
            className="inline-flex items-center justify-center gap-2 rounded-lg bg-primary min-h-11 px-4 py-3 text-sm font-medium text-primary-foreground transition hover:bg-primary-hover focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-primary/25"
          >
            <RotateCw className="h-4 w-4" aria-hidden="true" />
            Try again
          </button>
          <Link
            href={businessId ? `/businesses/${businessId}` : "/businesses"}
            className="inline-flex items-center justify-center gap-2 rounded-lg border border-border bg-surface min-h-11 px-4 py-3 text-sm font-medium text-foreground transition hover:bg-surface-muted focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-primary/25"
          >
            <ArrowLeft className="h-4 w-4" aria-hidden="true" />
            {businessId ? "Back to dashboard" : "Back to businesses"}
          </Link>
        </div>
      </div>
    </div>
  );
}
