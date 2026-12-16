import { getTrialBalance } from "@/app/businesses/actions";
import { fieldClass } from "@/components/auth/field-styles";
import { BookBackLink } from "@/components/books/book-back-link";
import { BookEmptyState } from "@/components/books/book-empty-state";
import { BookFilterActions } from "@/components/books/book-filter-actions";
import { BookNav } from "@/components/books/book-nav";
import { BookSectionHeader } from "@/components/books/book-section-header";
import { PdfDownloadLink } from "@/components/books/pdf-download-link";
import { SummaryCard } from "@/components/books/summary-card";
import { getTodayBusinessDateInput } from "@/libs/business-date";
import { formatDateInput, formatNaira } from "@/libs/format";
import type { TrialBalanceFilters } from "@/libs/trial-balance";

import { TrialBalanceTable } from "./trial-balance-table";

type TrialBalanceViewProps = {
  params: Promise<{ businessId: string }>;
  filters: TrialBalanceFilters;
};

export async function TrialBalanceView({
  params,
  filters,
}: TrialBalanceViewProps) {
  const { businessId } = await params;
  const report = await getTrialBalance(businessId, filters);
  const today = getTodayBusinessDateInput();
  const hasActiveFilters =
    report.asOf !== today || filters.includeZeroBalances;
  const clearHref = `/businesses/${businessId}/trial-balance`;
  const asOfLabel = formatDateInput(report.asOf);
  const difference = Math.abs(report.totalDebits - report.totalCredits);
  const accountWord = report.totalAccounts === 1 ? "account" : "accounts";
  const pdfParams = new URLSearchParams({ asOf: report.asOf });

  if (filters.includeZeroBalances) {
    pdfParams.set("showAll", "1");
  }

  const pdfHref = `/businesses/${businessId}/trial-balance/pdf?${pdfParams.toString()}`;

  return (
    <div className="mx-auto flex w-full max-w-5xl flex-1 flex-col py-10 sm:py-14">
      <BookBackLink businessId={businessId} />
      {report.hasTransactions ? (
        <BookNav businessId={businessId} activeBookId="trial-balance" />
      ) : null}

      <section className="mt-6 flex flex-col gap-6 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <p className="text-[12px] font-medium uppercase tracking-[0.16em] text-eyebrow">
            Accounting
          </p>
          <h1 className="mt-3 font-display text-[clamp(2.1rem,5vw,3.1rem)] leading-[1.05] tracking-[-0.02em]">
            Trial balance
          </h1>
          <p className="mt-3 max-w-xl text-[15px] leading-6 text-muted">
            Every account balance for {report.business.name} as of {asOfLabel}.
            Debit balances and credit balances must add up to the same amount.
          </p>
        </div>
        <PdfDownloadLink href={pdfHref} />
      </section>

      <form
        method="get"
        action={clearHref}
        className="mt-8 grid gap-4 rounded-xl border border-border bg-surface p-4 sm:grid-cols-2 lg:grid-cols-3"
      >
        <div>
          <label
            htmlFor="trial-balance-as-of"
            className="block text-xs font-medium uppercase tracking-[0.12em] text-subtle"
          >
            As of date
          </label>
          <input
            id="trial-balance-as-of"
            name="asOf"
            type="date"
            defaultValue={filters.asOf}
            className={`${fieldClass(false)} mt-1.5`}
          />
        </div>
        <div className="flex items-end">
          <label
            htmlFor="trial-balance-show-all"
            className="flex min-h-[46px] w-full cursor-pointer items-center gap-2.5 rounded-lg border border-border bg-surface px-3.5 text-sm font-medium text-foreground transition hover:bg-surface-muted"
          >
            <input
              id="trial-balance-show-all"
              name="showAll"
              type="checkbox"
              value="1"
              defaultChecked={filters.includeZeroBalances}
              className="h-4 w-4 accent-primary"
            />
            Show all accounts
          </label>
        </div>
        <BookFilterActions
          clearHref={clearHref}
          hasActiveFilters={hasActiveFilters}
        />
      </form>

      <section
        aria-labelledby="trial-balance-status-heading"
        className="mt-8"
      >
        <BookSectionHeader
          headingId="trial-balance-status-heading"
          title="Summary"
          meta={`As of ${asOfLabel}`}
        />
        <dl className="mt-4 grid gap-3 sm:grid-cols-2">
          <SummaryCard
            label="Total debit balances"
            value={report.totalDebits}
            hint={`As of ${asOfLabel}`}
          />
          <SummaryCard
            label="Total credit balances"
            value={report.totalCredits}
            hint={`As of ${asOfLabel}`}
          />
        </dl>
        {report.hasEntriesAsOf ? (
          <div
            role="status"
            className={
              report.isBalanced
                ? "mt-4 rounded-xl border border-border bg-success/10 px-4 py-4"
                : "mt-4 rounded-xl border border-error-border bg-error-surface px-4 py-4"
            }
          >
            <p
              className={
                report.isBalanced
                  ? "font-display text-[1.2rem] leading-tight tracking-[-0.01em] text-success-text"
                  : "font-display text-[1.2rem] leading-tight tracking-[-0.01em] text-error"
              }
            >
              {report.isBalanced ? "Balanced" : "Not balanced"}
            </p>
            <p className="mt-1.5 text-sm leading-6 text-muted">
              {report.isBalanced
                ? "Total debits equal total credits, so the books are in balance."
                : `Total debits are ${formatNaira(report.totalDebits)} and total credits are ${formatNaira(report.totalCredits)}. The difference is ${formatNaira(difference)}. Check the journal entries for mistakes.`}
            </p>
          </div>
        ) : null}
      </section>

      <section
        aria-labelledby="trial-balance-accounts-heading"
        className="mt-10"
      >
        <BookSectionHeader
          headingId="trial-balance-accounts-heading"
          title="Account balances"
          meta={
            report.hasEntriesAsOf
              ? `${report.rows.length} of ${report.totalAccounts} ${accountWord}`
              : undefined
          }
        />

        {!report.hasTransactions ? (
          <BookEmptyState
            title="No transactions yet"
            message="Recorded transactions and opening balances will appear here with each account's balance."
          />
        ) : !report.hasEntriesAsOf ? (
          <BookEmptyState
            title="No balances as of this date"
            message={`There are no entries on or before ${asOfLabel}. Choose an earlier date, or clear filters to see current balances.`}
            clearHref={clearHref}
          />
        ) : report.rows.length === 0 ? (
          <BookEmptyState
            title="No balances to show"
            message='Every account has a zero balance as of this date. Select "Show all accounts" to see every account.'
          />
        ) : (
          <>
            <TrialBalanceTable report={report} />
            {!filters.includeZeroBalances ? (
              <p className="mt-3 text-sm text-muted">
                Accounts with a zero balance are hidden. Select &quot;Show all
                accounts&quot; to include them.
              </p>
            ) : null}
          </>
        )}
      </section>
    </div>
  );
}
