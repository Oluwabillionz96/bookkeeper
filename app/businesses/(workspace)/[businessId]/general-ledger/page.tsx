import type { Metadata } from "next";
import { Suspense } from "react";

import { GeneralLedgerSkeleton } from "@/components/general-ledger/general-ledger-skeleton";
import { GeneralLedgerView } from "@/components/general-ledger/general-ledger-view";
import type {
  GeneralLedgerAccountType,
  GeneralLedgerFilters,
} from "@/libs/general-ledger";
import { toParamValue } from "@/libs/search-params";

export const metadata: Metadata = {
  title: "General ledger | Bookkeeper",
  description:
    "Every account with its entries in date order and a running balance.",
};

export const instant = false;

type GeneralLedgerPageProps =
  PageProps<"/businesses/[businessId]/general-ledger">;

type SearchParamValue = string | string[] | undefined;

const ACCOUNT_TYPES: GeneralLedgerAccountType[] = [
  "asset",
  "liability",
  "equity",
  "income",
  "expense",
];

function toAccountTypeFilter(
  value: SearchParamValue,
): GeneralLedgerFilters["accountType"] {
  return typeof value === "string" &&
    (ACCOUNT_TYPES as string[]).includes(value)
    ? (value as GeneralLedgerAccountType)
    : "all";
}

export default async function GeneralLedgerPage({
  params,
  searchParams,
}: GeneralLedgerPageProps) {
  const query = await searchParams;
  const accountId = toParamValue(query.accountId);
  const filters: GeneralLedgerFilters = {
    from: toParamValue(query.from),
    to: toParamValue(query.to),
    accountId: accountId ?? "all",
    accountType: toAccountTypeFilter(query.accountType),
  };
  const selectedTransactionId = toParamValue(query.transactionId);

  return (
    <Suspense fallback={<GeneralLedgerSkeleton />}>
      <GeneralLedgerView
        params={params}
        filters={filters}
        selectedTransactionId={selectedTransactionId}
      />
    </Suspense>
  );
}
