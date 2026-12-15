import type { Metadata } from "next";
import { Suspense } from "react";

import { BusinessDashboard } from "@/components/dashboard/business-dashboard";
import { BusinessDashboardSkeleton } from "@/components/dashboard/business-dashboard-skeleton";

export const metadata: Metadata = {
  title: "Business dashboard | Bookkeeper",
  description: "Balances, activity, and recent transactions for your business.",
};

export const instant = false;

export default function BusinessPage({
  params,
}: PageProps<"/businesses/[businessId]">) {
  return (
    <Suspense fallback={<BusinessDashboardSkeleton />}>
      <BusinessDashboard params={params} />
    </Suspense>
  );
}
