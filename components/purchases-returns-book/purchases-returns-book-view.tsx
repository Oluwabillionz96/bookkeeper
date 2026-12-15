import {
  getBusinessTransactions,
  getPurchasesReturnsBook,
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
  filterPurchasesReturnsBookEntries,
  getPurchasesReturnsBookTotals,
  type PurchasesReturnsBookFilters,
} from "@/libs/purchases-returns-book";

import { PurchasesReturnsBookTable } from "./purchases-returns-book-table";

type PurchasesReturnsBookViewProps = {
  params: Promise<{ businessId: string }>;
  filters: PurchasesReturnsBookFilters;
  selectedTransactionId: string | null;
};

export async function PurchasesReturnsBookView({
  params,
  filters,
  selectedTransactionId,
}: PurchasesReturnsBookViewProps) {
  const { businessId } = await params;
  const [purchasesReturnsBook, { transactions }] = await Promise.all([
    getPurchasesReturnsBook(businessId),
    getBusinessTransactions(businessId),
  ]);
  const filteredEntries = filterPurchasesReturnsBookEntries(
    purchasesReturnsBook.entries,
    filters,
  );
  const totals = getPurchasesReturnsBookTotals(filteredEntries);
  const hasActiveFilters =
    filters.from !== null ||
    filters.to !== null ||
    filters.returnType !== "all";
  const clearHref = `/businesses/${businessId}/purchases-returns-book`;
  const periodLabel = formatDateRangeLabel(filters);
  const transactionIsInView =
    selectedTransactionId !== null &&
    filteredEntries.some(
      (entry) => entry.transactionId === selectedTransactionId,
    );
  const entryCount = hasActiveFilters
    ? `${filteredEntries.length} of ${purchasesReturnsBook.entries.length}`
    : `${purchasesReturnsBook.entries.length}`;

  return (
    <div className="mx-auto flex w-full max-w-5xl flex-1 flex-col py-10 sm:py-14">
      <BookBackLink businessId={businessId} />
      {transactions.length > 0 ? (
        <BookNav
          businessId={businessId}
          activeBookId="purchases-returns-book"
        />
      ) : null}

      <section className="mt-6 flex flex-col gap-6 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <p className="text-[12px] font-medium uppercase tracking-[0.16em] text-eyebrow">
            Returns activity
          </p>
          <h1 className="mt-3 font-display text-[clamp(2.1rem,5vw,3.1rem)] leading-[1.05] tracking-[-0.02em]">
            Purchases returns book
          </h1>
          <p className="mt-3 max-w-xl text-[15px] leading-6 text-muted">
            Purchase returns recorded for {purchasesReturnsBook.business.name},
            split into cash refunds, bank refunds, and supplier credits.
          </p>
        </div>
      </section>

      <form
        method="get"
        action={`/businesses/${businessId}/purchases-returns-book`}
        className="mt-8 grid gap-4 rounded-xl border border-border bg-surface p-4 sm:grid-cols-2 lg:grid-cols-4"
      >
        <BookDateFilterFields idPrefix="purchases-returns-book" filters={filters} />
        <div>
          <label
            htmlFor="purchases-returns-book-return-type"
            className="block text-xs font-medium uppercase tracking-[0.12em] text-subtle"
          >
            Return type
          </label>
          <select
            id="purchases-returns-book-return-type"
            name="returnType"
            defaultValue={filters.returnType}
            className={`${fieldClass(false)} mt-1.5`}
          >
            <option value="all">All return types</option>
            <option value="cash">Cash refund</option>
            <option value="bank">Bank refund</option>
            <option value="supplier">Supplier credit</option>
          </select>
        </div>
        <BookFilterActions
          clearHref={clearHref}
          hasActiveFilters={hasActiveFilters}
        />
      </form>

      <section
        aria-labelledby="purchases-returns-book-summary-heading"
        className="mt-8"
      >
        <BookSectionHeader
          headingId="purchases-returns-book-summary-heading"
          title="Summary"
          meta={`Selected period: ${periodLabel}`}
        />
        <dl className="mt-4 grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
          <SummaryCard
            label="Total returns"
            value={totals.totalReturns}
            hint={periodLabel}
            tone="received"
          />
          <SummaryCard
            label="Cash refunds"
            value={totals.cashRefunds}
            hint={periodLabel}
          />
          <SummaryCard
            label="Bank refunds"
            value={totals.bankRefunds}
            hint={periodLabel}
          />
          <SummaryCard
            label="Supplier credits"
            value={totals.supplierCredits}
            hint={periodLabel}
          />
        </dl>
      </section>

      <section
        aria-labelledby="purchases-returns-book-transactions-heading"
        className="mt-10"
      >
        <BookSectionHeader
          headingId="purchases-returns-book-transactions-heading"
          title="Purchases returns"
          meta={`${entryCount} ${
            purchasesReturnsBook.entries.length === 1 ? "return" : "returns"
          }`}
        />

        {purchasesReturnsBook.entries.length === 0 ? (
          <BookEmptyState
            title="No purchase returns yet"
            message="Record a purchase return to start building this book."
          />
        ) : filteredEntries.length === 0 ? (
          <BookEmptyState
            title="No matching purchase returns"
            message="Try another date range or return type."
            clearHref={clearHref}
          />
        ) : (
          <PurchasesReturnsBookTable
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
