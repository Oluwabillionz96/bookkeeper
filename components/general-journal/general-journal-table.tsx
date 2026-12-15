"use client";

import { Fragment } from "react";

import type { TransactionHistoryItem } from "@/app/businesses/actions";
import { BookDescriptionButton, BookTable } from "@/components/books/book-table";
import { formatDate, formatNaira } from "@/libs/format";
import type { GeneralJournalEntry } from "@/libs/general-journal";
import { getTransactionTypeLabel } from "@/libs/transaction-display";

type GeneralJournalTableProps = {
  entries: GeneralJournalEntry[];
  transactions: TransactionHistoryItem[];
  initialSelectedTransactionId?: string | null;
};

export function GeneralJournalTable({
  entries,
  transactions,
  initialSelectedTransactionId = null,
}: GeneralJournalTableProps) {
  return (
    <BookTable
      transactions={transactions}
      initialSelectedTransactionId={initialSelectedTransactionId}
      caption="Journal entries with debit and credit account lines"
      header={
        <tr>
          <th scope="col" className="px-4 py-3 font-medium">
            Date
          </th>
          <th scope="col" className="px-4 py-3 font-medium">
            Description
          </th>
          <th scope="col" className="px-4 py-3 font-medium">
            Account
          </th>
          <th scope="col" className="px-4 py-3 text-right font-medium">
            Debit
          </th>
          <th scope="col" className="px-4 py-3 text-right font-medium">
            Credit
          </th>
        </tr>
      }
    >
      {(openDetails) =>
        entries.map((entry, entryIndex) => (
          <Fragment key={entry.journalEntryId}>
            <tr className="group relative bg-surface-muted/60 hover:bg-surface-muted focus-within:bg-surface-muted">
              <td className="whitespace-nowrap px-4 py-3 text-muted">
                {formatDate(entry.transactionDate)}
              </td>
              <td className="px-4 py-3">
                <span className="flex flex-col gap-1">
                  <BookDescriptionButton
                    description={entry.description}
                    onOpen={() => openDetails(entry.transactionId)}
                  />
                  <span className="inline-flex w-fit items-center rounded-full border border-border bg-surface px-2.5 py-1 text-[11px] font-medium text-muted">
                    {getTransactionTypeLabel(entry.transactionType)}
                  </span>
                </span>
              </td>
              <td className="px-4 py-3" aria-hidden="true" />
              <td className="px-4 py-3" aria-hidden="true" />
              <td className="px-4 py-3" aria-hidden="true" />
            </tr>
            {entry.lines.map((line) => (
              <tr
                key={line.id}
                className={
                  entryIndex === entries.length - 1
                    ? "transition last:border-b-0 hover:bg-surface-muted"
                    : "transition hover:bg-surface-muted"
                }
              >
                <td className="px-4 py-3" aria-hidden="true" />
                <td className="px-4 py-3" aria-hidden="true" />
                <td className="px-4 py-3">{line.accountName}</td>
                <td className="whitespace-nowrap px-4 py-3 text-right font-medium tabular-nums">
                  {line.debit > 0 ? formatNaira(line.debit) : "—"}
                </td>
                <td className="whitespace-nowrap px-4 py-3 text-right font-medium tabular-nums">
                  {line.credit > 0 ? formatNaira(line.credit) : "—"}
                </td>
              </tr>
            ))}
          </Fragment>
        ))
      }
    </BookTable>
  );
}
