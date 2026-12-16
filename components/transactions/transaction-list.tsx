"use client";

import { useVirtualizer } from "@tanstack/react-virtual";
import { useRouter } from "next/navigation";
import {
  useCallback,
  useEffect,
  useLayoutEffect,
  useRef,
  useState,
} from "react";

import type { TransactionHistoryItem } from "@/app/businesses/actions";

import { TransactionDetailsDrawer } from "./transaction-details-drawer";
import { TransactionListItem } from "./transaction-list-item";

type TransactionListProps = {
  transactions: TransactionHistoryItem[];
  initialSelectedTransactionId?: string | null;
};

export function TransactionList({
  transactions,
  initialSelectedTransactionId = null,
}: TransactionListProps) {
  const router = useRouter();
  const [selectedId, setSelectedId] = useState<string | null>(
    initialSelectedTransactionId,
  );

  const selectedTransaction =
    transactions.find((transaction) => transaction.id === selectedId) ?? null;

  const closeDetails = useCallback(() => {
    setSelectedId(null);

    const url = new URL(window.location.href);

    if (!url.searchParams.has("transactionId")) {
      return;
    }

    url.searchParams.delete("transactionId");
    router.replace(`${url.pathname}${url.search}${url.hash}`, {
      scroll: false,
    });
  }, [router]);

  useEffect(() => {
    setSelectedId(initialSelectedTransactionId);
  }, [initialSelectedTransactionId]);

  const scrollRef = useRef<HTMLDivElement>(null);
  const rowVirtualizer = useVirtualizer({
    count: transactions.length,
    getScrollElement: () => scrollRef.current,
    estimateSize: () => 69,
    getItemKey: (index) => transactions[index]?.id ?? index,
    overscan: 10,
  });

  // Start at the top when the filtered list changes.
  useLayoutEffect(() => {
    scrollRef.current?.scrollTo({ top: 0 });
  }, [transactions]);

  const virtualItems = rowVirtualizer.getVirtualItems();

  return (
    <>
      <div
        ref={scrollRef}
        className="mt-4 max-h-[70vh] overflow-y-auto rounded-xl border border-border bg-surface"
      >
        <div role="list"
          className="relative w-full"
          style={{ height: `${rowVirtualizer.getTotalSize()}px` }}
        >
          {virtualItems.map((virtualRow) => {
            const transaction = transactions[virtualRow.index];
            if (!transaction) return null;
            return (
              <div
                key={virtualRow.key}
                data-index={virtualRow.index}
                ref={rowVirtualizer.measureElement}
                className="absolute left-0 top-0 w-full border-b border-border last:border-b-0"
                style={{ transform: `translateY(${virtualRow.start}px)` }}
              >
                <TransactionListItem
                  transaction={transaction}
                  onSelect={setSelectedId}
                />
              </div>
            );
          })}
        </div>
      </div>

      <TransactionDetailsDrawer
        transaction={selectedTransaction}
        onClose={closeDetails}
      />
    </>
  );
}
