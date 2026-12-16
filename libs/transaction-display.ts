import type { Transaction } from "@/db/schema";

export type TransactionType = Transaction["type"];
export type TransactionPaymentMethod = "cash" | "bank" | null;

export const transactionTypeLabels = {
  sale: "Sale",
  purchase: "Purchase",
  expense: "Expense",
  customer_debt_repayment: "Customer debt repayment",
  supplier_debt_payment: "Supplier debt payment",
  owner_investment: "Owner investment",
  owner_withdrawal: "Owner withdrawal",
  sales_return: "Sales return",
  purchase_return: "Purchase return",
  opening_balance: "Opening balance",
} satisfies Record<TransactionType, string>;

const MONEY_IN_TYPES: ReadonlySet<TransactionType> = new Set([
  "sale",
  "customer_debt_repayment",
  "owner_investment",
  "purchase_return",
]);

export const transactionTypeOptions = (
  Object.keys(transactionTypeLabels) as TransactionType[]
).map((value) => ({
  value,
  label: transactionTypeLabels[value],
}));

export function isMoneyIn(type: TransactionType) {
  return MONEY_IN_TYPES.has(type);
}

export function getTransactionTypeLabel(type: TransactionType) {
  return transactionTypeLabels[type];
}

export function getPaymentMethodLabel(
  method: TransactionPaymentMethod,
  type?: TransactionType,
) {
  if (method === "cash") {
    return "Cash";
  }

  if (method === "bank") {
    return "Bank";
  }

  if (type === "opening_balance") {
    return "No payment";
  }

  return "On credit";
}
