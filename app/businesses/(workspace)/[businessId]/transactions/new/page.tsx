import { ArrowLeft } from "lucide-react";
import type { Metadata } from "next";
import Link from "next/link";

import {
  getBusinessDashboard,
  getCustomers,
  getSuppliers,
} from "@/app/businesses/actions";
import { TransactionForm } from "@/components/transactions/transaction-form";

export const metadata: Metadata = {
  title: "Record a transaction | Bookkeeper",
  description: "Record a sale, purchase, expense, or payment for your business.",
};

export const instant = false;

export default async function NewTransactionPage({
  params,
}: PageProps<"/businesses/[businessId]/transactions/new">) {
  const { businessId } = await params;
  const [dashboard, customers, suppliers] = await Promise.all([
    getBusinessDashboard(businessId),
    getCustomers(businessId),
    getSuppliers(businessId),
  ]);

  return (
    <div className="mx-auto flex w-full max-w-2xl flex-1 flex-col py-10 sm:py-14">
      <Link
        href={`/businesses/${businessId}`}
        className="inline-flex w-fit items-center gap-1.5 rounded-md text-sm font-medium text-muted transition hover:text-foreground focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-primary/25"
      >
        <ArrowLeft className="h-4 w-4" aria-hidden="true" />
        Back to dashboard
      </Link>

      <div className="mt-6">
        <p className="text-[12px] font-medium uppercase tracking-[0.16em] text-eyebrow">
          New transaction
        </p>
        <h1 className="mt-3 font-display text-[clamp(2.1rem,5vw,3.1rem)] leading-[1.05] tracking-[-0.02em]">
          Record a transaction
        </h1>
        <p className="mt-3 max-w-xl text-[15px] leading-6 text-muted">
          Add what happened for {dashboard.business.name}. We&apos;ll update the
          books for you.
        </p>
      </div>

      <TransactionForm
        businessId={businessId}
        customers={customers.map((customer) => ({
          id: customer.id,
          name: customer.name,
        }))}
        suppliers={suppliers.map((supplier) => ({
          id: supplier.id,
          name: supplier.name,
        }))}
      />
    </div>
  );
}
