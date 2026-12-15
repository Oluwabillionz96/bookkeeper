import {
  BookOpenText,
  Receipt,
  RotateCcw,
  ShoppingBag,
  Undo2,
  Wallet,
  type LucideIcon,
} from "lucide-react";

export type BookId =
  | "cash-book"
  | "sales-book"
  | "sales-returns-book"
  | "purchases-book"
  | "purchases-returns-book"
  | "general-journal";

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
    id: "general-journal",
    name: "General journal",
    description:
      "Every recorded transaction shown as grouped debit and credit lines.",
    group: "Accounting",
    icon: BookOpenText,
  },
];

export function getBookHref(bookId: BookId, businessId: string) {
  return `/businesses/${businessId}/${bookId}`;
}
