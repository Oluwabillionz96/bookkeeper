"use client";

import { useCallback, useLayoutEffect, useState } from "react";

import type { TransactionHistoryItem } from "@/app/businesses/actions";

import { TransactionDetailsDrawer } from "./transaction-details-drawer";
import { TransactionListItem } from "./transaction-list-item";

type TransactionListProps = {
  transactions: TransactionHistoryItem[];
  initialSelectedTransactionId?: string | null;
};

export function TransactionList({
  transactions,
  initialSelectedTransactionId = null,
}: TransactionListProps) {
  const [selectedId, setSelectedId] = useState<string | null>(
    initialSelectedTransactionId,
  );

  const selectedTransaction =
    transactions.find((transaction) => transaction.id === selectedId) ?? null;

  const closeDetails = useCallback(() => setSelectedId(null), []);

  useLayoutEffect(() => {
    return () => setSelectedId(null);
  }, []);

  return (
    <>
      <ul className="mt-4 divide-y divide-border overflow-hidden rounded-xl border border-border bg-surface">
        {transactions.map((transaction) => (
          <TransactionListItem
            key={transaction.id}
            transaction={transaction}
            onSelect={setSelectedId}
          />
        ))}
      </ul>

      <TransactionDetailsDrawer
        transaction={selectedTransaction}
        onClose={closeDetails}
      />
    </>
  );
}
