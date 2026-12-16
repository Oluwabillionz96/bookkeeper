"use client";

import { AlertCircle, LoaderCircle } from "lucide-react";

import { formatDateInput, formatNaira } from "@/libs/format";
import { getPaymentMethodLabel } from "@/libs/transaction-display";
import {
  nairaToKobo,
  type TransactionDraft,
} from "@/libs/transaction-interpretation";
import {
  getTransactionScenarioConfig,
  requiresCustomerAttribution,
  requiresSupplierAttribution,
} from "@/libs/transaction-scenarios";

type ConversationTransactionReviewProps = {
  drafts: TransactionDraft[];
  pending: boolean;
  disabled: boolean;
  error: string | null;
  onConfirm: () => void;
  onMakeChanges: () => void;
};

function DraftReviewCard({
  draft,
  index,
  showHeading,
}: {
  draft: TransactionDraft;
  index: number;
  showHeading: boolean;
}) {
  const scenario = getTransactionScenarioConfig(draft.scenario!);
  const showPayment =
    scenario.requiresPaymentMethod || draft.paymentMethod !== null;
  const showCustomer =
    requiresCustomerAttribution(draft.scenario!, draft.paymentMethod) ||
    draft.customerName !== null;
  const showSupplier =
    requiresSupplierAttribution(draft.scenario!, draft.paymentMethod) ||
    draft.supplierName !== null;

  return (
    <div className="overflow-hidden rounded-xl border border-border bg-surface-muted">
      {showHeading ? (
        <div className="flex items-center justify-between gap-3 border-b border-border/70 px-3.5 py-2.5">
          <p className="text-[11px] font-medium uppercase tracking-[0.12em] text-subtle">
            Transaction {index + 1}
          </p>
          <p className="text-[12px] font-medium text-foreground">
            {scenario.label}
          </p>
        </div>
      ) : null}
      <dl className="divide-y divide-border/70 px-3.5">
        <div className="flex items-baseline justify-between gap-3 py-2.5">
          <dt className="shrink-0 text-[12px] text-muted">Description</dt>
          <dd className="min-w-0 break-words text-right text-[13px] font-medium text-foreground">
            {draft.description}
          </dd>
        </div>
        <div className="flex items-baseline justify-between gap-3 py-2.5">
          <dt className="shrink-0 text-[12px] text-muted">Amount</dt>
          <dd className="text-right text-[13px] font-medium tabular-nums text-foreground">
            {formatNaira(nairaToKobo(draft.amount!))}
          </dd>
        </div>
        {showPayment ? (
          <div className="flex items-baseline justify-between gap-3 py-2.5">
            <dt className="shrink-0 text-[12px] text-muted">Payment</dt>
            <dd className="text-right text-[13px] font-medium text-foreground">
              {getPaymentMethodLabel(draft.paymentMethod)}
            </dd>
          </div>
        ) : null}
        {showCustomer ? (
          <div className="flex items-baseline justify-between gap-3 py-2.5">
            <dt className="shrink-0 text-[12px] text-muted">Customer</dt>
            <dd className="min-w-0 break-words text-right text-[13px] font-medium text-foreground">
              {draft.customerName ?? "Not provided"}
            </dd>
          </div>
        ) : null}
        {showSupplier ? (
          <div className="flex items-baseline justify-between gap-3 py-2.5">
            <dt className="shrink-0 text-[12px] text-muted">Supplier</dt>
            <dd className="min-w-0 break-words text-right text-[13px] font-medium text-foreground">
              {draft.supplierName ?? "Not provided"}
            </dd>
          </div>
        ) : null}
        <div className="flex items-baseline justify-between gap-3 py-2.5">
          <dt className="shrink-0 text-[12px] text-muted">Date</dt>
          <dd className="text-right text-[13px] font-medium text-foreground">
            {formatDateInput(draft.transactionDate!)}
          </dd>
        </div>
      </dl>
    </div>
  );
}

export function ConversationTransactionReview({
  drafts,
  pending,
  disabled,
  error,
  onConfirm,
  onMakeChanges,
}: ConversationTransactionReviewProps) {
  const multiple = drafts.length > 1;

  return (
    <section
      aria-labelledby="conversation-review-heading"
      aria-busy={pending}
      className="rounded-2xl border border-primary/30 bg-surface p-4 shadow-[0_18px_40px_-32px_rgba(0,0,0,0.5)]"
    >
      <p className="text-[11px] font-medium uppercase tracking-[0.14em] text-accent">
        Ready to record
      </p>
      <h2
        id="conversation-review-heading"
        className="mt-1 font-display text-[1.3rem] leading-tight tracking-[-0.01em]"
      >
        {multiple ? `Review ${drafts.length} transactions` : "Review transaction"}
      </h2>
      <p className="mt-1 text-[13px] leading-5 text-muted">
        {multiple
          ? "Check these details before saving. All transactions are saved together; if any one fails, none will be saved."
          : "Check these details before saving."}
      </p>

      <div className="mt-4 space-y-3">
        {drafts.map((draft, index) => (
          <DraftReviewCard
            key={index}
            draft={draft}
            index={index}
            showHeading={multiple}
          />
        ))}
      </div>

      {error ? (
        <div
          role="alert"
          className="mt-3 flex items-start gap-2 rounded-xl border border-error-border bg-error-surface px-3 py-2.5"
        >
          <AlertCircle
            aria-hidden="true"
            className="mt-0.5 size-4 shrink-0 text-error"
          />
          <p className="text-[13px] leading-5 text-error">{error}</p>
        </div>
      ) : null}

      <div className="mt-4 flex flex-col gap-2">
        <button
          type="button"
          onClick={onConfirm}
          disabled={disabled || pending}
          className="inline-flex items-center justify-center gap-2 rounded-lg bg-primary px-3 py-2.5 text-sm font-medium text-primary-foreground transition hover:bg-primary-hover active:scale-[0.99] focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-primary/25 disabled:cursor-not-allowed disabled:opacity-60 disabled:active:scale-100 motion-reduce:transition-none"
        >
          {pending ? (
            <LoaderCircle
              aria-hidden="true"
              className="size-4 animate-spin motion-reduce:animate-none"
            />
          ) : null}
          {pending
            ? multiple
              ? "Saving transactions…"
              : "Saving transaction…"
            : multiple
              ? `Confirm and save ${drafts.length} transactions`
              : "Confirm and save"}
        </button>
        <button
          type="button"
          onClick={onMakeChanges}
          disabled={disabled}
          className="rounded-lg border border-border bg-surface px-3 py-2.5 text-sm font-medium text-foreground transition hover:bg-surface-muted active:scale-[0.99] focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-primary/20 disabled:cursor-not-allowed disabled:opacity-60 disabled:active:scale-100 motion-reduce:transition-none"
        >
          Make changes
        </button>
      </div>
      <p className="mt-2 text-[11px] leading-4 text-subtle">
        Choose Make changes, then describe the correction in the conversation.
      </p>
    </section>
  );
}
