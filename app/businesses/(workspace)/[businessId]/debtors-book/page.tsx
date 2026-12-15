import type { Metadata } from "next";
import { Suspense } from "react";

import { DebtorsBookSkeleton } from "@/components/debtors/debtors-book-skeleton";
import { DebtorsBookView } from "@/components/debtors/debtors-book-view";
import type {
  DebtorsFilters,
  DebtorsStatusFilter,
} from "@/libs/debtors";
import { toParamValue } from "@/libs/search-params";

export const metadata: Metadata = {
  title: "Debtors book | Bookkeeper",
  description:
    "Customer receivables, credit sales, repayments, and outstanding balances for your business.",
};

export const instant = false;

type DebtorsBookPageProps = PageProps<"/businesses/[businessId]/debtors-book">;

type SearchParamValue = string | string[] | undefined;

function toStatusFilter(value: SearchParamValue): DebtorsStatusFilter {
  return value === "outstanding" || value === "settled" || value === "credit"
    ? value
    : "all";
}

export default async function DebtorsBookPage({
  params,
  searchParams,
}: DebtorsBookPageProps) {
  const query = await searchParams;
  const filters: DebtorsFilters = {
    from: toParamValue(query.from),
    to: toParamValue(query.to),
    customer: toParamValue(query.customer) ?? "all",
    status: toStatusFilter(query.status),
  };
  const selectedTransactionId = toParamValue(query.transactionId);

  return (
    <Suspense fallback={<DebtorsBookSkeleton />}>
      <DebtorsBookView
        params={params}
        filters={filters}
        selectedTransactionId={selectedTransactionId}
      />
    </Suspense>
  );
}
