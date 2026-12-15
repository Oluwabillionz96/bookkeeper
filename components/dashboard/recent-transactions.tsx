import type { TransactionHistoryItem } from "@/app/businesses/actions";

import { TransactionList } from "@/components/transactions/transaction-list";

type RecentTransactionsProps = {
  transactions: TransactionHistoryItem[];
};

export function RecentTransactions({
  transactions,
}: RecentTransactionsProps) {
  return <TransactionList transactions={transactions} />;
}
