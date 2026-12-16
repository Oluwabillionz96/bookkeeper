"use client";

import { ChevronRight } from "lucide-react";

import type { TransactionHistoryItem } from "@/app/businesses/actions";
import { formatDate, formatNaira } from "@/libs/format";
import {
  getPaymentMethodLabel,
  getTransactionTypeLabel,
  isMoneyIn,
} from "@/libs/transaction-display";

type TransactionListItemProps = {
  transaction: TransactionHistoryItem;
  onSelect: (transactionId: string) => void;
};

export function TransactionListItem({
  transaction,
  onSelect,
}: TransactionListItemProps) {
  const transactionIsMoneyIn = isMoneyIn(transaction.type);
  const transactionIsOpeningBalance = transaction.type === "opening_balance";

  return (
    <div>
      <button
        type="button"
        aria-haspopup="dialog"
        onClick={() => onSelect(transaction.id)}
        className="group flex w-full items-center justify-between gap-4 px-4 py-4 text-left transition hover:bg-surface-muted focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-inset focus-visible:ring-primary/25"
      >
        <div className="min-w-0 flex-1">
          <div className="flex flex-wrap items-center gap-2">
            <p className="min-w-0 truncate text-sm font-medium text-foreground">
              {transaction.description}
            </p>
            <span className="inline-flex shrink-0 items-center rounded-full border border-border bg-surface-muted px-2 py-0.5 text-[11px] font-medium text-muted">
              {getTransactionTypeLabel(transaction.type)}
            </span>
          </div>
          <p className="mt-1 text-xs text-muted">
            {formatDate(transaction.transactionDate)}
            <span aria-hidden="true"> · </span>
            {getPaymentMethodLabel(
              transaction.paymentMethod,
              transaction.type,
            )}
          </p>
        </div>
        <div className="flex shrink-0 items-center gap-2">
          <p
            className={`text-sm font-medium tabular-nums ${
              transactionIsOpeningBalance
                ? "text-foreground"
                : transactionIsMoneyIn
                  ? "text-success-text"
                  : "text-error"
            }`}
          >
            {transactionIsOpeningBalance ? null : (
              <span aria-hidden="true">
                {transactionIsMoneyIn ? "+" : "−"}
              </span>
            )}
            <span className="sr-only">
              {transactionIsOpeningBalance
                ? "Opening balance: "
                : transactionIsMoneyIn
                  ? "Money received: "
                  : "Money spent: "}
            </span>
            {formatNaira(transaction.amount)}
          </p>
          <ChevronRight
            className="h-4 w-4 text-subtle transition group-hover:translate-x-0.5"
            aria-hidden="true"
          />
        </div>
      </button>
    </div>
  );
}
