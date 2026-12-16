import Link from "next/link";

import { formatDate, formatNaira } from "@/libs/format";
import {
  getCreditorStatusLabel,
  getCreditorsSupplierHref,
  type CreditorAccountView,
  type CreditorsFilters,
} from "@/libs/creditors";

type CreditorsAccountsTableProps = {
  views: CreditorAccountView[];
  businessId: string;
  filters: CreditorsFilters;
};

export function CreditorsAccountsTable({
  views,
  businessId,
  filters,
}: CreditorsAccountsTableProps) {
  return (
    <div className="mt-4 overflow-hidden rounded-xl border border-border bg-surface">
      <div className="overflow-x-auto">
        <table className="w-full min-w-[860px] border-collapse text-sm">
          <caption className="sr-only">
            Suppliers with payable activity and balances
          </caption>
          <thead className="border-b border-border bg-surface-muted text-left text-[11px] uppercase tracking-[0.12em] text-subtle">
            <tr>
              <th scope="col" className="px-4 py-3 font-medium">
                Supplier
              </th>
              <th
                scope="col"
                className="px-4 py-3 text-right font-medium text-success-text"
              >
                Credit purchases
              </th>
              <th scope="col" className="px-4 py-3 text-right font-medium">
                Payments
              </th>
              <th scope="col" className="px-4 py-3 text-right font-medium">
                Outstanding balance
              </th>
              <th scope="col" className="px-4 py-3 font-medium">
                Status
              </th>
              <th scope="col" className="px-4 py-3 font-medium">
                Last activity
              </th>
            </tr>
          </thead>
          <tbody className="divide-y divide-border">
            {views.map((view) => {
              const { account } = view;

              return (
                <tr
                  key={account.id}
                  className="transition hover:bg-surface-muted"
                >
                  <td className="px-4 py-4">
                    <Link
                      href={getCreditorsSupplierHref(
                        businessId,
                        filters,
                        account.id,
                      )}
                      className="font-medium text-foreground underline-offset-4 hover:underline focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-primary/25"
                    >
                      {account.name}
                    </Link>
                  </td>
                  <td className="whitespace-nowrap px-4 py-4 text-right font-medium tabular-nums text-success-text">
                    {formatNaira(view.periodCreditPurchases)}
                  </td>
                  <td className="whitespace-nowrap px-4 py-4 text-right font-medium tabular-nums text-muted">
                    {formatNaira(view.periodPayments)}
                  </td>
                  <td className="whitespace-nowrap px-4 py-4 text-right font-medium tabular-nums text-foreground">
                    {formatNaira(view.closingBalance)}
                  </td>
                  <td className="whitespace-nowrap px-4 py-4">
                    <span className="inline-flex items-center rounded-full border border-border bg-surface-muted px-2.5 py-1 text-[11px] font-medium text-muted">
                      {getCreditorStatusLabel(view.status)}
                    </span>
                  </td>
                  <td className="whitespace-nowrap px-4 py-4 text-muted">
                    {view.lastActivityDate
                      ? formatDate(view.lastActivityDate)
                      : "—"}
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
    </div>
  );
}
