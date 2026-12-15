import {
  getBusinessTransactions,
  getPurchasesBook,
} from "@/app/businesses/actions";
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
  filterPurchasesBookEntries,
  getPurchasesBookTotals,
  type PurchasesBookFilters,
} from "@/libs/purchases-book";

import { PurchasesBookTable } from "./purchases-book-table";

type PurchasesBookViewProps = {
  params: Promise<{ businessId: string }>;
  filters: PurchasesBookFilters;
  selectedTransactionId: string | null;
};

export async function PurchasesBookView({
  params,
  filters,
  selectedTransactionId,
}: PurchasesBookViewProps) {
  const { businessId } = await params;
  const [purchasesBook, { transactions }] = await Promise.all([
    getPurchasesBook(businessId),
    getBusinessTransactions(businessId),
  ]);
  const filteredEntries = filterPurchasesBookEntries(
    purchasesBook.entries,
    filters,
  );
  const totals = getPurchasesBookTotals(filteredEntries);
  const hasActiveFilters =
    filters.from !== null ||
    filters.to !== null ||
    filters.purchaseType !== "all";
  const clearHref = `/businesses/${businessId}/purchases-book`;
  const periodLabel = formatDateRangeLabel(filters);
  const transactionIsInView =
    selectedTransactionId !== null &&
    filteredEntries.some(
      (entry) => entry.transactionId === selectedTransactionId,
    );
  const entryCount = hasActiveFilters
    ? `${filteredEntries.length} of ${purchasesBook.entries.length}`
    : `${purchasesBook.entries.length}`;

  return (
    <div className="mx-auto flex w-full max-w-5xl flex-1 flex-col py-10 sm:py-14">
      <BookBackLink businessId={businessId} />
      {transactions.length > 0 ? (
        <BookNav businessId={businessId} activeBookId="purchases-book" />
      ) : null}

      <section className="mt-6 flex flex-col gap-6 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <p className="text-[12px] font-medium uppercase tracking-[0.16em] text-eyebrow">
            Purchase activity
          </p>
          <h1 className="mt-3 font-display text-[clamp(2.1rem,5vw,3.1rem)] leading-[1.05] tracking-[-0.02em]">
            Purchases book
          </h1>
          <p className="mt-3 max-w-xl text-[15px] leading-6 text-muted">
            Purchases recorded for {purchasesBook.business.name}, split into cash
            and credit. Purchase returns are not included.
          </p>
        </div>
      </section>

      <form
        method="get"
        action={`/businesses/${businessId}/purchases-book`}
        className="mt-8 grid gap-4 rounded-xl border border-border bg-surface p-4 sm:grid-cols-2 lg:grid-cols-4"
      >
        <BookDateFilterFields idPrefix="purchases-book" filters={filters} />
        <div>
          <label
            htmlFor="purchases-book-purchase-type"
            className="block text-xs font-medium uppercase tracking-[0.12em] text-subtle"
          >
            Purchase type
          </label>
          <select
            id="purchases-book-purchase-type"
            name="purchaseType"
            defaultValue={filters.purchaseType}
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

      <section aria-labelledby="purchases-book-summary-heading" className="mt-8">
        <BookSectionHeader
          headingId="purchases-book-summary-heading"
          title="Summary"
          meta={`Selected period: ${periodLabel}`}
        />
        <dl className="mt-4 grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
          <SummaryCard
            label="Total purchases"
            value={totals.totalPurchases}
            hint={periodLabel}
            tone="paid"
          />
          <SummaryCard
            label="Cash purchases"
            value={totals.cashPurchases}
            hint={periodLabel}
          />
          <SummaryCard
            label="Credit purchases"
            value={totals.creditPurchases}
            hint={periodLabel}
          />
          <SummaryCard
            label="Purchase entries"
            value={filteredEntries.length}
            hint="Count"
            format="count"
          />
        </dl>
      </section>

      <section aria-labelledby="purchases-book-transactions-heading" className="mt-10">
        <BookSectionHeader
          headingId="purchases-book-transactions-heading"
          title="Purchases"
          meta={`${entryCount} ${
            purchasesBook.entries.length === 1 ? "purchase" : "purchases"
          }`}
        />

        {purchasesBook.entries.length === 0 ? (
          <BookEmptyState
            title="No purchases yet"
            message="Record a purchase to start building your purchases book."
          />
        ) : filteredEntries.length === 0 ? (
          <BookEmptyState
            title="No matching purchases"
            message="Try another date range or purchase type."
            clearHref={clearHref}
          />
        ) : (
          <PurchasesBookTable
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
