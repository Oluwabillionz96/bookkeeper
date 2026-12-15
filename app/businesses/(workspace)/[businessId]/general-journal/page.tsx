import type { Metadata } from "next";
import { Suspense } from "react";

import { GeneralJournalSkeleton } from "@/components/general-journal/general-journal-skeleton";
import { GeneralJournalView } from "@/components/general-journal/general-journal-view";
import type { GeneralJournalFilters } from "@/libs/general-journal";
import { toParamValue } from "@/libs/search-params";
import {
  transactionTypeLabels,
  type TransactionType,
} from "@/libs/transaction-display";

export const metadata: Metadata = {
  title: "General journal | Bookkeeper",
  description:
    "Every recorded transaction shown as grouped debit and credit lines.",
};

export const instant = false;

type GeneralJournalPageProps =
  PageProps<"/businesses/[businessId]/general-journal">;

type SearchParamValue = string | string[] | undefined;

const TRANSACTION_TYPES = Object.keys(
  transactionTypeLabels,
) as TransactionType[];

function toTransactionTypeFilter(
  value: SearchParamValue,
): GeneralJournalFilters["transactionType"] {
  return typeof value === "string" &&
    (TRANSACTION_TYPES as string[]).includes(value)
    ? (value as TransactionType)
    : "all";
}

export default async function GeneralJournalPage({
  params,
  searchParams,
}: GeneralJournalPageProps) {
  const query = await searchParams;
  const filters: GeneralJournalFilters = {
    from: toParamValue(query.from),
    to: toParamValue(query.to),
    transactionType: toTransactionTypeFilter(query.transactionType),
  };
  const selectedTransactionId = toParamValue(query.transactionId);

  return (
    <Suspense fallback={<GeneralJournalSkeleton />}>
      <GeneralJournalView
        params={params}
        filters={filters}
        selectedTransactionId={selectedTransactionId}
      />
    </Suspense>
  );
}
