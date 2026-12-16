"use client";

import { ChevronDown, X } from "lucide-react";
import { useEffect, useId, useRef, type MouseEvent } from "react";

import type { TransactionHistoryItem } from "@/app/businesses/actions";
import { formatDate, formatNaira } from "@/libs/format";
import {
  getPaymentMethodLabel,
  getTransactionTypeLabel,
  isMoneyIn,
} from "@/libs/transaction-display";

type TransactionDetailsDrawerProps = {
  transaction: TransactionHistoryItem | null;
  onClose: () => void;
};

export function TransactionDetailsDrawer({
  transaction,
  onClose,
}: TransactionDetailsDrawerProps) {
  const dialogRef = useRef<HTMLDialogElement>(null);
  const titleId = useId();

  useEffect(() => {
    const dialog = dialogRef.current;

    if (!dialog) {
      return;
    }

    if (transaction && !dialog.open) {
      dialog.showModal();
    } else if (!transaction && dialog.open) {
      dialog.close();
    }
  }, [transaction]);

  useEffect(() => {
    if (!transaction) {
      return;
    }

    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";

    return () => {
      document.body.style.overflow = previousOverflow;
    };
  }, [transaction]);

  function closeDialog() {
    dialogRef.current?.close();
  }

  function handleBackdropClick(event: MouseEvent<HTMLDialogElement>) {
    if (event.target === event.currentTarget) {
      closeDialog();
    }
  }

  const transactionIsMoneyIn = transaction
    ? isMoneyIn(transaction.type)
    : false;
  const transactionIsOpeningBalance =
    transaction?.type === "opening_balance";
  const totalDebit =
    transaction?.journalLines.reduce((total, line) => total + line.debit, 0) ??
    0;
  const totalCredit =
    transaction?.journalLines.reduce((total, line) => total + line.credit, 0) ??
    0;

  return (
    <dialog
      ref={dialogRef}
      aria-labelledby={titleId}
      onClick={handleBackdropClick}
      onClose={onClose}
      className="fixed inset-0 m-0 h-dvh max-h-none w-full max-w-none border-0 bg-transparent p-0 text-foreground backdrop:bg-black/45 open:flex open:justify-end"
    >
      {transaction ? (
        <div className="flex h-full w-full flex-col overflow-hidden bg-surface shadow-2xl sm:max-w-lg sm:border-l sm:border-border">
          <header className="flex items-start justify-between gap-4 border-b border-border px-5 py-5 sm:px-6">
            <div>
              <p className="text-[11px] font-medium uppercase tracking-[0.14em] text-subtle">
                Transaction details
              </p>
              <h2
                id={titleId}
                className="mt-1 font-display text-[1.45rem] leading-tight tracking-[-0.01em]"
              >
                {getTransactionTypeLabel(transaction.type)}
              </h2>
            </div>
            <button
              type="button"
              onClick={closeDialog}
              aria-label="Close transaction details"
              className="grid h-11 w-11 shrink-0 place-items-center rounded-lg text-muted transition hover:bg-surface-muted hover:text-foreground focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-primary/25"
            >
              <X className="h-4 w-4" aria-hidden="true" />
            </button>
          </header>

          <div className="flex-1 overflow-y-auto px-5 py-6 sm:px-6">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <p
                className={`font-display text-[2rem] leading-none tracking-[-0.02em] tabular-nums ${
                  transactionIsOpeningBalance
                    ? "text-foreground"
                    : transactionIsMoneyIn
                      ? "text-success-text"
                      : "text-error"
                }`}
              >
                {transactionIsOpeningBalance ? null : (
                  <span aria-hidden="true">
                    {transactionIsMoneyIn ? "+" : "−"}
                  </span>
                )}
                <span className="sr-only">
                  {transactionIsOpeningBalance
                    ? "Opening balance: "
                    : transactionIsMoneyIn
                      ? "Money received: "
                      : "Money spent: "}
                </span>
                {formatNaira(transaction.amount)}
              </p>
              <span className="inline-flex items-center rounded-full border border-border bg-surface-muted px-2.5 py-1 text-[11px] font-medium text-muted">
                {transactionIsOpeningBalance
                  ? "Opening balance"
                  : transactionIsMoneyIn
                    ? "Money in"
                    : "Money out"}
              </span>
            </div>

            <p className="mt-3 text-[15px] leading-6 text-foreground">
              {transaction.description}
            </p>

            <dl className="mt-6 divide-y divide-border overflow-hidden rounded-xl border border-border">
              <div className="flex items-start justify-between gap-4 px-4 py-3">
                <dt className="text-sm text-muted">Type</dt>
                <dd className="text-right text-sm font-medium text-foreground">
                  {getTransactionTypeLabel(transaction.type)}
                </dd>
              </div>
              <div className="flex items-start justify-between gap-4 px-4 py-3">
                <dt className="text-sm text-muted">Date</dt>
                <dd className="text-right text-sm font-medium text-foreground">
                  {formatDate(transaction.transactionDate)}
                </dd>
              </div>
              <div className="flex items-start justify-between gap-4 px-4 py-3">
                <dt className="text-sm text-muted">Payment method</dt>
                <dd className="text-right text-sm font-medium text-foreground">
                  {getPaymentMethodLabel(
                    transaction.paymentMethod,
                    transaction.type,
                  )}
                </dd>
              </div>
              {transaction.customerName ? (
                <div className="flex items-start justify-between gap-4 px-4 py-3">
                  <dt className="text-sm text-muted">Customer</dt>
                  <dd className="text-right text-sm font-medium text-foreground">
                    {transaction.customerName}
                  </dd>
                </div>
              ) : null}
              {transaction.supplierName ? (
                <div className="flex items-start justify-between gap-4 px-4 py-3">
                  <dt className="text-sm text-muted">Supplier</dt>
                  <dd className="text-right text-sm font-medium text-foreground">
                    {transaction.supplierName}
                  </dd>
                </div>
              ) : null}
            </dl>

            <details className="group mt-6 overflow-hidden rounded-xl border border-border">
              <summary className="flex cursor-pointer list-none items-center justify-between gap-3 px-4 py-3.5 text-sm font-medium text-foreground transition hover:bg-surface-muted focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-inset focus-visible:ring-primary/25 [&::-webkit-details-marker]:hidden">
                Accounting details
                <ChevronDown
                  className="h-4 w-4 shrink-0 text-subtle transition-transform group-open:rotate-180"
                  aria-hidden="true"
                />
              </summary>

              <div className="border-t border-border px-4 py-4">
                {transaction.journalLines.length > 0 ? (
                  <>
                    <ul className="divide-y divide-border">
                      {transaction.journalLines.map((line) => (
                        <li
                          key={line.id}
                          className="flex items-start justify-between gap-4 py-3 first:pt-0 last:pb-0"
                        >
                          <div className="min-w-0">
                            <p className="text-sm font-medium text-foreground">
                              {line.accountName}
                            </p>
                            <p className="mt-0.5 text-xs capitalize text-muted">
                              {line.accountCode} · {line.accountType}
                            </p>
                          </div>
                          <div className="shrink-0 text-right">
                            <p className="text-sm font-medium tabular-nums text-foreground">
                              {formatNaira(
                                line.debit > 0 ? line.debit : line.credit,
                              )}
                            </p>
                            <p className="mt-0.5 text-xs text-muted">
                              {line.debit > 0 ? "Debit" : "Credit"}
                            </p>
                          </div>
                        </li>
                      ))}
                    </ul>

                    <dl className="mt-4 grid grid-cols-2 gap-3 border-t border-border pt-4">
                      <div>
                        <dt className="text-[11px] font-medium uppercase tracking-[0.12em] text-subtle">
                          Total debit
                        </dt>
                        <dd className="mt-1 text-sm font-medium tabular-nums text-foreground">
                          {formatNaira(totalDebit)}
                        </dd>
                      </div>
                      <div>
                        <dt className="text-[11px] font-medium uppercase tracking-[0.12em] text-subtle">
                          Total credit
                        </dt>
                        <dd className="mt-1 text-sm font-medium tabular-nums text-foreground">
                          {formatNaira(totalCredit)}
                        </dd>
                      </div>
                    </dl>
                  </>
                ) : (
                  <p className="text-sm leading-6 text-muted">
                    Accounting details are not available for this transaction.
                  </p>
                )}
              </div>
            </details>
          </div>
        </div>
      ) : null}
    </dialog>
  );
}
