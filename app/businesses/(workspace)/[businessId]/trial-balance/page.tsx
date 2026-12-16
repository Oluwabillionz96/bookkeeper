import type { Metadata } from "next";
import { Suspense } from "react";

import { TrialBalanceSkeleton } from "@/components/trial-balance/trial-balance-skeleton";
import { TrialBalanceView } from "@/components/trial-balance/trial-balance-view";
import { toParamValue } from "@/libs/search-params";
import { resolveTrialBalanceAsOfDate } from "@/libs/trial-balance";

export const metadata: Metadata = {
  title: "Trial balance | Bookkeeper",
  description:
    "Account closing balances as of a date, with total debits and credits side by side.",
};

export const instant = false;

type TrialBalancePageProps =
  PageProps<"/businesses/[businessId]/trial-balance">;

export default async function TrialBalancePage({
  params,
  searchParams,
}: TrialBalancePageProps) {
  const query = await searchParams;
  const asOf = resolveTrialBalanceAsOfDate(toParamValue(query.asOf));
  const showAll = toParamValue(query.showAll);
  const includeZeroBalances = showAll === "1" || showAll === "true";

  return (
    <Suspense fallback={<TrialBalanceSkeleton />}>
      <TrialBalanceView
        params={params}
        filters={{ asOf, includeZeroBalances }}
      />
    </Suspense>
  );
}
