import { formatDateInput, formatNaira } from "@/libs/format";
import type { TrialBalance } from "@/libs/trial-balance";

type TrialBalanceTableProps = {
  report: TrialBalance;
};

export function TrialBalanceTable({ report }: TrialBalanceTableProps) {
  return (
    <div className="mt-4 overflow-hidden rounded-xl border border-border bg-surface">
      <div className="overflow-x-auto">
        <table className="w-full min-w-[640px] border-collapse text-sm">
          <caption className="sr-only">
            Account closing balances as of {formatDateInput(report.asOf)}
          </caption>
          <thead className="border-b border-border bg-surface-muted text-left text-[11px] uppercase tracking-[0.12em] text-subtle">
            <tr>
              <th scope="col" className="px-4 py-3 font-medium">
                Code
              </th>
              <th scope="col" className="px-4 py-3 font-medium">
                Account name
              </th>
              <th
                scope="col"
                className="px-4 py-3 text-right font-medium"
              >
                Debit balance
              </th>
              <th
                scope="col"
                className="px-4 py-3 text-right font-medium"
              >
                Credit balance
              </th>
            </tr>
          </thead>
          <tbody className="divide-y divide-border">
            {report.rows.map((row) => (
              <tr
                key={row.accountId}
                className="transition hover:bg-surface-muted"
              >
                <td className="whitespace-nowrap px-4 py-3 text-muted tabular-nums">
                  {row.code}
                </td>
                <td className="px-4 py-3 font-medium text-foreground">
                  {row.name}
                </td>
                <td className="whitespace-nowrap px-4 py-3 text-right font-medium tabular-nums">
                  {row.debitBalance !== 0 ? formatNaira(row.debitBalance) : "—"}
                </td>
                <td className="whitespace-nowrap px-4 py-3 text-right font-medium tabular-nums">
                  {row.creditBalance !== 0
                    ? formatNaira(row.creditBalance)
                    : "—"}
                </td>
              </tr>
            ))}
          </tbody>
          <tfoot className="border-t-2 border-border bg-surface-muted/60 font-medium">
            <tr>
              <th scope="row" colSpan={2} className="px-4 py-3 text-left">
                Total
              </th>
              <td className="whitespace-nowrap px-4 py-3 text-right tabular-nums">
                {formatNaira(report.totalDebits)}
              </td>
              <td className="whitespace-nowrap px-4 py-3 text-right tabular-nums">
                {formatNaira(report.totalCredits)}
              </td>
            </tr>
          </tfoot>
        </table>
      </div>
    </div>
  );
}
