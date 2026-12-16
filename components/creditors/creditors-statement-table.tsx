"use client";

import { useMemo } from "react";

import type { TransactionHistoryItem } from "@/app/businesses/actions";
import { BookDescriptionButton, BookTable } from "@/components/books/book-table";
import { formatDate, formatNaira } from "@/libs/format";
import {
  getCreditorEntryKindLabel,
  type CreditorAccountView,
} from "@/libs/creditors";

type CreditorsStatementTableProps = {
  view: CreditorAccountView;
  transactions: TransactionHistoryItem[];
  initialSelectedTransactionId?: string | null;
  showOpeningBalance: boolean;
};

const OPENING_ROW_KEY = "opening-balance";

export function CreditorsStatementTable({
  view,
  transactions,
  initialSelectedTransactionId = null,
  showOpeningBalance,
}: CreditorsStatementTableProps) {
  const byId = useMemo(
    () => new Map(view.entries.map((entry) => [entry.id, entry])),
    [view.entries],
  );
  const rowKeys = useMemo(
    () => [
      ...(showOpeningBalance ? [OPENING_ROW_KEY] : []),
      ...view.entries.map((entry) => entry.id),
    ],
    [showOpeningBalance, view.entries],
  );

  return (
    <BookTable
      transactions={transactions}
      initialSelectedTransactionId={initialSelectedTransactionId}
      caption={`${view.account.name} accounts payable statement`}
      columnCount={6}
      rowKeys={rowKeys}
      estimateSize={57}
      renderRow={(rowKey, openDetails, ref) => {
        if (rowKey === OPENING_ROW_KEY) {
          return (
            <tr
              ref={ref}
              className="border-b border-border bg-surface-muted/60"
            >
              <td className="whitespace-nowrap px-4 py-3 text-muted">
                Opening balance
              </td>
              <td className="px-4 py-3 text-muted">Before selected period</td>
              <td className="px-4 py-3 text-muted">—</td>
              <td className="px-4 py-3" aria-hidden="true" />
              <td className="px-4 py-3" aria-hidden="true" />
              <td className="whitespace-nowrap px-4 py-3 text-right font-medium tabular-nums">
                {formatNaira(view.openingBalance)}
              </td>
            </tr>
          );
        }

        const entry = byId.get(rowKey);
        if (!entry) return null;

        return (
          <tr
            ref={ref}
            className="group relative border-b border-border transition hover:bg-surface-muted focus-within:bg-surface-muted"
          >
            <td className="whitespace-nowrap px-4 py-3 text-muted">
              {formatDate(entry.transactionDate)}
            </td>
            <td className="px-4 py-3">
              <BookDescriptionButton
                description={entry.description}
                onOpen={() => openDetails(entry.transactionId)}
              />
            </td>
            <td className="whitespace-nowrap px-4 py-3">
              <span className="inline-flex items-center rounded-full border border-border bg-surface-muted px-2.5 py-1 text-[11px] font-medium text-muted">
                {getCreditorEntryKindLabel(entry.kind)}
              </span>
            </td>
            <td className="whitespace-nowrap px-4 py-3 text-right font-medium tabular-nums">
              {entry.debit > 0 ? formatNaira(entry.debit) : "—"}
            </td>
            <td className="whitespace-nowrap px-4 py-3 text-right font-medium tabular-nums">
              {entry.credit > 0 ? formatNaira(entry.credit) : "—"}
            </td>
            <td className="whitespace-nowrap px-4 py-3 text-right font-medium tabular-nums">
              {formatNaira(entry.runningBalance)}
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
            Type
          </th>
          <th scope="col" className="px-4 py-3 text-right font-medium">
            Debit
          </th>
          <th scope="col" className="px-4 py-3 text-right font-medium">
            Credit
          </th>
          <th scope="col" className="px-4 py-3 text-right font-medium">
            Balance
          </th>
        </tr>
      }
    />
  );
}
