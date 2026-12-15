"use client";

import type { TransactionHistoryItem } from "@/app/businesses/actions";
import { BookDescriptionButton, BookTable } from "@/components/books/book-table";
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
  return (
    <BookTable
      transactions={transactions}
      initialSelectedTransactionId={initialSelectedTransactionId}
      caption="Sales transactions with sale type and amount"
      header={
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
      }
    >
      {(openDetails) =>
        entries.map((entry) => (
          <tr
            key={entry.id}
            className="group relative transition hover:bg-surface-muted focus-within:bg-surface-muted"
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
        ))
      }
    </BookTable>
  );
}
