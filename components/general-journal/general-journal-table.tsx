"use client";

import { useMemo } from "react";

import type { TransactionHistoryItem } from "@/app/businesses/actions";
import { BookDescriptionButton, BookTable } from "@/components/books/book-table";
import { CustomerCell } from "@/components/books/customer-cell";
import { formatDate, formatNaira } from "@/libs/format";
import type { GeneralJournalEntry } from "@/libs/general-journal";
import { getTransactionTypeLabel } from "@/libs/transaction-display";

type GeneralJournalTableProps = {
  entries: GeneralJournalEntry[];
  transactions: TransactionHistoryItem[];
  initialSelectedTransactionId?: string | null;
};

type JournalRow =
  | { kind: "entry"; key: string; entry: GeneralJournalEntry }
  | { kind: "line"; key: string; entry: GeneralJournalEntry; line: GeneralJournalEntry["lines"][number] };

export function GeneralJournalTable({
  entries,
  transactions,
  initialSelectedTransactionId = null,
}: GeneralJournalTableProps) {
  const rows = useMemo<JournalRow[]>(() => {
    const flat: JournalRow[] = [];
    for (const entry of entries) {
      flat.push({ kind: "entry", key: `entry:${entry.journalEntryId}`, entry });
      for (const line of entry.lines) {
        flat.push({ kind: "line", key: `line:${line.id}`, entry, line });
      }
    }
    return flat;
  }, [entries]);

  const byKey = useMemo(
    () => new Map(rows.map((row) => [row.key, row])),
    [rows],
  );
  const rowKeys = useMemo(() => rows.map((row) => row.key), [rows]);
  const customerNameByTransactionId = useMemo(
    () => new Map(transactions.map((transaction) => [transaction.id, transaction.customerName])),
    [transactions],
  );

  const estimateSize = useMemo(
    () =>
      (index: number) =>
        rows[index]?.kind === "entry" ? 66 : 45,
    [rows],
  );

  return (
    <BookTable
      transactions={transactions}
      initialSelectedTransactionId={initialSelectedTransactionId}
      caption="Journal entries with customer, debit, and credit account lines"
      columnCount={6}
      rowKeys={rowKeys}
      estimateSize={estimateSize}
      renderRow={(rowKey, openDetails, ref) => {
        const row = byKey.get(rowKey);
        if (!row) return null;

        if (row.kind === "entry") {
          const entry = row.entry;
          return (
            <tr
              ref={ref}
              className="group relative border-b border-border bg-surface-muted/60 hover:bg-surface-muted focus-within:bg-surface-muted"
            >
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
              <CustomerCell
                customerName={customerNameByTransactionId.get(
                  entry.transactionId,
                )}
                className="whitespace-nowrap px-4 py-3"
              />
            </tr>
          );
        }

        const { line } = row;
        return (
          <tr
            ref={ref}
            className="border-b border-border transition hover:bg-surface-muted"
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
            <td className="px-4 py-3" aria-hidden="true" />
          </tr>
        );
      }}
      header={
        <tr>
          <th scope="col" className="px-4 py-3 font-medium">Date</th>
          <th scope="col" className="px-4 py-3 font-medium">Description</th>
          <th scope="col" className="px-4 py-3 font-medium">Account</th>
          <th scope="col" className="px-4 py-3 text-right font-medium">Debit</th>
          <th scope="col" className="px-4 py-3 text-right font-medium">Credit</th>
          <th scope="col" className="px-4 py-3 font-medium">Customer</th>
        </tr>
      }
    />
  );
}
