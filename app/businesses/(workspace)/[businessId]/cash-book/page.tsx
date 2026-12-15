import type { Metadata } from "next";
import { Suspense } from "react";

import { CashBookSkeleton } from "@/components/cash-book/cash-book-skeleton";
import { CashBookView } from "@/components/cash-book/cash-book-view";
import {
  type CashBookAccountFilter,
  type CashBookFilters,
  type CashBookMoneyFilter,
} from "@/libs/cash-book";

export const metadata: Metadata = {
  title: "Cash book | Bookkeeper",
  description: "Money received, money paid, and running balances for your business.",
};

export const instant = false;

type CashBookPageProps = PageProps<"/businesses/[businessId]/cash-book">;

type SearchParamValue = string | string[] | undefined;

function toParamValue(value: SearchParamValue) {
  return typeof value === "string" && value.length > 0 ? value : null;
}

function toAccountFilter(value: SearchParamValue): CashBookAccountFilter {
  return value === "cash" || value === "bank" ? value : "all";
}

function toMoneyFilter(value: SearchParamValue): CashBookMoneyFilter {
  return value === "received" || value === "paid" ? value : "all";
}

export default async function CashBookPage({
  params,
  searchParams,
}: CashBookPageProps) {
  const query = await searchParams;
  const filters: CashBookFilters = {
    from: toParamValue(query.from),
    to: toParamValue(query.to),
    account: toAccountFilter(query.account),
    money: toMoneyFilter(query.money),
  };
  const selectedTransactionId = toParamValue(query.transactionId);

  return (
    <Suspense fallback={<CashBookSkeleton />}>
      <CashBookView
        params={params}
        filters={filters}
        selectedTransactionId={selectedTransactionId}
      />
    </Suspense>
  );
}
