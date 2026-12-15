import { ArrowUpRight, Check } from "lucide-react";
import Link from "next/link";

import type { Transaction } from "@/db/schema";
import { formatDate, formatNaira } from "@/libs/format";

import { RecordWithAiButton } from "./record-with-ai-button";

type ConversationTransactionSuccessProps = {
  transaction: Transaction;
};

export function ConversationTransactionSuccess({
  transaction,
}: ConversationTransactionSuccessProps) {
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
        Your transaction has been recorded.
      </h2>
      <p className="mt-2 text-sm font-medium tabular-nums text-foreground">
        {formatNaira(transaction.amount)}
      </p>
      <p className="mt-0.5 break-words text-[13px] leading-5 text-muted">
        {transaction.description}
      </p>
      <p className="mt-1 text-[12px] text-subtle">
        {formatDate(transaction.transactionDate)}
      </p>

      <div className="mt-4 flex flex-col items-start gap-2">
        <Link
          href={`/businesses/${transaction.businessId}/transactions?transactionId=${transaction.id}`}
          className="inline-flex items-center gap-1.5 rounded-lg bg-primary px-3 py-2 text-sm font-medium text-primary-foreground transition hover:bg-primary-hover focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-primary/25"
        >
          View transaction
          <ArrowUpRight aria-hidden="true" className="size-4" />
        </Link>
        <RecordWithAiButton
          businessId={transaction.businessId}
          label="Add another transaction"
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
