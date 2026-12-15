"use client";

import { ChevronDown } from "lucide-react";
import { useId, useMemo, useState } from "react";

import type { TransactionHistoryItem } from "@/app/businesses/actions";
import { BookDescriptionButton, BookTable } from "@/components/books/book-table";
import { CustomerCell } from "@/components/books/customer-cell";
import { formatDate, formatNaira } from "@/libs/format";
import type { GeneralLedgerAccountView } from "@/libs/general-ledger";

type GeneralLedgerTableProps = {
  views: GeneralLedgerAccountView[];
  transactions: TransactionHistoryItem[];
  initialSelectedTransactionId?: string | null;
  showOpeningBalance: boolean;
};

const OPENING_ROW_KEY = "opening-balance";

function formatType(type: GeneralLedgerAccountView["account"]["type"]) {
  return type.charAt(0).toUpperCase() + type.slice(1);
}

function AccountSection({
  view,
  transactions,
  initialSelectedTransactionId,
  showOpeningBalance,
}: {
  view: GeneralLedgerAccountView;
  transactions: TransactionHistoryItem[];
  initialSelectedTransactionId: string | null;
  showOpeningBalance: boolean;
}) {
  const headingId = useId();
  const [expanded, setExpanded] = useState(false);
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
  const customerNameByTransactionId = useMemo(
    () => new Map(transactions.map((transaction) => [transaction.id, transaction.customerName])),
    [transactions],
  );
  const { account } = view;
  const hasTableRows = rowKeys.length > 0;

  return (
    <section aria-labelledby={headingId} className="mt-6 first:mt-0">
      <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-border bg-surface px-4 py-4">
        <div className="min-w-0">
          <h3 id={headingId} className="font-display text-[1.15rem] leading-tight tracking-[-0.01em]">
            {account.code} · {account.name}
            <span className="ml-2 inline-flex items-center rounded-full border border-border bg-surface-muted px-2.5 py-1 align-middle text-[11px] font-medium capitalize text-muted">
              {formatType(account.type)}
            </span>
          </h3>
          <p className="mt-1 text-sm text-muted">
            {view.hasAnyActivity
              ? `Period debits ${formatNaira(view.periodDebits)} · Period credits ${formatNaira(view.periodCredits)}`
              : "No activity yet"}
          </p>
        </div>
        <div className="flex items-center gap-4">
          <div className="text-right">
            <p className="text-[11px] font-medium uppercase tracking-[0.14em] text-subtle">
              Closing balance
            </p>
            <p className="mt-1 font-display text-[1.25rem] leading-none tabular-nums">
              {formatNaira(view.closingBalance)}
            </p>
          </div>
          <button
            type="button"
            aria-expanded={expanded}
            onClick={() => setExpanded((value) => !value)}
            className="inline-flex min-h-11 items-center gap-1.5 rounded-lg border border-border bg-surface px-3 py-2.5 text-sm font-medium text-foreground transition hover:bg-surface-muted focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-primary/25"
          >
            {expanded ? "Hide" : "Show"}
            <ChevronDown
              className={`h-4 w-4 transition ${expanded ? "rotate-180" : ""}`}
              aria-hidden="true"
            />
          </button>
        </div>
      </div>

      {expanded ? (
        hasTableRows ? (
          <BookTable
            transactions={transactions}
            initialSelectedTransactionId={initialSelectedTransactionId}
            caption={`${account.name} ledger entries`}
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
                    <td className="px-4 py-3 text-muted">
                      Before selected period
                    </td>
                    <td className="px-4 py-3" aria-hidden="true" />
                    <td className="px-4 py-3" aria-hidden="true" />
                    <td className="whitespace-nowrap px-4 py-3 text-right font-medium tabular-nums">
                      {formatNaira(view.openingBalance)}
                    </td>
                    <td className="px-4 py-3" aria-hidden="true" />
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
                  <td className="whitespace-nowrap px-4 py-3 text-right font-medium tabular-nums">
                    {entry.debit > 0 ? formatNaira(entry.debit) : "—"}
                  </td>
                  <td className="whitespace-nowrap px-4 py-3 text-right font-medium tabular-nums">
                    {entry.credit > 0 ? formatNaira(entry.credit) : "—"}
                  </td>
                  <td className="whitespace-nowrap px-4 py-3 text-right font-medium tabular-nums">
                    {formatNaira(entry.runningBalance)}
                  </td>
                  <CustomerCell
                    customerName={customerNameByTransactionId.get(
                      entry.transactionId,
                    )}
                    className="whitespace-nowrap px-4 py-3"
                  />
                </tr>
              );
            }}
            header={
              <tr>
                <th scope="col" className="px-4 py-3 font-medium">Date</th>
                <th scope="col" className="px-4 py-3 font-medium">Description</th>
                <th scope="col" className="px-4 py-3 text-right font-medium">Debit</th>
                <th scope="col" className="px-4 py-3 text-right font-medium">Credit</th>
                <th scope="col" className="px-4 py-3 text-right font-medium">Running balance</th>
                <th scope="col" className="px-4 py-3 font-medium">Customer</th>
              </tr>
            }
          />
        ) : (
          <p className="mt-3 rounded-xl border border-dashed border-border-strong bg-surface-muted px-4 py-6 text-sm text-muted">
            No activity in the selected period for {account.name}.
          </p>
        )
      ) : null}

      {expanded && view.entries.length > 0 ? (
        <p className="mt-3 text-sm text-muted">
          Period debits {formatNaira(view.periodDebits)} · Period credits{" "}
          {formatNaira(view.periodCredits)} · Closing balance{" "}
          {formatNaira(view.closingBalance)}
        </p>
      ) : null}
    </section>
  );
}

export function GeneralLedgerTable({
  views,
  transactions,
  initialSelectedTransactionId = null,
  showOpeningBalance,
}: GeneralLedgerTableProps) {
  return (
    <div>
      {views.map((view) => (
        <AccountSection
          key={view.account.id}
          view={view}
          transactions={transactions}
          initialSelectedTransactionId={initialSelectedTransactionId}
          showOpeningBalance={showOpeningBalance}
        />
      ))}
    </div>
  );
}
