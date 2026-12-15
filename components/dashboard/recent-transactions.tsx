import type { Transaction } from "@/db/schema";
import { formatDate, formatNaira } from "@/libs/format";

type RecentTransaction = Pick<
  Transaction,
  "id" | "description" | "amount" | "type" | "transactionDate"
>;

type RecentTransactionsProps = {
  transactions: RecentTransaction[];
};

const MONEY_IN_TYPES = new Set<Transaction["type"]>([
  "sale",
  "customer_debt_repayment",
  "owner_investment",
  "purchase_return",
]);

export function RecentTransactions({
  transactions,
}: RecentTransactionsProps) {
  return (
    <ul className="mt-4 divide-y divide-border overflow-hidden rounded-xl border border-border bg-surface">
      {transactions.map((transaction) => {
        const isMoneyIn = MONEY_IN_TYPES.has(transaction.type);

        return (
          <li
            key={transaction.id}
            className="flex items-center justify-between gap-4 px-4 py-3.5"
          >
            <div className="min-w-0">
              <p className="truncate text-sm font-medium text-foreground">
                {transaction.description}
              </p>
              <p className="mt-0.5 text-xs text-muted">
                {formatDate(transaction.transactionDate)}
              </p>
            </div>
            <p
              className={`shrink-0 text-sm font-medium tabular-nums ${
                isMoneyIn ? "text-success-text" : "text-error"
              }`}
            >
              <span aria-hidden="true">{isMoneyIn ? "+" : "−"}</span>
              <span className="sr-only">
                {isMoneyIn ? "Money received: " : "Money spent: "}
              </span>
              {formatNaira(transaction.amount)}
            </p>
          </li>
        );
      })}
    </ul>
  );
}
