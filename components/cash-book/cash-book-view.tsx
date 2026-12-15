import { ArrowLeft } from "lucide-react";
import Link from "next/link";

import { getBusinessTransactions, getCashBook } from "@/app/businesses/actions";
import { fieldClass } from "@/components/auth/field-styles";
import {
  filterCashBookEntries,
  getCashBookTotals,
  type CashBookFilters,
} from "@/libs/cash-book";
import { formatDateInput, formatNaira } from "@/libs/format";

import { CashBookTable } from "./cash-book-table";

type CashBookViewProps = {
  params: Promise<{ businessId: string }>;
  filters: CashBookFilters;
  selectedTransactionId: string | null;
};

type SummaryCardProps = {
  label: string;
  value: number;
  hint: string;
  tone?: "default" | "received" | "paid";
};

function SummaryCard({
  label,
  value,
  hint,
  tone = "default",
}: SummaryCardProps) {
  const valueClass =
    tone === "received"
      ? "text-success-text"
      : tone === "paid"
        ? "text-error"
        : "text-foreground";

  return (
    <div className="rounded-xl border border-border bg-surface px-4 py-4">
      <dt className="text-[11px] font-medium uppercase tracking-[0.14em] text-subtle">
        {label}
      </dt>
      <dd
        className={`mt-2 font-display text-[1.45rem] leading-none tracking-[-0.01em] tabular-nums ${valueClass}`}
      >
        {formatNaira(value)}
      </dd>
      <p className="mt-2 text-[11px] text-subtle">{hint}</p>
    </div>
  );
}

function getPeriodLabel(filters: CashBookFilters) {
  if (filters.from && filters.to) {
    return `${formatDateInput(filters.from)} – ${formatDateInput(filters.to)}`;
  }

  if (filters.from) {
    return `From ${formatDateInput(filters.from)}`;
  }

  if (filters.to) {
    return `Through ${formatDateInput(filters.to)}`;
  }

  return "All dates";
}

