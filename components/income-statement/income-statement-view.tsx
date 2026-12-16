import { getIncomeStatement } from "@/app/businesses/actions";
import { BookBackLink } from "@/components/books/book-back-link";
import { BookDateFilterFields } from "@/components/books/book-date-filter-fields";
import { BookEmptyState } from "@/components/books/book-empty-state";
import { BookFilterActions } from "@/components/books/book-filter-actions";
import { BookNav } from "@/components/books/book-nav";
import { BookSectionHeader } from "@/components/books/book-section-header";
import { PdfDownloadLink } from "@/components/books/pdf-download-link";
import { SummaryCard } from "@/components/books/summary-card";
import {
  formatDateInput,
  formatDateRangeLabel,
  formatNaira,
} from "@/libs/format";
import {
  resolveIncomeStatementPeriod,
  type IncomeStatementFilters,
} from "@/libs/income-statement";

import { IncomeStatementTable } from "./income-statement-table";

type IncomeStatementViewProps = {
  params: Promise<{ businessId: string }>;
  filters: IncomeStatementFilters;
};

export async function IncomeStatementView({
  params,
  filters,
}: IncomeStatementViewProps) {
  const { businessId } = await params;
  const period = resolveIncomeStatementPeriod(filters);
  const defaultPeriodResult = resolveIncomeStatementPeriod();
  const defaultFrom = defaultPeriodResult.ok ? defaultPeriodResult.from : "";
  const defaultTo = defaultPeriodResult.ok ? defaultPeriodResult.to : "";
  const clearHref = `/businesses/${businessId}/income-statement`;
  const formFilters = {
    from: period.ok ? period.from : filters.from,
    to: period.ok ? period.to : filters.to,
  };
  const hasActiveFilters = period.ok
    ? period.from !== defaultFrom || period.to !== defaultTo
    : filters.from !== null || filters.to !== null;
  const report = period.ok
    ? await getIncomeStatement(businessId, {
        from: period.from,
        to: period.to,
      })
    : null;
  const periodLabel = period.ok
    ? formatDateRangeLabel({ from: period.from, to: period.to })
    : "";
  const pdfHref = period.ok
    ? `/businesses/${businessId}/income-statement/pdf?${new URLSearchParams(
        { from: period.from, to: period.to },
      ).toString()}`
    : null;
  const resultIsNegative = report ? report.preliminaryResult < 0 : false;
  const resultIsPositive = report ? report.preliminaryResult > 0 : false;
  const resultBannerClass = resultIsNegative
    ? "mt-4 rounded-xl border border-error-border bg-error-surface px-4 py-4"
    : resultIsPositive
      ? "mt-4 rounded-xl border border-border bg-success/10 px-4 py-4"
      : "mt-4 rounded-xl border border-border bg-surface-muted px-4 py-4";
  const resultTextClass = resultIsNegative
    ? "mt-2 font-display text-[clamp(1.7rem,4vw,2.3rem)] leading-none tracking-[-0.01em] text-error tabular-nums"
    : resultIsPositive
      ? "mt-2 font-display text-[clamp(1.7rem,4vw,2.3rem)] leading-none tracking-[-0.01em] text-success-text tabular-nums"
      : "mt-2 font-display text-[clamp(1.7rem,4vw,2.3rem)] leading-none tracking-[-0.01em] text-foreground tabular-nums";
  const resultMessage = report
    ? resultIsNegative
      ? `Total revenue is less than total expenses and net purchases by ${formatNaira(Math.abs(report.preliminaryResult))} for ${periodLabel}. Inventory and Cost of Goods Sold adjustments are not included.`
      : resultIsPositive
        ? `Total revenue is more than total expenses and net purchases by ${formatNaira(report.preliminaryResult)} for ${periodLabel}. Inventory and Cost of Goods Sold adjustments are not included.`
        : `Total revenue equals total expenses and net purchases for ${periodLabel}. Inventory and Cost of Goods Sold adjustments are not included.`
    : "";

  return (
    <div className="mx-auto flex w-full max-w-5xl flex-1 flex-col py-10 sm:py-14">
      <BookBackLink businessId={businessId} />
      {report?.hasTransactions ? (
        <BookNav businessId={businessId} activeBookId="income-statement" />
      ) : null}

      <section className="mt-6 flex flex-col gap-6 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <p className="text-[12px] font-medium uppercase tracking-[0.16em] text-eyebrow">
            Accounting
          </p>
          <h1 className="mt-3 font-display text-[clamp(2.1rem,5vw,3.1rem)] leading-[1.05] tracking-[-0.02em]">
            Income statement
          </h1>
          <p className="mt-3 max-w-xl text-[15px] leading-6 text-muted">
            {report
              ? `Revenue, expenses, and purchases for ${report.business.name} from ${periodLabel}. The result is preliminary because inventory and Cost of Goods Sold are not adjusted.`
              : "Revenue, expenses, and purchases for the selected reporting period."}
          </p>
        </div>
        {pdfHref ? <PdfDownloadLink href={pdfHref} /> : null}
      </section>

      <form
        method="get"
        action={clearHref}
        className="mt-8 grid gap-4 rounded-xl border border-border bg-surface p-4 sm:grid-cols-2 lg:grid-cols-3"
      >
        <BookDateFilterFields
          idPrefix="income-statement"
          filters={formFilters}
        />
        <BookFilterActions
          clearHref={clearHref}
          hasActiveFilters={hasActiveFilters}
        />
      </form>

      {!period.ok ? (
        <div
          role="alert"
          className="mt-4 rounded-xl border border-error-border bg-error-surface px-4 py-4"
        >
          <p className="font-medium text-error">{period.message}</p>
          <p className="mt-1 text-sm leading-6 text-muted">
            Choose a start date that is the same as or earlier than the end
            date.
          </p>
        </div>
      ) : report ? (
        <>
          <section
            aria-labelledby="income-statement-summary-heading"
            className="mt-8"
          >
            <BookSectionHeader
              headingId="income-statement-summary-heading"
              title="Summary"
              meta={`Period: ${periodLabel}`}
            />
            <dl className="mt-4 grid gap-3 sm:grid-cols-3">
              <SummaryCard
                label="Total revenue"
                value={report.totalRevenue}
                hint={periodLabel}
              />
              <SummaryCard
                label="Total expenses"
                value={report.totalExpenses}
                hint={periodLabel}
              />
              <SummaryCard
                label="Preliminary financial result"
                value={report.preliminaryResult}
                hint={periodLabel}
                tone={
                  resultIsNegative
                    ? "paid"
                    : resultIsPositive
                      ? "received"
                      : "default"
                }
              />
            </dl>
          </section>

          <section
            aria-labelledby="income-statement-result-heading"
            className="mt-8"
          >
            <BookSectionHeader
              headingId="income-statement-result-heading"
              title="Result"
              meta={periodLabel}
            />
            <div role="status" className={resultBannerClass}>
              <p className="text-[11px] font-medium uppercase tracking-[0.14em] text-subtle">
                Preliminary financial result
              </p>
              <p className={resultTextClass}>
                {formatNaira(report.preliminaryResult)}
              </p>
              <p className="mt-1.5 text-sm leading-6 text-muted">
                {resultMessage}
              </p>
            </div>
          </section>

          <section
            aria-labelledby="income-statement-statement-heading"
            className="mt-10"
          >
            <BookSectionHeader
              headingId="income-statement-statement-heading"
              title="Statement"
              meta={periodLabel}
            />

            {!report.hasTransactions ? (
              <BookEmptyState
                title="No transactions yet"
                message="Recorded sales, purchases, expenses, and other transactions will appear here. Opening balances and owner money are not counted as revenue or expenses."
              />
            ) : !report.hasEntriesInPeriod ? (
              <BookEmptyState
                title="No activity in this period"
                message={`There are no entries from ${formatDateInput(report.from)} to ${formatDateInput(report.to)}. Choose another date range, or clear filters to use the current month.`}
                clearHref={clearHref}
              />
            ) : !report.hasReportActivity ? (
              <BookEmptyState
                title="No revenue or expenses in this period"
                message="The entries in this period only affect balance sheet accounts, such as cash, bank, customer debt, supplier debt, or owner capital. They do not change revenue or expenses."
              />
            ) : (
              <IncomeStatementTable report={report} />
            )}
          </section>

          <section
            aria-labelledby="income-statement-notes-heading"
            className="mt-10"
          >
            <BookSectionHeader
              headingId="income-statement-notes-heading"
              title="How this report works"
            />
            <ul className="mt-3 list-disc space-y-2 pl-5 text-sm leading-6 text-muted">
              <li>
                Revenue and expenses come from the income and expense accounts
                in your chart of accounts. The report uses journal entries
                from the start date through the end date, including both dates.
              </li>
              <li>Sales returns reduce revenue.</li>
              <li>
                Business expenses are shown in the Expenses section. Purchases
                and purchase returns are shown separately in the &quot;Purchases
                (inventory cost not adjusted)&quot; section. They are not
                counted as ordinary operating expenses.
              </li>
              <li>
                This app does not track inventory, so it does not adjust
                purchases for stock on hand or calculate Cost of Goods Sold.
              </li>
              <li>
                The preliminary financial result is total revenue minus total
                expenses and net purchases. It is not a final net profit or
                loss and is not audited.
              </li>
              <li>
                Opening balances, owner investments, owner withdrawals,
                customer debt repayments, supplier debt payments, and other
                balance sheet movements are not revenue or expenses.
              </li>
            </ul>
          </section>
        </>
      ) : null}
    </div>
  );
}
