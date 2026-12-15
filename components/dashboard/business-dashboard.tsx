import { ArrowLeft, ArrowRight, Plus } from "lucide-react";
import Link from "next/link";

import { getBusinessDashboard } from "@/app/businesses/actions";
import { RecentTransactions } from "@/components/dashboard/recent-transactions";
import { ThemeToggle } from "@/components/theme-toggle";
import { formatNaira } from "@/libs/format";

type BusinessDashboardProps = {
  params: Promise<{ businessId: string }>;
};

type SummaryCardProps = {
  label: string;
  value: number;
};

function SummaryCard({ label, value }: SummaryCardProps) {
  return (
    <div className="rounded-xl border border-border bg-surface px-4 py-4">
      <dt className="text-[11px] font-medium uppercase tracking-[0.14em] text-subtle">
        {label}
      </dt>
      <dd className="mt-2 font-display text-[1.45rem] leading-none tracking-[-0.01em] tabular-nums">
        {formatNaira(value)}
      </dd>
    </div>
  );
}

export async function BusinessDashboard({ params }: BusinessDashboardProps) {
  const { businessId } = await params;
  const dashboard = await getBusinessDashboard(businessId);
  const { business, cashBalance, bankBalance, totalSales, totalExpenses } =
    dashboard;
  const hasTransactions = dashboard.recentTransactions.length > 0;
  const summaryCards = [
    { label: "Cash balance", value: cashBalance },
    { label: "Bank balance", value: bankBalance },
    { label: "Total sales", value: totalSales },
    { label: "Total expenses", value: totalExpenses },
  ].filter((card) => card.value !== 0);

  return (
    <main className="flex min-h-screen flex-col bg-background px-6 py-8 text-foreground sm:px-10">
      <header className="mx-auto flex w-full max-w-5xl items-center gap-2.5">
        <Link
          href="/businesses"
          aria-label="Bookkeeper — back to your businesses"
          className="flex items-center gap-2.5 rounded-lg focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-primary/25"
        >
          <span className="grid h-8 w-8 place-items-center rounded-[7px] bg-accent font-display text-[17px] font-semibold leading-none text-accent-foreground">
            B
          </span>
          <span className="font-display text-[19px] tracking-[-0.01em]">
            Bookkeeper
          </span>
        </Link>
        <div className="ml-auto">
          <ThemeToggle />
        </div>
      </header>

      <div className="mx-auto flex w-full max-w-5xl flex-1 flex-col justify-center py-14">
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
          <Link
            href={`/businesses/${business.id}/transactions/new`}
            className="inline-flex w-full shrink-0 items-center justify-center gap-2 rounded-lg bg-primary px-4 py-2.5 text-sm font-medium text-primary-foreground transition hover:bg-primary-hover focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-primary/25 sm:w-auto"
          >
            <Plus className="h-4 w-4" aria-hidden="true" />
            Record transaction
          </Link>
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

        <section
          aria-labelledby="recent-transactions-heading"
          className="mt-10"
        >
          <div className="flex flex-wrap items-center justify-between gap-3">
            <h2
              id="recent-transactions-heading"
              className="font-display text-[1.35rem] leading-tight tracking-[-0.01em]"
            >
              Recent transactions
            </h2>
            {hasTransactions ? (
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
            <RecentTransactions
              transactions={dashboard.recentTransactions}
            />
          ) : (
            <div className="mt-4 rounded-xl border border-dashed border-border-strong bg-surface-muted px-6 py-8">
              <h3 className="font-display text-[1.2rem] leading-tight tracking-[-0.01em]">
                No transactions yet
              </h3>
              <p className="mt-1.5 max-w-md text-sm leading-6 text-muted">
                Record your first transaction to start seeing balances and
                activity here.
              </p>
            </div>
          )}
        </section>
      </div>
    </main>
  );
}
