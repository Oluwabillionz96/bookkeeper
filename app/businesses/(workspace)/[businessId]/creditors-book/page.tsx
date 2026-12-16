import type { Metadata } from "next";
import { Suspense } from "react";

import { CreditorsBookSkeleton } from "@/components/creditors/creditors-book-skeleton";
import { CreditorsBookView } from "@/components/creditors/creditors-book-view";
import type {
  CreditorsFilters,
  CreditorsStatusFilter,
} from "@/libs/creditors";
import { toParamValue } from "@/libs/search-params";

export const metadata: Metadata = {
  title: "Creditors book | Bookkeeper",
  description:
    "Supplier payables, credit purchases, payments, returns, and outstanding balances for your business.",
};

export const instant = false;

type CreditorsBookPageProps = PageProps<"/businesses/[businessId]/creditors-book">;

type SearchParamValue = string | string[] | undefined;

function toStatusFilter(value: SearchParamValue): CreditorsStatusFilter {
  return value === "outstanding" || value === "settled" || value === "debit"
    ? value
    : "all";
}

export default async function CreditorsBookPage({
  params,
  searchParams,
}: CreditorsBookPageProps) {
  const query = await searchParams;
  const filters: CreditorsFilters = {
    from: toParamValue(query.from),
    to: toParamValue(query.to),
    supplier: toParamValue(query.supplier) ?? "all",
    status: toStatusFilter(query.status),
  };
  const selectedTransactionId = toParamValue(query.transactionId);

  return (
    <Suspense fallback={<CreditorsBookSkeleton />}>
      <CreditorsBookView
        params={params}
        filters={filters}
        selectedTransactionId={selectedTransactionId}
      />
    </Suspense>
  );
}
