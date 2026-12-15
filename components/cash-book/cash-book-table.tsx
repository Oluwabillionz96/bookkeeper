"use client";

import { useMemo } from "react";

import type { TransactionHistoryItem } from "@/app/businesses/actions";
import { BookDescriptionButton, BookTable } from "@/components/books/book-table";
import { CustomerCell } from "@/components/books/customer-cell";
import { formatDate, formatNaira } from "@/libs/format";
import type { CashBookEntry } from "@/libs/cash-book";

type CashBookTableProps = {
  entries: CashBookEntry[];
  transactions: TransactionHistoryItem[];
  initialSelectedTransactionId?: string | null;
};

export function CashBookTable({
  entries,
  transactions,
  initialSelectedTransactionId = null,
}: CashBookTableProps) {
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
      caption="Cash and bank transactions with customer and running balances"
      columnCount={7}
      rowKeys={rowKeys}
      estimateSize={69}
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
            <td className="px-4 py-4">
              <span className="inline-flex items-center rounded-full border border-border bg-surface-muted px-2.5 py-1 text-[11px] font-medium capitalize text-muted">
                {entry.paymentAccount}
              </span>
            </td>
            <td className="whitespace-nowrap px-4 py-4 text-right font-medium tabular-nums text-success-text">
              {entry.moneyReceived > 0 ? (
                <>
                  <span aria-hidden="true">+</span>
                  {formatNaira(entry.moneyReceived)}
                </>
              ) : (
                <span className="text-subtle">—</span>
              )}
            </td>
            <td className="whitespace-nowrap px-4 py-4 text-right font-medium tabular-nums text-error">
              {entry.moneyPaid > 0 ? (
                <>
                  <span aria-hidden="true">−</span>
                  {formatNaira(entry.moneyPaid)}
                </>
              ) : (
                <span className="text-subtle">—</span>
              )}
            </td>
            <td className="whitespace-nowrap px-4 py-4 text-right">
              <span className="block font-medium tabular-nums text-foreground">
                {formatNaira(entry.runningBalance)}
              </span>
              <span className="mt-0.5 block text-[11px] text-subtle">
                {entry.paymentAccount === "cash" ? "Cash balance" : "Bank balance"}
              </span>
            </td>
          </tr>
        );
      }}
      header={
        <tr>
          <th scope="col" className="px-4 py-3 font-medium">Date</th>
          <th scope="col" className="px-4 py-3 font-medium">Description</th>
          <th scope="col" className="px-4 py-3 font-medium">Customer</th>
          <th scope="col" className="px-4 py-3 font-medium">Account</th>
          <th scope="col" className="px-4 py-3 text-right font-medium text-success-text">Money received</th>
          <th scope="col" className="px-4 py-3 text-right font-medium text-error">Money paid</th>
          <th scope="col" className="px-4 py-3 text-right font-medium">Running balance</th>
        </tr>
      }
    />
  );
}
