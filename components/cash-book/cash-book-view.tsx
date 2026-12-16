import { getBusinessTransactions, getCashBook } from "@/app/businesses/actions";
import { fieldClass } from "@/components/auth/field-styles";
import { BookBackLink } from "@/components/books/book-back-link";
import { BookDateFilterFields } from "@/components/books/book-date-filter-fields";
import { BookEmptyState } from "@/components/books/book-empty-state";
import { BookFilterActions } from "@/components/books/book-filter-actions";
import { BookNav } from "@/components/books/book-nav";
import { BookSectionHeader } from "@/components/books/book-section-header";
import { PdfDownloadLink } from "@/components/books/pdf-download-link";
import { SummaryCard } from "@/components/books/summary-card";
import {
  filterCashBookEntries,
  getCashBookTotals,
  type CashBookFilters,
} from "@/libs/cash-book";
import { formatDateRangeLabel } from "@/libs/format";

import { CashBookTable } from "./cash-book-table";

type CashBookViewProps = {
  params: Promise<{ businessId: string }>;
  filters: CashBookFilters;
  selectedTransactionId: string | null;
};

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
  const hasOpeningBalance =
    cashBook.openingBalance.cash !== 0 || cashBook.openingBalance.bank !== 0;
  const hasActiveFilters =
    filters.from !== null ||
    filters.to !== null ||
    filters.account !== "all" ||
    filters.money !== "all";
  const clearHref = `/businesses/${businessId}/cash-book`;
  const pdfParams = new URLSearchParams();

  if (filters.from) pdfParams.set("from", filters.from);
  if (filters.to) pdfParams.set("to", filters.to);
  if (filters.account !== "all") pdfParams.set("account", filters.account);
  if (filters.money !== "all") pdfParams.set("money", filters.money);

  const pdfQuery = pdfParams.toString();
  const pdfHref = `/businesses/${businessId}/cash-book/pdf${pdfQuery ? `?${pdfQuery}` : ""}`;
  const periodLabel = formatDateRangeLabel(filters);
  const transactionIsInView =
    selectedTransactionId !== null &&
    filteredEntries.some(
      (entry) => entry.transactionId === selectedTransactionId,
    );
  const entryCount = hasActiveFilters
    ? `${filteredEntries.length} of ${cashBook.entries.length}`
    : `${cashBook.entries.length}`;

  return (
    <div className="mx-auto flex w-full max-w-5xl flex-1 flex-col py-10 sm:py-14">
      <BookBackLink businessId={businessId} />
      {transactions.length > 0 ? (
        <BookNav businessId={businessId} activeBookId="cash-book" />
      ) : null}

      <section className="mt-6 flex flex-col gap-6 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <p className="text-[12px] font-medium uppercase tracking-[0.16em] text-eyebrow">
            Money movement
          </p>
          <h1 className="mt-3 font-display text-[clamp(2.1rem,5vw,3.1rem)] leading-[1.05] tracking-[-0.02em]">
            Cash book
          </h1>
          <p className="mt-3 max-w-xl text-[15px] leading-6 text-muted">
            Money received, money paid, and the running balance for{" "}
            {cashBook.business.name}.
          </p>
        </div>
        <PdfDownloadLink href={pdfHref} />
      </section>

      <form
        method="get"
        action={`/businesses/${businessId}/cash-book`}
        className="mt-8 grid gap-4 rounded-xl border border-border bg-surface p-4 sm:grid-cols-2 lg:grid-cols-5"
      >
        <BookDateFilterFields idPrefix="cash-book" filters={filters} />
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
        <BookFilterActions
          clearHref={clearHref}
          hasActiveFilters={hasActiveFilters}
        />
      </form>

      <section aria-labelledby="cash-book-summary-heading" className="mt-8">
        <BookSectionHeader
          headingId="cash-book-summary-heading"
          title="Summary"
          meta={`Selected period: ${periodLabel}`}
        />
        <dl className="mt-4 grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
          {hasOpeningBalance ? (
            <>
              <SummaryCard
                label="Opening cash"
                value={cashBook.openingBalance.cash}
                hint="Starting balance"
              />
              <SummaryCard
                label="Opening bank"
                value={cashBook.openingBalance.bank}
                hint="Starting balance"
              />
            </>
          ) : null}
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
        <BookSectionHeader
          headingId="cash-book-transactions-heading"
          title="Transactions"
          meta={`${entryCount} ${cashBook.entries.length === 1 ? "transaction" : "transactions"}`}
        />

        {cashBook.entries.length === 0 ? (
          hasOpeningBalance ? (
            <BookEmptyState
              title="Opening balances recorded"
              message="Your opening cash and bank balances are included in the totals above. Record a cash or bank transaction to start building the cash book."
            />
          ) : (
            <BookEmptyState
              title="No cash or bank activity yet"
              message="Record a transaction paid with cash or bank to start building your cash book."
            />
          )
        ) : filteredEntries.length === 0 ? (
          <BookEmptyState
            title="No matching transactions"
            message="Try another date range, account, or money option."
            clearHref={clearHref}
          />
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
