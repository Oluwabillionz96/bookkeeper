"use client";

import { useCallback, useLayoutEffect, useState, type ReactNode } from "react";

import type { TransactionHistoryItem } from "@/app/businesses/actions";

import { TransactionDetailsDrawer } from "../transactions/transaction-details-drawer";

type BookTableProps = {
  transactions: TransactionHistoryItem[];
  initialSelectedTransactionId?: string | null;
  caption: string;
  header: ReactNode;
  children: (openDetails: (transactionId: string) => void) => ReactNode;
};

export function BookTable({
  transactions,
  initialSelectedTransactionId = null,
  caption,
  header,
  children,
}: BookTableProps) {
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
      <div className="mt-4 overflow-hidden rounded-xl border border-border bg-surface">
        <div className="overflow-x-auto">
          <table className="w-full min-w-[720px] border-collapse text-sm">
            <caption className="sr-only">{caption}</caption>
            <thead className="border-b border-border bg-surface-muted text-left text-[11px] uppercase tracking-[0.12em] text-subtle">
              {header}
            </thead>
            <tbody className="divide-y divide-border">
              {children(setSelectedId)}
            </tbody>
          </table>
        </div>
      </div>

      <TransactionDetailsDrawer
        transaction={selectedTransaction}
        onClose={closeDetails}
      />
    </>
  );
}

type BookDescriptionButtonProps = {
  description: string;
  onOpen: () => void;
};

export function BookDescriptionButton({
  description,
  onOpen,
}: BookDescriptionButtonProps) {
  return (
    <button
      type="button"
      aria-haspopup="dialog"
      aria-label={`View details for ${description}`}
      onClick={onOpen}
      className="cursor-pointer rounded text-left text-sm font-medium text-foreground underline-offset-4 transition group-hover:underline focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-primary/25 after:absolute after:inset-0 after:z-10 after:content-['']"
    >
      {description}
    </button>
  );
}
