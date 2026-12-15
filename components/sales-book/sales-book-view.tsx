import { ArrowLeft } from "lucide-react";
import Link from "next/link";

import { getBusinessTransactions, getSalesBook } from "@/app/businesses/actions";
import { fieldClass } from "@/components/auth/field-styles";
import {
  filterSalesBookEntries,
  getSalesBookTotals,
  type SalesBookFilters,
} from "@/libs/sales-book";
import { formatDateInput, formatNaira } from "@/libs/format";

import { SalesBookTable } from "./sales-book-table";

type SalesBookViewProps = {
  params: Promise<{ businessId: string }>;
  filters: SalesBookFilters;
  selectedTransactionId: string | null;
};

type SummaryCardProps = {
  label: string;
  value: number;
  hint: string;
  tone?: "default" | "received";
  format?: "naira" | "count";
};

function SummaryCard({
  label,
  value,
  hint,
  tone = "default",
  format = "naira",
}: SummaryCardProps) {
  const valueClass =
    tone === "received" ? "text-success-text" : "text-foreground";

  return (
    <div className="rounded-xl border border-border bg-surface px-4 py-4">
      <dt className="text-[11px] font-medium uppercase tracking-[0.14em] text-subtle">
        {label}
      </dt>
      <dd
        className={`mt-2 font-display text-[1.45rem] leading-none tracking-[-0.01em] tabular-nums ${valueClass}`}
      >
        {format === "count" ? value : formatNaira(value)}
      </dd>
      <p className="mt-2 text-[11px] text-subtle">{hint}</p>
    </div>
  );
}

function getPeriodLabel(filters: SalesBookFilters) {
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

export async function SalesBookView({
  params,
  filters,
  selectedTransactionId,
}: SalesBookViewProps) {
  const { businessId } = await params;
  const [salesBook, { transactions }] = await Promise.all([
    getSalesBook(businessId),
    getBusinessTransactions(businessId),
  ]);
  const filteredEntries = filterSalesBookEntries(salesBook.entries, filters);
  const totals = getSalesBookTotals(filteredEntries);
  const hasActiveFilters =
    filters.from !== null ||
    filters.to !== null ||
    filters.saleType !== "all";
  const clearHref = `/businesses/${businessId}/sales-book`;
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
            Sales activity
          </p>
          <h1 className="mt-3 font-display text-[clamp(2.1rem,5vw,3.1rem)] leading-[1.05] tracking-[-0.02em]">
            Sales book
          </h1>
          <p className="mt-3 max-w-xl text-[15px] leading-6 text-muted">
            Sales recorded for {salesBook.business.name}, split into cash and
            credit. Sales returns are not included.
          </p>
        </div>
      </section>

      <form
        method="get"
        action={`/businesses/${businessId}/sales-book`}
        className="mt-8 grid gap-4 rounded-xl border border-border bg-surface p-4 sm:grid-cols-2 lg:grid-cols-4"
      >
        <div>
          <label
            htmlFor="sales-book-from"
            className="block text-xs font-medium uppercase tracking-[0.12em] text-subtle"
          >
            From
          </label>
          <input
            id="sales-book-from"
            name="from"
            type="date"
            defaultValue={filters.from ?? ""}
            className={`${fieldClass(false)} mt-1.5`}
          />
        </div>
        <div>
          <label
            htmlFor="sales-book-to"
            className="block text-xs font-medium uppercase tracking-[0.12em] text-subtle"
          >
            To
          </label>
          <input
            id="sales-book-to"
            name="to"
            type="date"
            defaultValue={filters.to ?? ""}
            className={`${fieldClass(false)} mt-1.5`}
          />
        </div>
        <div>
          <label
            htmlFor="sales-book-sale-type"
            className="block text-xs font-medium uppercase tracking-[0.12em] text-subtle"
          >
            Sale type
          </label>
          <select
            id="sales-book-sale-type"
            name="saleType"
            defaultValue={filters.saleType}
            className={`${fieldClass(false)} mt-1.5`}
          >
            <option value="all">Cash and credit</option>
            <option value="cash">Cash</option>
            <option value="credit">Credit</option>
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

      <section aria-labelledby="sales-book-summary-heading" className="mt-8">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <h2
            id="sales-book-summary-heading"
            className="font-display text-[1.35rem] leading-tight tracking-[-0.01em]"
          >
            Summary
          </h2>
          <p className="text-sm text-muted">Selected period: {periodLabel}</p>
        </div>
        <dl className="mt-4 grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
          <SummaryCard
            label="Total sales"
            value={totals.totalSales}
            hint={periodLabel}
            tone="received"
          />
          <SummaryCard
            label="Cash sales"
            value={totals.cashSales}
            hint={periodLabel}
          />
          <SummaryCard
            label="Credit sales"
            value={totals.creditSales}
            hint={periodLabel}
          />
          <SummaryCard
            label="Sales entries"
            value={filteredEntries.length}
            hint="Count"
            format="count"
          />
        </dl>
      </section>

      <section aria-labelledby="sales-book-transactions-heading" className="mt-10">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <h2
            id="sales-book-transactions-heading"
            className="font-display text-[1.35rem] leading-tight tracking-[-0.01em]"
          >
            Sales
          </h2>
          <p className="text-sm text-muted">
            {hasActiveFilters
              ? `${filteredEntries.length} of ${salesBook.entries.length}`
              : `${salesBook.entries.length}`}{" "}
            {salesBook.entries.length === 1 ? "sale" : "sales"}
          </p>
        </div>

        {salesBook.entries.length === 0 ? (
          <div className="mt-4 rounded-xl border border-dashed border-border-strong bg-surface-muted px-6 py-10">
            <h3 className="font-display text-[1.35rem] leading-tight tracking-[-0.01em]">
              No sales yet
            </h3>
            <p className="mt-2 max-w-md text-sm leading-6 text-muted">
              Record a sale to start building your sales book.
            </p>
          </div>
        ) : filteredEntries.length === 0 ? (
          <div className="mt-4 rounded-xl border border-dashed border-border-strong bg-surface-muted px-6 py-10">
            <h3 className="font-display text-[1.35rem] leading-tight tracking-[-0.01em]">
              No matching sales
            </h3>
            <p className="mt-2 max-w-md text-sm leading-6 text-muted">
              Try another date range or sale type.
            </p>
            <Link
              href={clearHref}
              className="mt-4 inline-flex items-center justify-center rounded-lg border border-border bg-surface px-4 py-2.5 text-sm font-medium text-foreground transition hover:bg-surface-muted focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-primary/25"
            >
              Clear filters
            </Link>
          </div>
        ) : (
          <SalesBookTable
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
