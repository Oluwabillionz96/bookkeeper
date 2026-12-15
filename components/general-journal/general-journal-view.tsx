import {
  getBusinessTransactions,
  getGeneralJournal,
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
  filterGeneralJournalEntries,
  getGeneralJournalTotals,
  type GeneralJournalFilters,
} from "@/libs/general-journal";
import { transactionTypeOptions } from "@/libs/transaction-display";

import { GeneralJournalTable } from "./general-journal-table";

type GeneralJournalViewProps = {
  params: Promise<{ businessId: string }>;
  filters: GeneralJournalFilters;
  selectedTransactionId: string | null;
};

export async function GeneralJournalView({
  params,
  filters,
  selectedTransactionId,
}: GeneralJournalViewProps) {
  const { businessId } = await params;
  const [generalJournal, { transactions }] = await Promise.all([
    getGeneralJournal(businessId),
    getBusinessTransactions(businessId),
  ]);
  const filteredEntries = filterGeneralJournalEntries(
    generalJournal.entries,
    filters,
  );
  const totals = getGeneralJournalTotals(filteredEntries);
  const hasActiveFilters =
    filters.from !== null ||
    filters.to !== null ||
    filters.transactionType !== "all";
  const clearHref = `/businesses/${businessId}/general-journal`;
  const periodLabel = formatDateRangeLabel(filters);
  const transactionIsInView =
    selectedTransactionId !== null &&
    filteredEntries.some(
      (entry) => entry.transactionId === selectedTransactionId,
    );
  const entryCount = hasActiveFilters
    ? `${filteredEntries.length} of ${generalJournal.entries.length}`
    : `${generalJournal.entries.length}`;
  const entryWord = generalJournal.entries.length === 1 ? "entry" : "entries";

  return (
    <div className="mx-auto flex w-full max-w-5xl flex-1 flex-col py-10 sm:py-14">
      <BookBackLink businessId={businessId} />
      {transactions.length > 0 ? (
        <BookNav businessId={businessId} activeBookId="general-journal" />
      ) : null}

      <section className="mt-6 flex flex-col gap-6 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <p className="text-[12px] font-medium uppercase tracking-[0.16em] text-eyebrow">
            Accounting
          </p>
          <h1 className="mt-3 font-display text-[clamp(2.1rem,5vw,3.1rem)] leading-[1.05] tracking-[-0.02em]">
            General journal
          </h1>
          <p className="mt-3 max-w-xl text-[15px] leading-6 text-muted">
            Every journal entry recorded for {generalJournal.business.name},
            grouped by transaction with its debit and credit accounts.
          </p>
        </div>
      </section>

      <form
        method="get"
        action={`/businesses/${businessId}/general-journal`}
        className="mt-8 grid gap-4 rounded-xl border border-border bg-surface p-4 sm:grid-cols-2 lg:grid-cols-4"
      >
        <BookDateFilterFields idPrefix="general-journal" filters={filters} />
        <div>
          <label
            htmlFor="general-journal-transaction-type"
            className="block text-xs font-medium uppercase tracking-[0.12em] text-subtle"
          >
            Transaction type
          </label>
          <select
            id="general-journal-transaction-type"
            name="transactionType"
            defaultValue={filters.transactionType}
            className={`${fieldClass(false)} mt-1.5`}
          >
            <option value="all">All types</option>
            {transactionTypeOptions.map((option) => (
              <option key={option.value} value={option.value}>
                {option.label}
              </option>
            ))}
          </select>
        </div>
        <BookFilterActions
          clearHref={clearHref}
          hasActiveFilters={hasActiveFilters}
        />
      </form>

      <section aria-labelledby="general-journal-summary-heading" className="mt-8">
        <BookSectionHeader
          headingId="general-journal-summary-heading"
          title="Summary"
          meta={`Selected period: ${periodLabel}`}
        />
        <dl className="mt-4 grid gap-3 sm:grid-cols-2">
          <SummaryCard
            label="Total debits"
            value={totals.totalDebits}
            hint={periodLabel}
          />
          <SummaryCard
            label="Total credits"
            value={totals.totalCredits}
            hint={periodLabel}
          />
        </dl>
      </section>

      <section
        aria-labelledby="general-journal-entries-heading"
        className="mt-10"
      >
        <BookSectionHeader
          headingId="general-journal-entries-heading"
          title="Journal entries"
          meta={`${entryCount} ${entryWord}`}
        />

        {generalJournal.entries.length === 0 ? (
          <BookEmptyState
            title="No journal entries yet"
            message="Recorded transactions will appear here with their debit and credit accounts."
          />
        ) : filteredEntries.length === 0 ? (
          <BookEmptyState
            title="No matching journal entries"
            message="Try another date range or transaction type."
            clearHref={clearHref}
          />
        ) : (
          <GeneralJournalTable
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
