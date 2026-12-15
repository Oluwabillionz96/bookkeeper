import type { Transaction } from "@/db/schema";

export type TransactionScenario =
  | "cash_sale"
  | "credit_sale"
  | "cash_purchase"
  | "credit_purchase"
  | "business_expense"
  | "customer_debt_repayment"
  | "supplier_debt_payment"
  | "owner_investment"
  | "owner_withdrawal"
  | "sales_return"
  | "purchase_return";

export type RecordTransactionInput = Pick<
  Transaction,
  "businessId" | "description" | "amount" | "transactionDate"
> & {
  scenario: TransactionScenario;
  paymentMethod?: "cash" | "bank";
};
