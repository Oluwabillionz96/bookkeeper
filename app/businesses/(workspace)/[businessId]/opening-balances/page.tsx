import type { Metadata } from "next";
import { redirect } from "next/navigation";

import { getBusinessDashboard } from "@/app/businesses/actions";
import { BookBackLink } from "@/components/books/book-back-link";
import { OpeningBalancesForm } from "@/components/opening-balances/opening-balances-form";

export const metadata: Metadata = {
  title: "Add opening balances | Bookkeeper",
  description:
    "Record what the business already had before its first transaction.",
};

export const instant = false;

type OpeningBalancesPageProps = {
  params: Promise<{ businessId: string }>;
};

export default async function OpeningBalancesPage({
  params,
}: OpeningBalancesPageProps) {
  const { businessId } = await params;
  const dashboard = await getBusinessDashboard(businessId);

  if (dashboard.recentTransactions.length > 0) {
    redirect(`/businesses/${businessId}`);
  }

  return (
    <div className="mx-auto flex w-full max-w-2xl flex-1 flex-col py-10 sm:py-14">
      <BookBackLink businessId={businessId} />
      <p className="mt-6 text-[12px] font-medium uppercase tracking-[0.16em] text-eyebrow">
        Starting point
      </p>
      <h1 className="mt-3 font-display text-[clamp(2.1rem,5vw,3.1rem)] leading-[1.05] tracking-[-0.02em]">
        Add opening balances
      </h1>
      <p className="mt-3 max-w-xl text-[15px] leading-6 text-muted">
        Enter what {dashboard.business.name} already had before its first
        transaction. Opening balances can only be added while the business has
        no transactions.
      </p>

      <OpeningBalancesForm businessId={businessId} />
    </div>
  );
}