export async function CashBookView({
  params,
  filters,
  selectedTransactionId,
}: CashBookViewProps) {
  const { businessId } = await params;
  const [cashBook, { transactions }] = await Promise.all([
    getCashBook(businessId),
    getBusinessTransactions(businessId),
  ]);
  const filteredEntries = filterCashBookEntries(cashBook.entries, filters);
  const totals = getCashBookTotals(filteredEntries);
  const hasActiveFilters =
    filters.from !== null ||
    filters.to !== null ||
    filters.account !== "all" ||
    filters.money !== "all";
  const clearHref = `/businesses/${businessId}/cash-book`;
  const periodLabel = getPeriodLabel(filters);
  const transactionIsInView =
    selectedTransactionId !== null &&
    filteredEntries.some(
      (entry) => entry.transactionId === selectedTransactionId,
    );

  return (
    <div className="mx-auto flex w-full max-w-5xl flex-1 flex-col py-10 sm:py-14">
      <Link
        href={`/businesses/${businessId}`}
        className="inline-flex w-fit items-center gap-1.5 rounded-md text-sm font-medium text-muted transition hover:text-foreground focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-primary/25"
      >
        <ArrowLeft className="h-4 w-4" aria-hidden="true" />
        Back to dashboard
      </Link>

      <section className="mt-6 flex flex-col gap-6 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <p className="text-[12px] font-medium uppercase tracking-[0.16em] text-eyebrow">
            Money movement
          </p>
          <h1 className="mt-3 font-display text-[clamp(2.1rem,5vw,3.1rem)] leading-[1.05] tracking-[-0.02em]">
            Cash book
          </h1>
          <p className="mt-3 max-w-xl text-[15px] leading-6 text-muted">
            Money received, money paid, and the running balance for {cashBook.business.name}.
          </p>
        </div>
      </section>

      <form
        method="get"
        action={`/businesses/${businessId}/cash-book`}
        className="mt-8 grid gap-4 rounded-xl border border-border bg-surface p-4 sm:grid-cols-2 lg:grid-cols-5"
      >
        <div>
          <label
            htmlFor="cash-book-from"
            className="block text-xs font-medium uppercase tracking-[0.12em] text-subtle"
          >
            From
          </label>
          <input
            id="cash-book-from"
            name="from"
            type="date"
            defaultValue={filters.from ?? ""}
            className={`${fieldClass(false)} mt-1.5`}
          />
        </div>
        <div>
          <label
            htmlFor="cash-book-to"
            className="block text-xs font-medium uppercase tracking-[0.12em] text-subtle"
          >
            To
          </label>
          <input
            id="cash-book-to"
            name="to"
            type="date"
            defaultValue={filters.to ?? ""}
            className={`${fieldClass(false)} mt-1.5`}
          />
        </div>
        <div>
          <label
            htmlFor="cash-book-account"
            className="block text-xs font-medium uppercase tracking-[0.12em] text-subtle"
          >
            Account
          </label>
          <select
            id="cash-book-account"
            name="account"
            defaultValue={filters.account}
            className={`${fieldClass(false)} mt-1.5`}
          >
            <option value="all">Cash and bank</option>
            <option value="cash">Cash</option>
            <option value="bank">Bank</option>
          </select>
        </div>
        <div>
          <label
            htmlFor="cash-book-money"
            className="block text-xs font-medium uppercase tracking-[0.12em] text-subtle"
          >
            Money
          </label>
          <select
            id="cash-book-money"
            name="money"
            defaultValue={filters.money}
            className={`${fieldClass(false)} mt-1.5`}
          >
            <option value="all">Received and paid</option>
            <option value="received">Money received</option>
            <option value="paid">Money paid</option>
          </select>
        </div>
        <div className="flex items-end gap-2">
          <button
            type="submit"
            className="inline-flex h-[46px] w-full items-center justify-center rounded-lg bg-primary px-4 text-sm font-medium text-primary-foreground transition hover:bg-primary-hover focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-primary/25"
          >
            Apply filters
          </button>
          {hasActiveFilters ? (
            <Link
              href={clearHref}
              className="inline-flex h-[46px] shrink-0 items-center justify-center rounded-lg border border-border bg-surface px-3 text-sm font-medium text-foreground transition hover:bg-surface-muted focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-primary/25"
            >
              Clear
            </Link>
          ) : null}
        </div>
      </form>

      <section aria-labelledby="cash-book-summary-heading" className="mt-8">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <h2
            id="cash-book-summary-heading"
            className="font-display text-[1.35rem] leading-tight tracking-[-0.01em]"
          >
            Summary
          </h2>
          <p className="text-sm text-muted">Selected period: {periodLabel}</p>
        </div>
        <dl className="mt-4 grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
          <SummaryCard
            label="Cash balance"
            value={cashBook.closingBalance.cash}
            hint="Current"
          />
          <SummaryCard
            label="Bank balance"
            value={cashBook.closingBalance.bank}
            hint="Current"
          />
          <SummaryCard
            label="Money received"
            value={totals.moneyReceived}
            hint={periodLabel}
            tone="received"
          />
          <SummaryCard
            label="Money paid"
            value={totals.moneyPaid}
            hint={periodLabel}
            tone="paid"
          />
        </dl>
      </section>

      <section aria-labelledby="cash-book-transactions-heading" className="mt-10">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <h2
            id="cash-book-transactions-heading"
            className="font-display text-[1.35rem] leading-tight tracking-[-0.01em]"
          >
            Transactions
          </h2>
          <p className="text-sm text-muted">
            {hasActiveFilters
              ? `${filteredEntries.length} of ${cashBook.entries.length}`
              : `${cashBook.entries.length}`}{" "}
            {cashBook.entries.length === 1 ? "transaction" : "transactions"}
          </p>
        </div>

        {cashBook.entries.length === 0 ? (
          <div className="mt-4 rounded-xl border border-dashed border-border-strong bg-surface-muted px-6 py-10">
            <h3 className="font-display text-[1.35rem] leading-tight tracking-[-0.01em]">
              No cash or bank activity yet
            </h3>
            <p className="mt-2 max-w-md text-sm leading-6 text-muted">
              Record a transaction paid with cash or bank to start building your
              cash book.
            </p>
          </div>
        ) : filteredEntries.length === 0 ? (
          <div className="mt-4 rounded-xl border border-dashed border-border-strong bg-surface-muted px-6 py-10">
            <h3 className="font-display text-[1.35rem] leading-tight tracking-[-0.01em]">
              No matching transactions
            </h3>
            <p className="mt-2 max-w-md text-sm leading-6 text-muted">
              Try another date range, account, or money option.
            </p>
            <Link
              href={clearHref}
              className="mt-4 inline-flex items-center justify-center rounded-lg border border-border bg-surface px-4 py-2.5 text-sm font-medium text-foreground transition hover:bg-surface-muted focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-primary/25"
            >
              Clear filters
            </Link>
          </div>
        ) : (
          <CashBookTable
            entries={filteredEntries}
            transactions={transactions}
            initialSelectedTransactionId={
              transactionIsInView ? selectedTransactionId : null
            }
          />
        )}
      </section>
    </div>
  );
}
