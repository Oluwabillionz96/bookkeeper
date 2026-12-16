import Link from "next/link";

import { getBusinessTransactions, getDebtors } from "@/app/businesses/actions";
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
  getDebtorsAccountViews,
  getDebtorsCustomerHref,
  getDebtorsTotals,
  type DebtorsFilters,
} from "@/libs/debtors";
import { formatDateRangeLabel, formatNaira } from "@/libs/format";

import { DebtorsAccountsTable } from "./debtors-accounts-table";
import { DebtorsStatementTable } from "./debtors-statement-table";

type DebtorsBookViewProps = {
  params: Promise<{ businessId: string }>;
  filters: DebtorsFilters;
  selectedTransactionId: string | null;
};

export async function DebtorsBookView({
  params,
  filters,
  selectedTransactionId,
}: DebtorsBookViewProps) {
  const { businessId } = await params;
  const [debtors, { transactions }] = await Promise.all([
    getDebtors(businessId),
    getBusinessTransactions(businessId),
  ]);
  const views = getDebtorsAccountViews(debtors, filters);
  const totals = getDebtorsTotals(views);
  const hasActiveFilters =
    filters.from !== null ||
    filters.to !== null ||
    filters.customer !== "all" ||
    filters.status !== "all";
  const clearHref = `/businesses/${businessId}/debtors-book`;
  const pdfParams = new URLSearchParams();

  if (filters.from) pdfParams.set("from", filters.from);
  if (filters.to) pdfParams.set("to", filters.to);
  if (filters.customer !== "all") pdfParams.set("customer", filters.customer);
  if (filters.status !== "all") pdfParams.set("status", filters.status);

  const pdfQuery = pdfParams.toString();
  const pdfHref = `/businesses/${businessId}/debtors-book/pdf${pdfQuery ? `?${pdfQuery}` : ""}`;
  const periodLabel = formatDateRangeLabel(filters);
  const selectedAccount =
    filters.customer !== "all"
      ? (debtors.accounts.find((account) => account.id === filters.customer) ??
        null)
      : null;
  const statementView =
    selectedAccount !== null
      ? (views.find((view) => view.account.id === selectedAccount.id) ?? null)
      : null;
  const showOpeningBalance = filters.from !== null;
  const statementTransactionIds = new Set(
    statementView?.entries.map((entry) => entry.transactionId) ?? [],
  );
  const selectedTransactionIsInView =
    selectedTransactionId !== null &&
    statementTransactionIds.has(selectedTransactionId);
  const accountCount = hasActiveFilters
    ? `${views.length} of ${debtors.accounts.length}`
    : `${debtors.accounts.length}`;
  const { reconciliation } = debtors;

  return (
    <div className="mx-auto flex w-full max-w-5xl flex-1 flex-col py-10 sm:py-14">
      <BookBackLink businessId={businessId} />
      {transactions.length > 0 ? (
        <BookNav businessId={businessId} activeBookId="debtors-book" />
      ) : null}

      <section className="mt-6 flex flex-col gap-6 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <p className="text-[12px] font-medium uppercase tracking-[0.16em] text-eyebrow">
            Sales activity
          </p>
          <h1 className="mt-3 font-display text-[clamp(2.1rem,5vw,3.1rem)] leading-[1.05] tracking-[-0.02em]">
            Debtors book
          </h1>
          <p className="mt-3 max-w-xl text-[15px] leading-6 text-muted">
            Customers who owe {debtors.business.name}, with credit sales,
            repayments, and outstanding balances calculated from Accounts
            Receivable (1101) journal lines. Historical movements without a
            customer appear             under Unassigned.
          </p>
        </div>
        <PdfDownloadLink href={pdfHref} />
      </section>

      <form
        method="get"
        action={`/businesses/${businessId}/debtors-book`}
        className="mt-8 grid gap-4 rounded-xl border border-border bg-surface p-4 sm:grid-cols-2 lg:grid-cols-5"
      >
        <BookDateFilterFields idPrefix="debtors-book" filters={filters} />
        <div>
          <label
            htmlFor="debtors-book-customer"
            className="block text-xs font-medium uppercase tracking-[0.12em] text-subtle"
          >
            Customer
          </label>
          <select
            id="debtors-book-customer"
            name="customer"
            defaultValue={filters.customer}
            className={`${fieldClass(false)} mt-1.5`}
          >
            <option value="all">All customers</option>
            {debtors.accounts.map((account) => (
              <option key={account.id} value={account.id}>
                {account.name}
              </option>
            ))}
          </select>
        </div>
        <div>
          <label
            htmlFor="debtors-book-status"
            className="block text-xs font-medium uppercase tracking-[0.12em] text-subtle"
          >
            Status
          </label>
          <select
            id="debtors-book-status"
            name="status"
            defaultValue={filters.status}
            className={`${fieldClass(false)} mt-1.5`}
          >
            <option value="all">All statuses</option>
            <option value="outstanding">Outstanding</option>
            <option value="settled">Settled</option>
            <option value="credit">Credit balance</option>
          </select>
        </div>
        <BookFilterActions
          clearHref={clearHref}
          hasActiveFilters={hasActiveFilters}
        />
      </form>

      <section aria-labelledby="debtors-book-summary-heading" className="mt-8">
        <BookSectionHeader
          headingId="debtors-book-summary-heading"
          title="Summary"
          meta={`Selected period: ${periodLabel}`}
        />
        {statementView ? (
          <dl className="mt-4 grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
            <SummaryCard
              label="Opening balance"
              value={statementView.openingBalance}
              hint="Before selected period"
            />
            <SummaryCard
              label="Credit sales"
              value={statementView.periodCreditSales}
              hint={periodLabel}
            />
            <SummaryCard
              label="Repayments"
              value={statementView.periodRepayments}
              hint={periodLabel}
            />
            <SummaryCard
              label="Closing balance"
              value={statementView.closingBalance}
              hint={`As of end of ${periodLabel}`}
            />
          </dl>
        ) : (
          <>
            <dl className="mt-4 grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
              <SummaryCard
                label="Total outstanding"
                value={totals.totalOutstanding}
                hint={`As of end of ${periodLabel}`}
              />
              <SummaryCard
                label="Credit sales"
                value={totals.periodCreditSales}
                hint={periodLabel}
              />
              <SummaryCard
                label="Repayments"
                value={totals.periodRepayments}
                hint={periodLabel}
              />
              <SummaryCard
                label="Customers with balance"
                value={totals.accountsWithBalance}
                hint="Count"
                format="count"
              />
            </dl>
            {totals.totalCreditBalances > 0 ? (
              <p className="mt-3 text-sm text-muted">
                Customer credit balances:{" "}
                <span className="font-medium tabular-nums text-foreground">
                  {formatNaira(totals.totalCreditBalances)}
                </span>{" "}
                (repayments or credit returns exceed recorded credit sales).
              </p>
            ) : null}
          </>
        )}
      </section>

      <section
        aria-labelledby="debtors-reconciliation-heading"
        className="mt-6 rounded-xl border border-border bg-surface px-4 py-4"
      >
        <h2
          id="debtors-reconciliation-heading"
          className="text-[11px] font-medium uppercase tracking-[0.14em] text-subtle"
        >
          Control account reconciliation (all-time)
        </h2>
        <div className="mt-2 flex flex-wrap items-baseline gap-x-6 gap-y-1 text-sm text-muted">
          <span>
            Accounts Receivable (1101):{" "}
            <strong className="font-medium tabular-nums text-foreground">
              {formatNaira(reconciliation.controlAccountBalance)}
            </strong>
          </span>
          <span>
            Customer subledger total:{" "}
            <strong className="font-medium tabular-nums text-foreground">
              {formatNaira(reconciliation.subledgerBalance)}
            </strong>
          </span>
          <span
            className={
              reconciliation.isReconciled
                ? "font-medium text-success-text"
                : "font-medium text-error"
            }
          >
            {reconciliation.isReconciled
              ? "Reconciled"
              : `Out of balance by ${formatNaira(reconciliation.difference)}`}
          </span>
        </div>
      </section>

      <section
        aria-labelledby="debtors-book-accounts-heading"
        className="mt-10"
      >
        <BookSectionHeader
          headingId="debtors-book-accounts-heading"
          title={
            selectedAccount ? `Statement · ${selectedAccount.name}` : "Customers"
          }
          meta={
            selectedAccount
              ? `${statementView?.entries.length ?? 0} ${
                  statementView?.entries.length === 1 ? "entry" : "entries"
                }`
              : `${accountCount} ${
                  debtors.accounts.length === 1 ? "customer" : "customers"
                }`
          }
        />

        {selectedAccount ? (
          <p className="mt-2 text-sm text-muted">
            <Link
              href={getDebtorsCustomerHref(businessId, filters, "all")}
              className="font-medium text-primary underline-offset-4 hover:underline focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-primary/25"
            >
              Back to all customers
            </Link>
            {" · "}
            Balances are calculated from Accounts Receivable (1101) journal
            lines.
          </p>
        ) : (
          <p className="mt-2 text-sm text-muted">
            Credit sales and repayments cover the selected period; balances are
            as of the end of the selected period.
          </p>
        )}

        {debtors.accounts.length === 0 ? (
          <BookEmptyState
            title="No debtor activity yet"
            message="Record a credit sale or customer debt repayment to start building the debtors book."
          />
        ) : views.length === 0 ? (
          <BookEmptyState
            title="No matching debtors"
            message="Try another date range, customer, or status."
            clearHref={clearHref}
          />
        ) : statementView ? (
          statementView.entries.length === 0 && !showOpeningBalance ? (
            <p className="mt-4 rounded-xl border border-dashed border-border-strong bg-surface-muted px-4 py-6 text-sm text-muted">
              No activity in the selected period for {statementView.account.name}.
            </p>
          ) : (
            <DebtorsStatementTable
              view={statementView}
              transactions={transactions}
              initialSelectedTransactionId={
                selectedTransactionIsInView ? selectedTransactionId : null
              }
              showOpeningBalance={showOpeningBalance}
            />
          )
        ) : (
          <DebtorsAccountsTable
            views={views}
            businessId={businessId}
            filters={filters}
          />
        )}
      </section>
    </div>
  );
}
