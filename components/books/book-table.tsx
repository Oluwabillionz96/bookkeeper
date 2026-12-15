"use client";

import {
  Fragment,
  useCallback,
  useLayoutEffect,
  useMemo,
  useRef,
  useState,
  type ReactNode,
  type RefCallback,
} from "react";
import { useVirtualizer } from "@tanstack/react-virtual";

import type { TransactionHistoryItem } from "@/app/businesses/actions";

import { TransactionDetailsDrawer } from "../transactions/transaction-details-drawer";

type OpenDetails = (transactionId: string) => void;
type RowRef = RefCallback<HTMLTableRowElement>;

type BookTableProps = {
  transactions: TransactionHistoryItem[];
  initialSelectedTransactionId?: string | null;
  caption: string;
  header: ReactNode;
  columnCount?: number;
  /** Flat row keys in display order. When set with renderRow, only visible rows render. */
  rowKeys?: string[];
  /** Estimated pixel height of each row, or a per-row estimate. */
  estimateSize?: number | ((index: number) => number);
  renderRow?: (
    rowKey: string,
    openDetails: OpenDetails,
    ref: RowRef,
    index: number,
  ) => ReactNode;
  children?: (openDetails: OpenDetails) => ReactNode;
};

export function BookTable({
  transactions,
  initialSelectedTransactionId = null,
  caption,
  header,
  columnCount = 6,
  rowKeys,
  estimateSize = 57,
  renderRow,
  children,
}: BookTableProps) {
  const [selectedId, setSelectedId] = useState<string | null>(
    initialSelectedTransactionId,
  );

  const selectedTransaction =
    transactions.find((transaction) => transaction.id === selectedId) ?? null;

  const closeDetails = useCallback(() => setSelectedId(null), []);

  useLayoutEffect(() => {
    return () => setSelectedId(null);
  }, []);

  const scrollRef = useRef<HTMLDivElement>(null);
  const keys = useMemo(() => rowKeys ?? [], [rowKeys]);
  const useVirtual = Boolean(renderRow && rowKeys);

  const rowVirtualizer = useVirtualizer({
    count: keys.length,
    getScrollElement: () => scrollRef.current,
    estimateSize: (index) =>
      typeof estimateSize === "function" ? estimateSize(index) : estimateSize,
    getItemKey: (index) => keys[index] ?? index,
    overscan: 10,
    enabled: useVirtual,
  });

  // Start at the top when the filtered set changes.
  useLayoutEffect(() => {
    scrollRef.current?.scrollTo({ top: 0 });
  }, [keys]);

  const virtualItems = rowVirtualizer.getVirtualItems();
  const topSpacer =
    virtualItems.length > 0 ? virtualItems[0].start : 0;
  const bottomSpacer =
    virtualItems.length > 0
      ? rowVirtualizer.getTotalSize() - virtualItems[virtualItems.length - 1].end
      : 0;

  return (
    <>
      <div className="mt-4 overflow-hidden rounded-xl border border-border bg-surface">
        <div ref={scrollRef} className="max-h-[70vh] overflow-auto">
          <table className="w-full min-w-[720px] border-collapse text-sm">
            <caption className="sr-only">{caption}</caption>
            <thead className="sticky top-0 z-10 border-b border-border bg-surface-muted text-left text-[11px] uppercase tracking-[0.12em] text-subtle">
              {header}
            </thead>
            {useVirtual && renderRow ? (
              <tbody>
                {topSpacer > 0 ? (
                  <tr aria-hidden="true">
                    <td
                      colSpan={columnCount}
                      style={{ height: topSpacer, padding: 0, border: 0 }}
                    />
                  </tr>
                ) : null}
                {virtualItems.map((virtualRow) => (
                  <Fragment key={virtualRow.key}>
                    {renderRow(
                      keys[virtualRow.index],
                      setSelectedId,
                                            (element) => {
                        if (element) {
                          element.setAttribute(
                            "data-index",
                            String(virtualRow.index),
                          );
                          rowVirtualizer.measureElement(element);
                        }
                      },
                      virtualRow.index,
                    )}
                  </Fragment>
                ))}
                {bottomSpacer > 0 ? (
                  <tr aria-hidden="true">
                    <td
                      colSpan={columnCount}
                      style={{ height: bottomSpacer, padding: 0, border: 0 }}
                    />
                  </tr>
                ) : null}
              </tbody>
            ) : (
              <tbody className="divide-y divide-border">
                {children?.(setSelectedId)}
              </tbody>
            )}
          </table>
        </div>
      </div>

      <TransactionDetailsDrawer
        transaction={selectedTransaction}
        onClose={closeDetails}
      />
    </>
  );
}

type BookDescriptionButtonProps = {
  description: string;
  onOpen: () => void;
};

export function BookDescriptionButton({
  description,
  onOpen,
}: BookDescriptionButtonProps) {
  return (
    <button
      type="button"
      aria-haspopup="dialog"
      aria-label={`View details for ${description}`}
      onClick={onOpen}
      className="cursor-pointer rounded text-left text-sm font-medium text-foreground underline-offset-4 transition group-hover:underline focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-primary/25 after:absolute after:inset-0 after:z-10 after:content-['']"
    >
      {description}
    </button>
  );
}
