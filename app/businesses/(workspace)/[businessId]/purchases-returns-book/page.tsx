import type { Metadata } from "next";
import { Suspense } from "react";

import { PurchasesReturnsBookSkeleton } from "@/components/purchases-returns-book/purchases-returns-book-skeleton";
import { PurchasesReturnsBookView } from "@/components/purchases-returns-book/purchases-returns-book-view";
import {
  type PurchasesReturnsBookFilters,
  type PurchasesReturnsBookReturnTypeFilter,
} from "@/libs/purchases-returns-book";
import { toParamValue } from "@/libs/search-params";

export const metadata: Metadata = {
  title: "Purchases returns book | Bookkeeper",
  description:
    "Purchase returns recorded for your business, split into cash refunds, bank refunds, and supplier credits.",
};

export const instant = false;

type PurchasesReturnsBookPageProps =
  PageProps<"/businesses/[businessId]/purchases-returns-book">;

type SearchParamValue = string | string[] | undefined;

function toReturnTypeFilter(
  value: SearchParamValue,
): PurchasesReturnsBookReturnTypeFilter {
  return value === "cash" || value === "bank" || value === "supplier"
    ? value
    : "all";
}

export default async function PurchasesReturnsBookPage({
  params,
  searchParams,
}: PurchasesReturnsBookPageProps) {
  const query = await searchParams;
  const filters: PurchasesReturnsBookFilters = {
    from: toParamValue(query.from),
    to: toParamValue(query.to),
    returnType: toReturnTypeFilter(query.returnType),
  };
  const selectedTransactionId = toParamValue(query.transactionId);

  return (
    <Suspense fallback={<PurchasesReturnsBookSkeleton />}>
      <PurchasesReturnsBookView
        params={params}
        filters={filters}
        selectedTransactionId={selectedTransactionId}
      />
    </Suspense>
  );
}
