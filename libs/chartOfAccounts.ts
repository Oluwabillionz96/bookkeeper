import type { Account } from "@/db/schema";

export type ChartOfAccountDefinition = Pick<
  Account,
  "code" | "name" | "type" | "normalBalance" | "description"
>;

export const defaultChartOfAccounts = [
  {
    code: "1001",
    name: "Cash",
    type: "asset",
    normalBalance: "debit",
    description:
      "Records physical cash held by the business, including cash received and cash paid out.",
  },
  {
    code: "1002",
    name: "Bank",
    type: "asset",
    normalBalance: "debit",
    description:
      "Records money held in the business's bank accounts, including deposits and withdrawals.",
  },
  {
    code: "1101",
    name: "Accounts Receivable",
    type: "asset",
    normalBalance: "debit",
    description:
      "Tracks money customers owe the business for goods or services already provided on credit.",
  },
  {
    code: "2001",
    name: "Accounts Payable",
    type: "liability",
    normalBalance: "credit",
    description:
      "Tracks money the business owes suppliers for goods or services purchased on credit.",
  },
  {
    code: "3001",
    name: "Owner's Capital",
    type: "equity",
    normalBalance: "credit",
    description:
      "Records money or other value introduced into the business by its owner.",
  },
  {
    code: "3002",
    name: "Owner's Drawings",
    type: "equity",
    normalBalance: "debit",
    description:
      "Records money or other value withdrawn from the business by its owner for personal use.",
  },
  {
    code: "4001",
    name: "Sales Revenue",
    type: "income",
    normalBalance: "credit",
    description:
      "Records income earned from selling goods or providing services.",
  },
  {
    code: "4002",
    name: "Sales Returns",
    type: "income",
    normalBalance: "debit",
    description:
      "Records the value of goods returned by customers or refunds issued for previous sales.",
  },
  {
    code: "5001",
    name: "Purchases",
    type: "expense",
    normalBalance: "debit",
    description:
      "Records the cost of goods purchased by the business for resale.",
  },
  {
    code: "5002",
    name: "Purchase Returns",
    type: "expense",
    normalBalance: "credit",
    description:
      "Records the value of goods returned to suppliers or refunds received for previous purchases.",
  },
  {
    code: "5101",
    name: "Business Expenses",
    type: "expense",
    normalBalance: "debit",
    description:
      "Records day-to-day operating costs incurred in running the business.",
  },
] satisfies ChartOfAccountDefinition[];
