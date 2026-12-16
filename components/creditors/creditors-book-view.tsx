import Link from "next/link";

import { getBusinessTransactions, getCreditors } from "@/app/businesses/actions";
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
  getCreditorsAccountViews,
  getCreditorsSupplierHref,
  getCreditorsTotals,
  type CreditorsFilters,
} from "@/libs/creditors";
import { formatDateRangeLabel, formatNaira } from "@/libs/format";

import { CreditorsAccountsTable } from "./creditors-accounts-table";
import { CreditorsStatementTable } from "./creditors-statement-table";

type CreditorsBookViewProps = {
  params: Promise<{ businessId: string }>;
  filters: CreditorsFilters;
  selectedTransactionId: string | null;
};

export async function CreditorsBookView({
  params,
  filters,
  selectedTransactionId,
}: CreditorsBookViewProps) {
  const { businessId } = await params;
  const [creditors, { transactions }] = await Promise.all([
    getCreditors(businessId),
    getBusinessTransactions(businessId),
  ]);
  const views = getCreditorsAccountViews(creditors, filters);
  const totals = getCreditorsTotals(views);
  const hasActiveFilters =
    filters.from !== null ||
    filters.to !== null ||
    filters.supplier !== "all" ||
    filters.status !== "all";
  const clearHref = `/businesses/${businessId}/creditors-book`;
  const pdfParams = new URLSearchParams();

  if (filters.from) pdfParams.set("from", filters.from);
  if (filters.to) pdfParams.set("to", filters.to);
  if (filters.supplier !== "all") pdfParams.set("supplier", filters.supplier);
  if (filters.status !== "all") pdfParams.set("status", filters.status);

  const pdfQuery = pdfParams.toString();
  const pdfHref = `/businesses/${businessId}/creditors-book/pdf${pdfQuery ? `?${pdfQuery}` : ""}`;
  const periodLabel = formatDateRangeLabel(filters);
  const selectedAccount =
    filters.supplier !== "all"
      ? (creditors.accounts.find(
          (account) => account.id === filters.supplier,
        ) ?? null)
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
    ? `${views.length} of ${creditors.accounts.length}`
    : `${creditors.accounts.length}`;
  const { reconciliation } = creditors;

  return (
    <div className="mx-auto flex w-full max-w-5xl flex-1 flex-col py-10 sm:py-14">
      <BookBackLink businessId={businessId} />
      {transactions.length > 0 ? (
        <BookNav businessId={businessId} activeBookId="creditors-book" />
      ) : null}

      <section className="mt-6 flex flex-col gap-6 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <p className="text-[12px] font-medium uppercase tracking-[0.16em] text-eyebrow">
            Purchases activity
          </p>
          <h1 className="mt-3 font-display text-[clamp(2.1rem,5vw,3.1rem)] leading-[1.05] tracking-[-0.02em]">
            Creditors book
          </h1>
          <p className="mt-3 max-w-xl text-[15px] leading-6 text-muted">
            Suppliers {creditors.business.name} owes, with credit purchases,
            payments, returns, and balances calculated from Accounts Payable
            (2001) journal lines. Historical movements without a supplier appear
            under Unassigned.
          </p>
        </div>
        <PdfDownloadLink href={pdfHref} />
      </section>

      <form
        method="get"
        action={`/businesses/${businessId}/creditors-book`}
        className="mt-8 grid gap-4 rounded-xl border border-border bg-surface p-4 sm:grid-cols-2 lg:grid-cols-5"
      >
        <BookDateFilterFields idPrefix="creditors-book" filters={filters} />
        <div>
          <label
            htmlFor="creditors-book-supplier"
            className="block text-xs font-medium uppercase tracking-[0.12em] text-subtle"
          >
            Supplier
          </label>
          <select
            id="creditors-book-supplier"
            name="supplier"
            defaultValue={filters.supplier}
            className={`${fieldClass(false)} mt-1.5`}
          >
            <option value="all">All suppliers</option>
            {creditors.accounts.map((account) => (
              <option key={account.id} value={account.id}>
                {account.name}
              </option>
            ))}
          </select>
        </div>
        <div>
          <label
            htmlFor="creditors-book-status"
            className="block text-xs font-medium uppercase tracking-[0.12em] text-subtle"
          >
            Status
          </label>
          <select
            id="creditors-book-status"
            name="status"
            defaultValue={filters.status}
            className={`${fieldClass(false)} mt-1.5`}
          >
            <option value="all">All statuses</option>
            <option value="outstanding">Outstanding</option>
            <option value="settled">Settled</option>
            <option value="debit">Debit balance</option>
          </select>
        </div>
        <BookFilterActions
          clearHref={clearHref}
          hasActiveFilters={hasActiveFilters}
        />
      </form>

      <section aria-labelledby="creditors-book-summary-heading" className="mt-8">
        <BookSectionHeader
          headingId="creditors-book-summary-heading"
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
              label="Credit purchases"
              value={statementView.periodCreditPurchases}
              hint={periodLabel}
            />
            <SummaryCard
              label="Payments"
              value={statementView.periodPayments}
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
                label="Total payable"
                value={totals.totalPayable}
                hint={`As of end of ${periodLabel}`}
              />
              <SummaryCard
                label="Credit purchases"
                value={totals.periodCreditPurchases}
                hint={periodLabel}
              />
              <SummaryCard
                label="Payments"
                value={totals.periodPayments}
                hint={periodLabel}
              />
              <SummaryCard
                label="Suppliers with balance"
                value={totals.accountsWithBalance}
                hint="Count"
                format="count"
              />
            </dl>
            {totals.totalDebitBalances > 0 ? (
              <p className="mt-3 text-sm text-muted">
                Supplier debit balances (advances or over-returns):{" "}
                <span className="font-medium tabular-nums text-foreground">
                  {formatNaira(totals.totalDebitBalances)}
                </span>{" "}
                (payments or returns exceed recorded credit purchases).
              </p>
            ) : null}
          </>
        )}
      </section>

      <section
        aria-labelledby="creditors-reconciliation-heading"
        className="mt-6 rounded-xl border border-border bg-surface px-4 py-4"
      >
        <h2
          id="creditors-reconciliation-heading"
          className="text-[11px] font-medium uppercase tracking-[0.14em] text-subtle"
        >
          Control account reconciliation (all-time)
        </h2>
        <div className="mt-2 flex flex-wrap items-baseline gap-x-6 gap-y-1 text-sm text-muted">
          <span>
            Accounts Payable (2001):{" "}
            <strong className="font-medium tabular-nums text-foreground">
              {formatNaira(reconciliation.controlAccountBalance)}
            </strong>
          </span>
          <span>
            Supplier subledger total:{" "}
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
        aria-labelledby="creditors-book-accounts-heading"
        className="mt-10"
      >
        <BookSectionHeader
          headingId="creditors-book-accounts-heading"
          title={
            selectedAccount ? `Statement · ${selectedAccount.name}` : "Suppliers"
          }
          meta={
            selectedAccount
              ? `${statementView?.entries.length ?? 0} ${
                  statementView?.entries.length === 1 ? "entry" : "entries"
                }`
              : `${accountCount} ${
                  creditors.accounts.length === 1 ? "supplier" : "suppliers"
                }`
          }
        />

        {selectedAccount ? (
          <p className="mt-2 text-sm text-muted">
            <Link
              href={getCreditorsSupplierHref(businessId, filters, "all")}
              className="font-medium text-primary underline-offset-4 hover:underline focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-primary/25"
            >
              Back to all suppliers
            </Link>
            {" · "}
            Positive balances are amounts owed to the supplier; negative
            balances are debit balances (advances or over-returns). Balances are
            calculated from Accounts Payable (2001) journal lines.
          </p>
        ) : (
          <p className="mt-2 text-sm text-muted">
            Credit purchases and payments cover the selected period; balances
            are as of the end of the selected period. Negative balances are
            shown as debit balances, not reduced to zero.
          </p>
        )}

        {creditors.accounts.length === 0 ? (
          <BookEmptyState
            title="No creditor activity yet"
            message="Record a credit purchase or supplier debt payment to start building the creditors book."
          />
        ) : views.length === 0 ? (
          <BookEmptyState
            title="No matching creditors"
            message="Try another date range, supplier, or status."
            clearHref={clearHref}
          />
        ) : statementView ? (
          statementView.entries.length === 0 && !showOpeningBalance ? (
            <p className="mt-4 rounded-xl border border-dashed border-border-strong bg-surface-muted px-4 py-6 text-sm text-muted">
              No activity in the selected period for {statementView.account.name}.
            </p>
          ) : (
            <CreditorsStatementTable
              view={statementView}
              transactions={transactions}
              initialSelectedTransactionId={
                selectedTransactionIsInView ? selectedTransactionId : null
              }
              showOpeningBalance={showOpeningBalance}
            />
          )
        ) : (
          <CreditorsAccountsTable
            views={views}
            businessId={businessId}
            filters={filters}
          />
        )}
      </section>
    </div>
  );
}
