import type { Metadata } from "next";
import { Suspense } from "react";

import { TransactionHistory } from "@/components/transactions/transaction-history";
import { TransactionHistorySkeleton } from "@/components/transactions/transaction-history-skeleton";

export const metadata: Metadata = {
  title: "Transaction history | Bookkeeper",
  description: "Every transaction recorded for your business.",
};

export const instant = false;

type TransactionsPageProps = PageProps<"/businesses/[businessId]/transactions">;

function toTransactionId(value: string | string[] | undefined) {
  return typeof value === "string" ? value : null;
}

export default async function TransactionsPage({
  params,
  searchParams,
}: TransactionsPageProps) {
  const selectedTransactionId = toTransactionId(
    (await searchParams).transactionId,
  );

  return (
    <Suspense fallback={<TransactionHistorySkeleton />}>
      <TransactionHistory
        params={params}
        selectedTransactionId={selectedTransactionId}
      />
    </Suspense>
  );
}
