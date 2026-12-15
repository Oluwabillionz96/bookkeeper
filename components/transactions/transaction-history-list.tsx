"use client";

import { useId, useMemo, useState } from "react";

import type { TransactionHistoryItem } from "@/app/businesses/actions";
import { fieldClass } from "@/components/auth/field-styles";
import {
  getTransactionTypeLabel,
  transactionTypeOptions,
  type TransactionType,
} from "@/libs/transaction-display";

import { TransactionList } from "./transaction-list";

type TransactionHistoryListProps = {
  transactions: TransactionHistoryItem[];
  initialSelectedTransactionId?: string | null;
};

function countLabel(count: number) {
  return `${count} ${count === 1 ? "transaction" : "transactions"}`;
}

export function TransactionHistoryList({
  transactions,
  initialSelectedTransactionId = null,
}: TransactionHistoryListProps) {
  const filterId = useId();
  const [filter, setFilter] = useState<TransactionType | "all">("all");

  const counts = useMemo(() => {
    const result = new Map<TransactionType, number>();

    for (const transaction of transactions) {
      result.set(transaction.type, (result.get(transaction.type) ?? 0) + 1);
    }

    return result;
  }, [transactions]);

  const filteredTransactions = useMemo(() => {
    if (filter === "all") {
      return transactions;
    }

    return transactions.filter((transaction) => transaction.type === filter);
  }, [filter, transactions]);

  if (transactions.length === 0) {
    return (
      <div className="mt-8 rounded-xl border border-dashed border-border-strong bg-surface-muted px-6 py-10">
        <h2 className="font-display text-[1.35rem] leading-tight tracking-[-0.01em]">
          No transactions yet
        </h2>
        <p className="mt-2 max-w-md text-sm leading-6 text-muted">
          Record your first transaction to start building a history of money
          coming in and going out.
        </p>
      </div>
    );
  }

  return (
    <>
      <div className="mt-8 flex flex-col gap-3 border-b border-border pb-4 sm:flex-row sm:items-end sm:justify-between">
        <p className="text-sm text-muted">
          {filter === "all"
            ? countLabel(transactions.length)
            : `${filteredTransactions.length} of ${countLabel(transactions.length)}`}
        </p>
        <div className="w-full sm:w-64">
          <label
            htmlFor={filterId}
            className="block text-xs font-medium uppercase tracking-[0.12em] text-subtle"
          >
            Filter by type
          </label>
          <select
            id={filterId}
            value={filter}
            onChange={(event) =>
              setFilter(event.target.value as TransactionType | "all")
            }
            className={`${fieldClass(false)} mt-1.5`}
          >
            <option value="all">
              All types ({transactions.length})
            </option>
            {transactionTypeOptions.map((option) => (
              <option key={option.value} value={option.value}>
                {option.label} ({counts.get(option.value) ?? 0})
              </option>
            ))}
          </select>
        </div>
      </div>

      {filteredTransactions.length > 0 ? (
        <TransactionList
          transactions={filteredTransactions}
          initialSelectedTransactionId={initialSelectedTransactionId}
        />
      ) : (
        <div className="mt-4 rounded-xl border border-dashed border-border-strong bg-surface-muted px-6 py-10">
          <h2 className="font-display text-[1.35rem] leading-tight tracking-[-0.01em]">
            No matching transactions
          </h2>
          <p className="mt-2 max-w-md text-sm leading-6 text-muted">
            There are no{" "}
            {filter === "all"
              ? "matching"
              : getTransactionTypeLabel(filter).toLowerCase()}{" "}
            transactions yet. Try another type or show everything.
          </p>
          <button
            type="button"
            onClick={() => setFilter("all")}
            className="mt-4 inline-flex items-center justify-center rounded-lg border border-border bg-surface min-h-11 px-4 py-3 text-sm font-medium text-foreground transition hover:bg-surface-muted focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-primary/25"
          >
            Show all transactions
          </button>
        </div>
      )}
    </>
  );
}
