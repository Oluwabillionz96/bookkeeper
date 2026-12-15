import type { Metadata } from "next";
import { Suspense } from "react";

import { SalesBookSkeleton } from "@/components/sales-book/sales-book-skeleton";
import { SalesBookView } from "@/components/sales-book/sales-book-view";
import {
  type SalesBookFilters,
  type SalesBookSaleTypeFilter,
} from "@/libs/sales-book";
import { toParamValue } from "@/libs/search-params";

export const metadata: Metadata = {
  title: "Sales book | Bookkeeper",
  description: "Sales recorded for your business, split into cash and credit.",
};

export const instant = false;

type SalesBookPageProps = PageProps<"/businesses/[businessId]/sales-book">;

type SearchParamValue = string | string[] | undefined;

function toSaleTypeFilter(value: SearchParamValue): SalesBookSaleTypeFilter {
  return value === "cash" || value === "credit" ? value : "all";
}

export default async function SalesBookPage({
  params,
  searchParams,
}: SalesBookPageProps) {
  const query = await searchParams;
  const filters: SalesBookFilters = {
    from: toParamValue(query.from),
    to: toParamValue(query.to),
    saleType: toSaleTypeFilter(query.saleType),
  };
  const selectedTransactionId = toParamValue(query.transactionId);

  return (
    <Suspense fallback={<SalesBookSkeleton />}>
      <SalesBookView
        params={params}
        filters={filters}
        selectedTransactionId={selectedTransactionId}
      />
    </Suspense>
  );
}
