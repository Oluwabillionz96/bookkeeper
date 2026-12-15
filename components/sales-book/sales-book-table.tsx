"use client";

import { useCallback, useLayoutEffect, useState } from "react";

import type { TransactionHistoryItem } from "@/app/businesses/actions";
import { formatDate, formatNaira } from "@/libs/format";
import type { SalesBookEntry } from "@/libs/sales-book";

import { TransactionDetailsDrawer } from "../transactions/transaction-details-drawer";

type SalesBookTableProps = {
  entries: SalesBookEntry[];
  transactions: TransactionHistoryItem[];
  initialSelectedTransactionId?: string | null;
};

function getSaleTypeLabel(saleType: SalesBookEntry["saleType"]) {
  return saleType === "cash" ? "Cash" : "Credit";
}

export function SalesBookTable({
  entries,
  transactions,
  initialSelectedTransactionId = null,
}: SalesBookTableProps) {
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
            <caption className="sr-only">
              Sales transactions with sale type and amount
            </caption>
            <thead className="border-b border-border bg-surface-muted text-left text-[11px] uppercase tracking-[0.12em] text-subtle">
              <tr>
                <th scope="col" className="px-4 py-3 font-medium">
                  Date
                </th>
                <th scope="col" className="px-4 py-3 font-medium">
                  Description
                </th>
                <th
                  scope="col"
                  className="px-4 py-3 text-right font-medium text-success-text"
                >
                  Sales amount
                </th>
                <th scope="col" className="px-4 py-3 font-medium">
                  Sale type
                </th>
              </tr>
            </thead>
            <tbody className="divide-y divide-border">
              {entries.map((entry) => (
                <tr
                  key={entry.id}
                  className="group relative transition hover:bg-surface-muted focus-within:bg-surface-muted"
                >
                  <td className="whitespace-nowrap px-4 py-4 text-muted">
                    {formatDate(entry.transactionDate)}
                  </td>
                  <td className="px-4 py-4">
                    <button
                      type="button"
                      aria-haspopup="dialog"
                      aria-label={`View details for ${entry.description}`}
                      onClick={() => setSelectedId(entry.transactionId)}
                      className="cursor-pointer rounded text-left text-sm font-medium text-foreground underline-offset-4 transition group-hover:underline focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-primary/25 after:absolute after:inset-0 after:z-10 after:content-['']"
                    >
                      {entry.description}
                    </button>
                  </td>
                  <td className="whitespace-nowrap px-4 py-4 text-right font-medium tabular-nums text-success-text">
                    <span aria-hidden="true">+</span>
                    {formatNaira(entry.amount)}
                  </td>
                  <td className="whitespace-nowrap px-4 py-4">
                    <span className="inline-flex items-center rounded-full border border-border bg-surface-muted px-2.5 py-1 text-[11px] font-medium text-muted">
                      {getSaleTypeLabel(entry.saleType)}
                    </span>
                  </td>
                </tr>
              ))}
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
