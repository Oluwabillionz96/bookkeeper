import type { Metadata } from "next";
import { Suspense } from "react";

import { PurchasesBookSkeleton } from "@/components/purchases-book/purchases-book-skeleton";
import { PurchasesBookView } from "@/components/purchases-book/purchases-book-view";
import {
  type PurchasesBookFilters,
  type PurchasesBookPurchaseTypeFilter,
} from "@/libs/purchases-book";
import { toParamValue } from "@/libs/search-params";

export const metadata: Metadata = {
  title: "Purchases book | Bookkeeper",
  description: "Purchases recorded for your business, split into cash and credit.",
};

export const instant = false;

type PurchasesBookPageProps = PageProps<"/businesses/[businessId]/purchases-book">;

type SearchParamValue = string | string[] | undefined;

function toPurchaseTypeFilter(
  value: SearchParamValue,
): PurchasesBookPurchaseTypeFilter {
  return value === "cash" || value === "credit" ? value : "all";
}

export default async function PurchasesBookPage({
  params,
  searchParams,
}: PurchasesBookPageProps) {
  const query = await searchParams;
  const filters: PurchasesBookFilters = {
    from: toParamValue(query.from),
    to: toParamValue(query.to),
    purchaseType: toPurchaseTypeFilter(query.purchaseType),
  };
  const selectedTransactionId = toParamValue(query.transactionId);

  return (
    <Suspense fallback={<PurchasesBookSkeleton />}>
      <PurchasesBookView
        params={params}
        filters={filters}
        selectedTransactionId={selectedTransactionId}
      />
    </Suspense>
  );
}
