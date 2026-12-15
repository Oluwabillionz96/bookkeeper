"use client";

import { useMemo } from "react";

import type { TransactionHistoryItem } from "@/app/businesses/actions";
import { BookDescriptionButton, BookTable } from "@/components/books/book-table";
import { CustomerCell } from "@/components/books/customer-cell";
import { formatDate, formatNaira } from "@/libs/format";
import type { SalesBookEntry } from "@/libs/sales-book";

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
  const byId = useMemo(
    () => new Map(entries.map((entry) => [entry.id, entry])),
    [entries],
  );
  const rowKeys = useMemo(() => entries.map((entry) => entry.id), [entries]);
  const customerNameByTransactionId = useMemo(
    () => new Map(transactions.map((transaction) => [transaction.id, transaction.customerName])),
    [transactions],
  );

  return (
    <BookTable
      transactions={transactions}
      initialSelectedTransactionId={initialSelectedTransactionId}
      caption="Sales transactions with customer, sale type, and amount"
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
            <CustomerCell
              customerName={customerNameByTransactionId.get(entry.transactionId)}
            />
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
        );
      }}
      header={
        <tr>
          <th scope="col" className="px-4 py-3 font-medium">
            Date
          </th>
          <th scope="col" className="px-4 py-3 font-medium">
            Description
          </th>
          <th scope="col" className="px-4 py-3 font-medium">
            Customer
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
      }
    />
  );
}
