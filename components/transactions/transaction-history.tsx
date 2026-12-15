import { ArrowLeft, Plus } from "lucide-react";
import Link from "next/link";

import { getBusinessTransactions } from "@/app/businesses/actions";
import { RecordWithAiButton } from "@/components/conversations/record-with-ai-button";

import { TransactionHistoryList } from "./transaction-history-list";

type TransactionHistoryProps = {
  params: Promise<{ businessId: string }>;
  selectedTransactionId: string | null;
};

export async function TransactionHistory({
  params,
  selectedTransactionId,
}: TransactionHistoryProps) {
  const { businessId } = await params;
  const { business, transactions } = await getBusinessTransactions(businessId);

  return (
    <div className="mx-auto flex w-full max-w-4xl flex-1 flex-col py-10 sm:py-14">
      <Link
        href={`/businesses/${businessId}`}
        className="inline-flex w-fit items-center gap-1.5 rounded-md text-sm font-medium text-muted transition hover:text-foreground focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-primary/25"
      >
        <ArrowLeft className="h-4 w-4" aria-hidden="true" />
        Back to dashboard
      </Link>

      <section className="mt-6 flex flex-col gap-6 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <p className="text-[12px] font-medium uppercase tracking-[0.16em] text-eyebrow">
            Business activity
          </p>
          <h1 className="mt-3 font-display text-[clamp(2.1rem,5vw,3.1rem)] leading-[1.05] tracking-[-0.02em]">
            Transaction history
          </h1>
          <p className="mt-3 max-w-xl text-[15px] leading-6 text-muted">
            Every sale, purchase, expense, and payment recorded for{" "}
            {business.name}.
          </p>
        </div>
        <div className="flex w-full flex-col gap-2 sm:w-auto sm:flex-row sm:items-center">
          <RecordWithAiButton businessId={business.id} />
          <Link
            href={`/businesses/${business.id}/transactions/new`}
            className="inline-flex w-full shrink-0 items-center justify-center gap-2 rounded-lg bg-primary min-h-11 px-4 py-3 text-sm font-medium text-primary-foreground transition hover:bg-primary-hover focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-primary/25 sm:w-auto"
          >
            <Plus className="h-4 w-4" aria-hidden="true" />
            Record transaction
          </Link>
        </div>
      </section>

      <TransactionHistoryList
        transactions={transactions}
        initialSelectedTransactionId={selectedTransactionId}
      />
    </div>
  );
}
