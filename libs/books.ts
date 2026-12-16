import {
  BookOpenText,
  Receipt,
  RotateCcw,
  Scale,
  ShoppingBag,
  Truck,
  Undo2,
  Users,
  Wallet,
  NotebookText,
  TrendingUp,
  type LucideIcon,
} from "lucide-react";

export type BookId =
  | "cash-book"
  | "sales-book"
  | "sales-returns-book"
  | "debtors-book"
  | "purchases-book"
  | "purchases-returns-book"
  | "creditors-book"
  | "general-journal"
  | "general-ledger"
  | "trial-balance"
  | "income-statement";

export type BookDefinition = {
  id: BookId;
  name: string;
  description: string;
  group: string;
  icon: LucideIcon;
};

export const BOOKS: BookDefinition[] = [
  {
    id: "cash-book",
    name: "Cash book",
    description:
      "Money received, money paid, and your running cash and bank balance.",
    group: "Money",
    icon: Wallet,
  },
  {
    id: "sales-book",
    name: "Sales book",
    description: "Every sale, split into cash and credit. Returns excluded.",
    group: "Sales",
    icon: Receipt,
  },
  {
    id: "sales-returns-book",
    name: "Sales returns book",
    description:
      "Every sales return, split into cash refunds, bank refunds, and credit adjustments.",
    group: "Sales",
    icon: RotateCcw,
  },
  {
    id: "debtors-book",
    name: "Debtors book",
    description:
      "Customers who owe you money, with credit sales, repayments, and balances.",
    group: "Sales",
    icon: Users,
  },
  {
    id: "purchases-book",
    name: "Purchases book",
    description:
      "Every purchase, split into cash and credit. Returns excluded.",
    group: "Purchases",
    icon: ShoppingBag,
  },
  {
    id: "purchases-returns-book",
    name: "Purchases returns book",
    description:
      "Every purchase return, split into cash refunds, bank refunds, and supplier credits.",
    group: "Purchases",
    icon: Undo2,
  },
  {
    id: "creditors-book",
    name: "Creditors book",
    description:
      "Suppliers you owe money to, with credit purchases, payments, returns, and balances.",
    group: "Purchases",
    icon: Truck,
  },
  {
    id: "general-journal",
    name: "General journal",
    description:
      "Every recorded transaction shown as grouped debit and credit lines.",
    group: "Accounting",
    icon: BookOpenText,
  },
  {
    id: "general-ledger",
    name: "General ledger",
    description:
      "Every account with its entries in date order and a running balance.",
    group: "Accounting",
    icon: NotebookText,
  },
  {
    id: "trial-balance",
    name: "Trial balance",
    description:
      "Each account's closing balance as of a date, with total debits and credits side by side.",
    group: "Accounting",
    icon: Scale,
  },
  {
    id: "income-statement",
    name: "Income statement",
    description:
      "Revenue, expenses, purchases, and a preliminary financial result for a selected period.",
    group: "Accounting",
    icon: TrendingUp,
  },
];

export function getBookHref(bookId: BookId, businessId: string) {
  return `/businesses/${businessId}/${bookId}`;
}
