import type { Metadata } from "next";
import { Suspense } from "react";

import { SalesReturnsBookSkeleton } from "@/components/sales-returns-book/sales-returns-book-skeleton";
import { SalesReturnsBookView } from "@/components/sales-returns-book/sales-returns-book-view";
import {
  type SalesReturnsBookFilters,
  type SalesReturnsBookReturnTypeFilter,
} from "@/libs/sales-returns-book";
import { toParamValue } from "@/libs/search-params";

export const metadata: Metadata = {
  title: "Sales returns book | Bookkeeper",
  description:
    "Sales returns recorded for your business, split into cash refunds, bank refunds, and credit adjustments.",
};

export const instant = false;

type SalesReturnsBookPageProps =
  PageProps<"/businesses/[businessId]/sales-returns-book">;

type SearchParamValue = string | string[] | undefined;

function toReturnTypeFilter(
  value: SearchParamValue,
): SalesReturnsBookReturnTypeFilter {
  return value === "cash" || value === "bank" || value === "credit"
    ? value
    : "all";
}

export default async function SalesReturnsBookPage({
  params,
  searchParams,
}: SalesReturnsBookPageProps) {
  const query = await searchParams;
  const filters: SalesReturnsBookFilters = {
    from: toParamValue(query.from),
    to: toParamValue(query.to),
    returnType: toReturnTypeFilter(query.returnType),
  };
  const selectedTransactionId = toParamValue(query.transactionId);

  return (
    <Suspense fallback={<SalesReturnsBookSkeleton />}>
      <SalesReturnsBookView
        params={params}
        filters={filters}
        selectedTransactionId={selectedTransactionId}
      />
    </Suspense>
  );
}
