import { formatDateRangeLabel, formatNaira } from "@/libs/format";
import type { IncomeStatement } from "@/libs/income-statement";

type IncomeStatementTableProps = {
  report: IncomeStatement;
};

function deductionAmount(amount: number) {
  return amount === 0 ? 0 : -amount;
}

function AccountLineRow({
  code,
  name,
  amount,
}: {
  code: string;
  name: string;
  amount: number;
}) {
  return (
    <tr className="transition hover:bg-surface-muted">
      <td className="whitespace-nowrap px-4 py-3 text-muted tabular-nums">
        {code}
      </td>
      <td className="px-4 py-3 font-medium text-foreground">{name}</td>
      <td className="whitespace-nowrap px-4 py-3 text-right font-medium tabular-nums">
        {formatNaira(amount)}
      </td>
    </tr>
  );
}

function SubtotalRow({ label, amount }: { label: string; amount: number }) {
  return (
    <tr className="bg-surface-muted/30 font-medium">
      <th scope="row" colSpan={2} className="px-4 py-3 text-left">
        {label}
      </th>
      <td className="whitespace-nowrap px-4 py-3 text-right tabular-nums">
        {formatNaira(amount)}
      </td>
    </tr>
  );
}

export function IncomeStatementTable({ report }: IncomeStatementTableProps) {
  const periodLabel = formatDateRangeLabel({
    from: report.from,
    to: report.to,
  });

  return (
    <div className="mt-4 overflow-hidden rounded-xl border border-border bg-surface">
      <div className="overflow-x-auto">
        <table className="w-full min-w-[560px] border-collapse text-sm">
          <caption className="sr-only">
            Income statement for {report.business.name} from {periodLabel}
          </caption>
          <thead className="border-b border-border bg-surface-muted text-left text-[11px] uppercase tracking-[0.12em] text-subtle">
            <tr>
              <th scope="col" className="px-4 py-3 font-medium">
                Code
              </th>
              <th scope="col" className="px-4 py-3 font-medium">
                Account
              </th>
              <th scope="col" className="px-4 py-3 text-right font-medium">
                Amount
              </th>
            </tr>
          </thead>
          <tbody className="divide-y divide-border">
            <tr className="bg-surface-muted/60">
              <th
                scope="colgroup"
                colSpan={3}
                className="px-4 py-2.5 text-left text-[11px] font-medium uppercase tracking-[0.12em] text-subtle"
              >
                Revenue
              </th>
            </tr>
            <AccountLineRow
              code="4001"
              name="Sales Revenue"
              amount={report.salesRevenue}
            />
            <AccountLineRow
              code="4002"
              name="Sales Returns"
              amount={deductionAmount(report.salesReturns)}
            />
            {report.otherRevenueLines.map((line) => (
              <AccountLineRow
                key={line.accountId}
                code={line.code}
                name={line.name}
                amount={line.amount}
              />
            ))}
            <SubtotalRow label="Net revenue" amount={report.netRevenue} />
            {report.otherRevenueLines.length > 0 ? (
              <SubtotalRow label="Total revenue" amount={report.totalRevenue} />
            ) : null}

            <tr className="bg-surface-muted/60">
              <th
                scope="colgroup"
                colSpan={3}
                className="px-4 py-2.5 text-left text-[11px] font-medium uppercase tracking-[0.12em] text-subtle"
              >
                Expenses
              </th>
            </tr>
            <AccountLineRow
              code="5101"
              name="Business Expenses"
              amount={report.businessExpenses}
            />
            {report.otherExpenseLines.map((line) => (
              <AccountLineRow
                key={line.accountId}
                code={line.code}
                name={line.name}
                amount={line.amount}
              />
            ))}
            <SubtotalRow label="Total expenses" amount={report.totalExpenses} />

            <tr className="bg-surface-muted/60">
              <th
                scope="colgroup"
                colSpan={3}
                className="px-4 py-2.5 text-left text-[11px] font-medium uppercase tracking-[0.12em] text-subtle"
              >
                Purchases (inventory cost not adjusted)
              </th>
            </tr>
            <AccountLineRow
              code="5001"
              name="Purchases"
              amount={report.purchases}
            />
            <AccountLineRow
              code="5002"
              name="Purchase Returns"
              amount={deductionAmount(report.purchaseReturns)}
            />
            <SubtotalRow label="Net purchases" amount={report.netPurchases} />
          </tbody>
          <tfoot className="border-t-2 border-border bg-surface-muted/60 font-medium">
            <tr>
              <th scope="row" colSpan={2} className="px-4 py-3 text-left">
                Preliminary financial result
              </th>
              <td className="whitespace-nowrap px-4 py-3 text-right tabular-nums">
                {formatNaira(report.preliminaryResult)}
              </td>
            </tr>
          </tfoot>
        </table>
      </div>
    </div>
  );
}
