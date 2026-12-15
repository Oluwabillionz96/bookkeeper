import type { Metadata } from "next";
import { Suspense } from "react";

import { TransactionHistory } from "@/components/transactions/transaction-history";
import { TransactionHistorySkeleton } from "@/components/transactions/transaction-history-skeleton";

export const metadata: Metadata = {
  title: "Transaction history | Bookkeeper",
  description: "Every transaction recorded for your business.",
};

export const instant = false;

export default function TransactionsPage({
  params,
}: PageProps<"/businesses/[businessId]/transactions">) {
  return (
    <Suspense fallback={<TransactionHistorySkeleton />}>
      <TransactionHistory params={params} />
    </Suspense>
  );
}
