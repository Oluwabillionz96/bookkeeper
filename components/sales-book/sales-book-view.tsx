import { getBusinessTransactions, getSalesBook } from "@/app/businesses/actions";
import { fieldClass } from "@/components/auth/field-styles";
import { BookBackLink } from "@/components/books/book-back-link";
import { BookDateFilterFields } from "@/components/books/book-date-filter-fields";
import { BookEmptyState } from "@/components/books/book-empty-state";
import { BookFilterActions } from "@/components/books/book-filter-actions";
import { BookNav } from "@/components/books/book-nav";
import { BookSectionHeader } from "@/components/books/book-section-header";
import { SummaryCard } from "@/components/books/summary-card";
import { formatDateRangeLabel } from "@/libs/format";
import {
  filterSalesBookEntries,
  getSalesBookTotals,
  type SalesBookFilters,
} from "@/libs/sales-book";

import { SalesBookTable } from "./sales-book-table";

type SalesBookViewProps = {
  params: Promise<{ businessId: string }>;
  filters: SalesBookFilters;
  selectedTransactionId: string | null;
};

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
  const periodLabel = formatDateRangeLabel(filters);
  const transactionIsInView =
    selectedTransactionId !== null &&
    filteredEntries.some(
      (entry) => entry.transactionId === selectedTransactionId,
    );
  const entryCount = hasActiveFilters
    ? `${filteredEntries.length} of ${salesBook.entries.length}`
    : `${salesBook.entries.length}`;

  return (
    <div className="mx-auto flex w-full max-w-5xl flex-1 flex-col py-10 sm:py-14">
      <BookBackLink businessId={businessId} />
      {transactions.length > 0 ? (
        <BookNav businessId={businessId} activeBookId="sales-book" />
      ) : null}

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
        <BookDateFilterFields idPrefix="sales-book" filters={filters} />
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
        <BookFilterActions
          clearHref={clearHref}
          hasActiveFilters={hasActiveFilters}
        />
      </form>

      <section aria-labelledby="sales-book-summary-heading" className="mt-8">
        <BookSectionHeader
          headingId="sales-book-summary-heading"
          title="Summary"
          meta={`Selected period: ${periodLabel}`}
        />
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
        <BookSectionHeader
          headingId="sales-book-transactions-heading"
          title="Sales"
          meta={`${entryCount} ${salesBook.entries.length === 1 ? "sale" : "sales"}`}
        />

        {salesBook.entries.length === 0 ? (
          <BookEmptyState
            title="No sales yet"
            message="Record a sale to start building your sales book."
          />
        ) : filteredEntries.length === 0 ? (
          <BookEmptyState
            title="No matching sales"
            message="Try another date range or sale type."
            clearHref={clearHref}
          />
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
