import { Receipt, ShoppingBag, Wallet, type LucideIcon } from "lucide-react";

export type BookId = "cash-book" | "sales-book" | "purchases-book";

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
    id: "purchases-book",
    name: "Purchases book",
    description:
      "Every purchase, split into cash and credit. Returns excluded.",
    group: "Purchases",
    icon: ShoppingBag,
  },
];

export function getBookHref(bookId: BookId, businessId: string) {
  return `/businesses/${businessId}/${bookId}`;
}
