import type { TransactionScenario } from "@/services/transaction";

export type TransactionPaymentMethodRule = "required" | "forbidden" | "optional";

export const transactionPaymentMethodRules = {
  cash_sale: "required",
  credit_sale: "forbidden",
  cash_purchase: "required",
  credit_purchase: "forbidden",
  business_expense: "required",
  customer_debt_repayment: "required",
  supplier_debt_payment: "required",
  owner_investment: "required",
  owner_withdrawal: "required",
  sales_return: "optional",
  purchase_return: "optional",
} as const satisfies Record<TransactionScenario, TransactionPaymentMethodRule>;

type TransactionScenarioConfig = {
  label: string;
  hint: string;
};

type ResolvedTransactionScenarioConfig = TransactionScenarioConfig & {
  paymentMethodRule: TransactionPaymentMethodRule;
  requiresPaymentMethod: boolean;
};

export const transactionScenarioConfig = {
  cash_sale: {
    label: "Cash sale",
    hint: "You sold something and received the money now.",
  },
  credit_sale: {
    label: "Credit sale",
    hint: "You sold something, but the customer will pay later.",
  },
  cash_purchase: {
    label: "Cash purchase",
    hint: "You bought stock or supplies and paid now.",
  },
  credit_purchase: {
    label: "Credit purchase",
    hint: "You bought stock or supplies and will pay the supplier later.",
  },
  business_expense: {
    label: "Business expense",
    hint: "You paid for a business cost, like rent, transport, or electricity.",
  },
  customer_debt_repayment: {
    label: "Customer debt repayment",
    hint: "A customer paid money they owed you.",
  },
  supplier_debt_payment: {
    label: "Supplier debt payment",
    hint: "You paid money you owed a supplier.",
  },
  owner_investment: {
    label: "Owner investment",
    hint: "You put your own money into the business.",
  },
  owner_withdrawal: {
    label: "Owner withdrawal",
    hint: "You took money out of the business for yourself.",
  },
  sales_return: {
    label: "Sales return",
    hint: "A customer returned something they bought.",
  },
  purchase_return: {
    label: "Purchase return",
    hint: "You returned something you bought to a supplier.",
  },
} satisfies Record<TransactionScenario, TransactionScenarioConfig>;

export function getPaymentMethodRule(
  scenario: TransactionScenario,
): TransactionPaymentMethodRule {
  return transactionPaymentMethodRules[scenario];
}

export function requiresPaymentMethod(scenario: TransactionScenario) {
  return getPaymentMethodRule(scenario) === "required";
}

export function forbidsPaymentMethod(scenario: TransactionScenario) {
  return getPaymentMethodRule(scenario) === "forbidden";
}

export function requiresCustomerAttribution(
  scenario: TransactionScenario,
  paymentMethod?: "cash" | "bank" | null,
) {
  if (scenario === "credit_sale" || scenario === "customer_debt_repayment") {
    return true;
  }

  if (scenario === "sales_return") {
    return paymentMethod === null || paymentMethod === undefined;
  }

  return false;
}

export function requiresSupplierAttribution(
  scenario: TransactionScenario,
  paymentMethod?: "cash" | "bank" | null,
) {
  if (scenario === "credit_purchase" || scenario === "supplier_debt_payment") {
    return true;
  }

  if (scenario === "purchase_return") {
    return paymentMethod === null || paymentMethod === undefined;
  }

  return false;
}

export const transactionScenarioOptions = (
  Object.keys(transactionScenarioConfig) as TransactionScenario[]
).map((value) => ({
  value,
  ...getTransactionScenarioConfig(value),
}));

export function getTransactionScenarioConfig(
  scenario: TransactionScenario,
): ResolvedTransactionScenarioConfig {
  const paymentMethodRule = getPaymentMethodRule(scenario);

  return {
    ...transactionScenarioConfig[scenario],
    paymentMethodRule,
    requiresPaymentMethod: paymentMethodRule === "required",
  };
}
