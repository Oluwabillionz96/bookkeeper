import type { Metadata } from "next";
import { Suspense } from "react";

import { IncomeStatementSkeleton } from "@/components/income-statement/income-statement-skeleton";
import { IncomeStatementView } from "@/components/income-statement/income-statement-view";
import type { IncomeStatementFilters } from "@/libs/income-statement";
import { toParamValue } from "@/libs/search-params";

export const metadata: Metadata = {
  title: "Income statement | Bookkeeper",
  description:
    "Revenue, expenses, purchases, and a preliminary financial result for a selected period.",
};

export const instant = false;

type IncomeStatementPageProps =
  PageProps<"/businesses/[businessId]/income-statement">;

export default async function IncomeStatementPage({
  params,
  searchParams,
}: IncomeStatementPageProps) {
  const query = await searchParams;
  const filters: IncomeStatementFilters = {
    from: toParamValue(query.from),
    to: toParamValue(query.to),
  };

  return (
    <Suspense fallback={<IncomeStatementSkeleton />}>
      <IncomeStatementView params={params} filters={filters} />
    </Suspense>
  );
}
