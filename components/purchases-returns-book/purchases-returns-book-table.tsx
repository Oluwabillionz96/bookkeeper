"use client";

import { useMemo } from "react";

import type { TransactionHistoryItem } from "@/app/businesses/actions";
import { BookDescriptionButton, BookTable } from "@/components/books/book-table";
import { SupplierCell } from "@/components/books/supplier-cell";
import { formatDate, formatNaira } from "@/libs/format";
import type { PurchasesReturnsBookEntry } from "@/libs/purchases-returns-book";

type PurchasesReturnsBookTableProps = {
  entries: PurchasesReturnsBookEntry[];
  transactions: TransactionHistoryItem[];
  initialSelectedTransactionId?: string | null;
};

function getReturnTypeLabel(returnType: PurchasesReturnsBookEntry["returnType"]) {
  if (returnType === "cash") return "Cash refund";
  if (returnType === "bank") return "Bank refund";
  return "Supplier credit";
}

export function PurchasesReturnsBookTable({
  entries,
  transactions,
  initialSelectedTransactionId = null,
}: PurchasesReturnsBookTableProps) {
  const byId = useMemo(
    () => new Map(entries.map((entry) => [entry.id, entry])),
    [entries],
  );
  const rowKeys = useMemo(() => entries.map((entry) => entry.id), [entries]);
  const supplierNameByTransactionId = useMemo(
    () =>
      new Map(
        transactions.map((transaction) => [
          transaction.id,
          transaction.supplierName,
        ]),
      ),
    [transactions],
  );

  return (
    <BookTable
      transactions={transactions}
      initialSelectedTransactionId={initialSelectedTransactionId}
      caption="Purchase return transactions with supplier, return type, and amount"
      columnCount={5}
      rowKeys={rowKeys}
      estimateSize={57}
      renderRow={(rowKey, openDetails, ref) => {
        const entry = byId.get(rowKey);
        if (!entry) return null;
        return (
          <tr
            ref={ref}
            className="group relative border-b border-border transition hover:bg-surface-muted focus-within:bg-surface-muted"
          >
            <td className="whitespace-nowrap px-4 py-4 text-muted">
              {formatDate(entry.transactionDate)}
            </td>
            <td className="px-4 py-4">
              <BookDescriptionButton
                description={entry.description}
                onOpen={() => openDetails(entry.transactionId)}
              />
            </td>
            <SupplierCell
              supplierName={supplierNameByTransactionId.get(
                entry.transactionId,
              )}
            />
            <td className="whitespace-nowrap px-4 py-4 text-right font-medium tabular-nums">
              {formatNaira(entry.amount)}
            </td>
            <td className="whitespace-nowrap px-4 py-4">
              <span className="inline-flex items-center rounded-full border border-border bg-surface-muted px-2.5 py-1 text-[11px] font-medium text-muted">
                {getReturnTypeLabel(entry.returnType)}
              </span>
            </td>
          </tr>
        );
      }}
      header={
        <tr>
          <th scope="col" className="px-4 py-3 font-medium">Date</th>
          <th scope="col" className="px-4 py-3 font-medium">Description</th>
          <th scope="col" className="px-4 py-3 font-medium">Supplier</th>
          <th scope="col" className="px-4 py-3 text-right font-medium">Return amount</th>
          <th scope="col" className="px-4 py-3 font-medium">Return type</th>
        </tr>
      }
    />
  );
}
