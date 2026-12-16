import { ArrowLeft, ArrowRight, Plus, Wallet } from "lucide-react";
import Link from "next/link";

import { getBusinessDashboard } from "@/app/businesses/actions";
import { BookCard } from "@/components/books/book-card";
import { SummaryCard } from "@/components/books/summary-card";
import { RecordWithAiButton } from "@/components/conversations/record-with-ai-button";
import { RecentTransactions } from "@/components/dashboard/recent-transactions";
import { BOOKS } from "@/libs/books";

type BusinessDashboardProps = {
  params: Promise<{ businessId: string }>;
};

export async function BusinessDashboard({ params }: BusinessDashboardProps) {
  const { businessId } = await params;
  const dashboard = await getBusinessDashboard(businessId);
  const {
    business,
    cashBalance,
    bankBalance,
    totalSales,
    totalExpenses,
    hasMoreTransactions,
  } = dashboard;
  const hasTransactions = dashboard.recentTransactions.length > 0;
  const summaryCards = [
    { label: "Cash balance", value: cashBalance },
    { label: "Bank balance", value: bankBalance },
    { label: "Total sales", value: totalSales },
    { label: "Total expenses", value: totalExpenses },
  ].filter((card) => card.value !== 0);

  return (
    <div className="mx-auto flex w-full max-w-5xl flex-1 flex-col py-14">
      <Link
        href="/businesses"
        className="inline-flex w-fit items-center gap-1.5 rounded-md text-sm font-medium text-muted transition hover:text-foreground focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-primary/25"
      >
        <ArrowLeft className="h-4 w-4" aria-hidden="true" />
        Back to businesses
      </Link>

      <section className="mt-6 flex flex-col gap-6 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <p className="text-[12px] font-medium uppercase tracking-[0.16em] text-eyebrow">
            Business dashboard
          </p>
          <h1 className="mt-3 font-display text-[clamp(2.4rem,6vw,3.8rem)] leading-[1.05] tracking-[-0.02em]">
            {business.name}
          </h1>
        </div>
        <div className="flex w-full flex-col gap-2 sm:w-auto sm:flex-row sm:items-center">
          <RecordWithAiButton businessId={business.id} />
          <Link
            href={`/businesses/${business.id}/transactions/new`}
            className="inline-flex w-full shrink-0 items-center justify-center gap-2 rounded-lg bg-primary min-h-11 px-4 py-3 text-sm font-medium text-primary-foreground transition hover:bg-primary-hover focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-primary/25 sm:w-auto"
          >
            <Plus className="h-4 w-4" aria-hidden="true" />
            Record transaction
          </Link>
        </div>
      </section>

      {summaryCards.length > 0 ? (
        <section aria-labelledby="financial-summary-heading" className="mt-8">
          <h2 id="financial-summary-heading" className="sr-only">
            Financial summary
          </h2>
          <dl className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
            {summaryCards.map((card) => (
              <SummaryCard
                key={card.label}
                label={card.label}
                value={card.value}
              />
            ))}
          </dl>
        </section>
      ) : null}

      <section aria-labelledby="recent-transactions-heading" className="mt-10">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <h2
            id="recent-transactions-heading"
            className="font-display text-[1.35rem] leading-tight tracking-[-0.01em]"
          >
            Recent transactions
          </h2>
          {hasMoreTransactions ? (
            <Link
              href={`/businesses/${business.id}/transactions`}
              className="inline-flex items-center gap-1.5 rounded-md text-sm font-medium text-muted transition hover:text-foreground focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-primary/25"
            >
              View all
              <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
            </Link>
          ) : null}
        </div>

        {hasTransactions ? (
          <RecentTransactions transactions={dashboard.recentTransactions} />
        ) : (
          <div className="mt-4 rounded-xl border border-dashed border-border-strong bg-surface-muted px-6 py-8">
            <h3 className="font-display text-[1.2rem] leading-tight tracking-[-0.01em]">
              No transactions yet
            </h3>
            <p className="mt-1.5 max-w-md text-sm leading-6 text-muted">
              Record your first transaction to start seeing balances and
              activity here. If you already have cash, bank balances, or unpaid
              customer and supplier balances, add them first.
            </p>
            <Link
              href={`/businesses/${business.id}/opening-balances`}
              className="mt-4 inline-flex min-h-11 items-center justify-center gap-2 rounded-lg border border-border bg-surface px-4 py-3 text-sm font-medium text-foreground transition hover:bg-surface-muted focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-primary/25"
            >
              <Wallet className="h-4 w-4" aria-hidden="true" />
              Add opening balances
            </Link>
          </div>
        )}
      </section>

      {hasTransactions ? (
        <section aria-labelledby="books-heading" className="mt-10">
          <div className="flex flex-wrap items-end justify-between gap-3">
            <div>
              <h2
                id="books-heading"
                className="font-display text-[1.35rem] leading-tight tracking-[-0.01em]"
              >
                Books
              </h2>
              <p className="mt-1 text-sm text-muted">
                Open a book to see the records behind your numbers.
              </p>
            </div>
          </div>
          <div className="mt-4 grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
            {BOOKS.map((book) => (
              <BookCard key={book.id} book={book} businessId={business.id} />
            ))}
          </div>
        </section>
      ) : null}
    </div>
  );
}
