import { ArrowUpRight, Check } from "lucide-react";
import Link from "next/link";

import type { Transaction } from "@/db/schema";
import { formatDate, formatNaira } from "@/libs/format";

import { RecordWithAiButton } from "./record-with-ai-button";

type ConversationTransactionSuccessProps = {
  transactions: Transaction[];
};

export function ConversationTransactionSuccess({
  transactions,
}: ConversationTransactionSuccessProps) {
  if (transactions.length === 0) {
    return null;
  }

  const multiple = transactions.length > 1;
  const businessId = transactions[0].businessId;

  return (
    <section
      aria-labelledby="conversation-success-heading"
      className="rounded-2xl border border-success/30 bg-success/10 p-4"
    >
      <span className="inline-flex size-8 items-center justify-center rounded-full bg-success text-primary-foreground">
        <Check aria-hidden="true" className="size-4" />
      </span>
      <h2
        id="conversation-success-heading"
        className="mt-3 font-display text-[1.35rem] leading-tight tracking-[-0.01em]"
      >
        {multiple
          ? "Your transactions have been recorded."
          : "Your transaction has been recorded."}
      </h2>

      {multiple ? (
        <ul className="mt-3 space-y-2">
          {transactions.map((transaction) => (
            <li key={transaction.id}>
              <Link
                href={`/businesses/${businessId}/transactions?transactionId=${transaction.id}`}
                className="block rounded-xl border border-success/30 bg-surface px-3 py-2.5 transition hover:bg-accent-soft focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-primary/25"
              >
                <div className="flex items-start justify-between gap-2">
                  <p className="text-sm font-medium tabular-nums text-foreground">
                    {formatNaira(transaction.amount)}
                  </p>
                  <ArrowUpRight
                    aria-hidden="true"
                    className="mt-0.5 size-3.5 shrink-0 text-muted"
                  />
                </div>
                <p className="mt-0.5 break-words text-[13px] leading-5 text-muted">
                  {transaction.description}
                </p>
                <p className="mt-1 text-[12px] text-subtle">
                  {formatDate(transaction.transactionDate)}
                </p>
              </Link>
            </li>
          ))}
        </ul>
      ) : (
        <>
          <p className="mt-2 text-sm font-medium tabular-nums text-foreground">
            {formatNaira(transactions[0].amount)}
          </p>
          <p className="mt-0.5 break-words text-[13px] leading-5 text-muted">
            {transactions[0].description}
          </p>
          <p className="mt-1 text-[12px] text-subtle">
            {formatDate(transactions[0].transactionDate)}
          </p>
        </>
      )}

      <div className="mt-4 flex flex-col items-start gap-2">
        <Link
          href={
            multiple
              ? `/businesses/${businessId}/transactions`
              : `/businesses/${businessId}/transactions?transactionId=${transactions[0].id}`
          }
          className="inline-flex items-center gap-1.5 rounded-lg bg-primary px-3 py-2 text-sm font-medium text-primary-foreground transition hover:bg-primary-hover focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-primary/25"
        >
          {multiple ? "View transactions" : "View transaction"}
          <ArrowUpRight aria-hidden="true" className="size-4" />
        </Link>
        <RecordWithAiButton
          businessId={businessId}
          label="Add more transactions"
          pendingLabel="Starting..."
          className="inline-flex items-center gap-2 rounded-lg border border-border bg-surface px-3 py-2 text-sm font-medium text-foreground transition hover:bg-accent-soft focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-primary/25 disabled:cursor-not-allowed disabled:opacity-60"
        />
      </div>

      <p className="mt-3 text-[12px] leading-5 text-muted">
        This conversation is now read-only.
      </p>
    </section>
  );
}
