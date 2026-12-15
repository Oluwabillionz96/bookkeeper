import {
  getBusinessTransactions,
  getGeneralLedger,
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
  getGeneralLedgerAccountViews,
  getGeneralLedgerPeriodTotals,
  type GeneralLedgerAccountType,
  type GeneralLedgerFilters,
} from "@/libs/general-ledger";

import { GeneralLedgerTable } from "./general-ledger-table";

type GeneralLedgerViewProps = {
  params: Promise<{ businessId: string }>;
  filters: GeneralLedgerFilters;
  selectedTransactionId: string | null;
};

const ACCOUNT_TYPES: { value: GeneralLedgerAccountType | "all"; label: string }[] = [
  { value: "all", label: "All types" },
  { value: "asset", label: "Asset" },
  { value: "liability", label: "Liability" },
  { value: "equity", label: "Equity" },
  { value: "income", label: "Income" },
  { value: "expense", label: "Expense" },
];

export async function GeneralLedgerView({
  params,
  filters,
  selectedTransactionId,
}: GeneralLedgerViewProps) {
  const { businessId } = await params;
  const [generalLedger, { transactions }] = await Promise.all([
    getGeneralLedger(businessId),
    getBusinessTransactions(businessId),
  ]);
  const views = getGeneralLedgerAccountViews(generalLedger, filters);
  const totals = getGeneralLedgerPeriodTotals(views);
  const hasActiveFilters =
    filters.from !== null ||
    filters.to !== null ||
    filters.accountId !== "all" ||
    filters.accountType !== "all";
  const clearHref = `/businesses/${businessId}/general-ledger`;
  const periodLabel = formatDateRangeLabel(filters);
  const hasAnyActivity = generalLedger.accounts.some(
    (section) => section.entries.length > 0,
  );
  const visibleTransactionIds = new Set(
    views.flatMap((view) => view.entries.map((entry) => entry.transactionId)),
  );
  const showOpeningBalance = filters.from !== null;
  const accountCount = hasActiveFilters
    ? `${views.length} of ${generalLedger.accounts.length}`
    : `${generalLedger.accounts.length}`;

  return (
    <div className="mx-auto flex w-full max-w-5xl flex-1 flex-col py-10 sm:py-14">
      <BookBackLink businessId={businessId} />
      {transactions.length > 0 ? (
        <BookNav businessId={businessId} activeBookId="general-ledger" />
      ) : null}

      <section className="mt-6 flex flex-col gap-6 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <p className="text-[12px] font-medium uppercase tracking-[0.16em] text-eyebrow">
            Accounting
          </p>
          <h1 className="mt-3 font-display text-[clamp(2.1rem,5vw,3.1rem)] leading-[1.05] tracking-[-0.02em]">
            General ledger
          </h1>
          <p className="mt-3 max-w-xl text-[15px] leading-6 text-muted">
            Every account for {generalLedger.business.name}, with its entries in
            date order and a running balance. Period totals cover the selected
            dates; closing balances include all earlier activity.
          </p>
        </div>
      </section>

      <form
        method="get"
        action={`/businesses/${businessId}/general-ledger`}
        className="mt-8 grid gap-4 rounded-xl border border-border bg-surface p-4 sm:grid-cols-2 lg:grid-cols-5"
      >
        <BookDateFilterFields idPrefix="general-ledger" filters={filters} />
        <div>
          <label
            htmlFor="general-ledger-account"
            className="block text-xs font-medium uppercase tracking-[0.12em] text-subtle"
          >
            Account
          </label>
          <select
            id="general-ledger-account"
            name="accountId"
            defaultValue={filters.accountId}
            className={`${fieldClass(false)} mt-1.5`}
          >
            <option value="all">All accounts</option>
            {generalLedger.accounts.map((section) => (
              <option key={section.account.id} value={section.account.id}>
                {section.account.code} · {section.account.name}
              </option>
            ))}
          </select>
        </div>
        <div>
          <label
            htmlFor="general-ledger-account-type"
            className="block text-xs font-medium uppercase tracking-[0.12em] text-subtle"
          >
            Account type
          </label>
          <select
            id="general-ledger-account-type"
            name="accountType"
            defaultValue={filters.accountType}
            className={`${fieldClass(false)} mt-1.5`}
          >
            {ACCOUNT_TYPES.map((option) => (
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

      <section aria-labelledby="general-ledger-summary-heading" className="mt-8">
        <BookSectionHeader
          headingId="general-ledger-summary-heading"
          title="Summary"
          meta={`Selected period: ${periodLabel}`}
        />
        <dl className="mt-4 grid gap-3 sm:grid-cols-2">
          <SummaryCard
            label="Period debits"
            value={totals.periodDebits}
            hint={`Shown accounts only · ${periodLabel}`}
          />
          <SummaryCard
            label="Period credits"
            value={totals.periodCredits}
            hint={`Shown accounts only · ${periodLabel}`}
          />
        </dl>
        <p className="mt-3 text-sm text-muted">
          When you filter to one account or one account type, period debits and
          period credits cover only the shown accounts. They may not be equal.
        </p>
      </section>

      <section aria-labelledby="general-ledger-accounts-heading" className="mt-10">
        <BookSectionHeader
          headingId="general-ledger-accounts-heading"
          title="Accounts"
          meta={`${accountCount} ${generalLedger.accounts.length === 1 ? "account" : "accounts"}`}
        />

        {generalLedger.accounts.length === 0 ? (
          <BookEmptyState
            title="No accounts yet"
            message="Accounts will appear here when a business is created."
          />
        ) : views.length === 0 ? (
          <BookEmptyState
            title="No matching accounts"
            message="Try another account or account type."
            clearHref={clearHref}
          />
        ) : !hasAnyActivity && !hasActiveFilters ? (
          <BookEmptyState
            title="No ledger activity yet"
            message="Recorded transactions will appear here under their accounts."
          />
        ) : (
          <GeneralLedgerTable
            views={views}
            transactions={transactions}
            initialSelectedTransactionId={
              selectedTransactionId !== null &&
              visibleTransactionIds.has(selectedTransactionId)
                ? selectedTransactionId
                : null
            }
            showOpeningBalance={showOpeningBalance}
          />
        )}
      </section>
    </div>
  );
}
