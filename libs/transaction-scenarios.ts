import type { TransactionScenario } from "@/services/transaction";

type TransactionScenarioConfig = {
  label: string;
  hint: string;
  requiresPaymentMethod: boolean;
};

export const transactionScenarioConfig = {
  cash_sale: {
    label: "Cash sale",
    hint: "You sold something and received the money now.",
    requiresPaymentMethod: true,
  },
  credit_sale: {
    label: "Credit sale",
    hint: "You sold something, but the customer will pay later.",
    requiresPaymentMethod: false,
  },
  cash_purchase: {
    label: "Cash purchase",
    hint: "You bought stock or supplies and paid now.",
    requiresPaymentMethod: true,
  },
  credit_purchase: {
    label: "Credit purchase",
    hint: "You bought stock or supplies and will pay the supplier later.",
    requiresPaymentMethod: false,
  },
  business_expense: {
    label: "Business expense",
    hint: "You paid for a business cost, like rent, transport, or electricity.",
    requiresPaymentMethod: true,
  },
  customer_debt_repayment: {
    label: "Customer debt repayment",
    hint: "A customer paid money they owed you.",
    requiresPaymentMethod: true,
  },
  supplier_debt_payment: {
    label: "Supplier debt payment",
    hint: "You paid money you owed a supplier.",
    requiresPaymentMethod: true,
  },
  owner_investment: {
    label: "Owner investment",
    hint: "You put your own money into the business.",
    requiresPaymentMethod: true,
  },
  owner_withdrawal: {
    label: "Owner withdrawal",
    hint: "You took money out of the business for yourself.",
    requiresPaymentMethod: true,
  },
  sales_return: {
    label: "Sales return",
    hint: "A customer returned something they bought.",
    requiresPaymentMethod: false,
  },
  purchase_return: {
    label: "Purchase return",
    hint: "You returned something you bought to a supplier.",
    requiresPaymentMethod: false,
  },
} satisfies Record<TransactionScenario, TransactionScenarioConfig>;

export const transactionScenarioOptions = (
  Object.keys(transactionScenarioConfig) as TransactionScenario[]
).map((value) => ({
  value,
  ...transactionScenarioConfig[value],
}));

export function getTransactionScenarioConfig(
  scenario: TransactionScenario,
): TransactionScenarioConfig {
  return transactionScenarioConfig[scenario];
}
