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

type ConversationDraftSummaryProps = {
  drafts: TransactionDraft[];
};

type DraftDetail = {
  label: string;
  value: string;
  filled: boolean;
  required: boolean;
};

function DraftSummaryBody({ draft }: { draft: TransactionDraft }) {
  const scenario = getTransactionScenarioConfig(draft.scenario!);
  const needsCustomer = requiresCustomerAttribution(
    draft.scenario!,
    draft.paymentMethod,
  );
  const needsSupplier = requiresSupplierAttribution(
    draft.scenario!,
    draft.paymentMethod,
  );
  const details: DraftDetail[] = [
    {
      label: "Description",
      value: draft.description ?? "Not yet",
      filled: draft.description !== null,
      required: true,
    },
    {
      label: "Amount",
      value:
        draft.amount === null
          ? "Not yet"
          : formatNaira(nairaToKobo(draft.amount)),
      filled: draft.amount !== null,
      required: true,
    },
    {
      label: "Date",
      value: draft.transactionDate
        ? formatDateInput(draft.transactionDate)
        : "Not yet",
      filled: draft.transactionDate !== null,
      required: true,
    },
  ];

  if (scenario.requiresPaymentMethod || draft.paymentMethod !== null) {
    details.push({
      label: "Payment",
      value: draft.paymentMethod
        ? getPaymentMethodLabel(draft.paymentMethod)
        : "Not yet",
      filled: draft.paymentMethod !== null,
      required: scenario.requiresPaymentMethod,
    });
  }

  if (needsCustomer || draft.customerName !== null) {
    details.push({
      label: "Customer",
      value: draft.customerName ?? "Not yet",
      filled: draft.customerName !== null,
      required: needsCustomer,
    });
  }

  if (needsSupplier || draft.supplierName !== null) {
    details.push({
      label: "Supplier",
      value: draft.supplierName ?? "Not yet",
      filled: draft.supplierName !== null,
      required: needsSupplier,
    });
  }

  const requiredDetails = details.filter((detail) => detail.required);
  const capturedCount = requiredDetails.filter(
    (detail) => detail.filled,
  ).length;
  const missingDetails = requiredDetails
    .filter((detail) => !detail.filled)
    .map((detail) => detail.label);
  const progress = Math.round(
    (capturedCount / requiredDetails.length) * 100,
  );

  return (
    <>
      <div className="mt-4 flex items-center gap-3">
        <div
          role="progressbar"
          aria-label="Transaction details captured"
          aria-valuemin={0}
          aria-valuemax={requiredDetails.length}
          aria-valuenow={capturedCount}
          className="h-1.5 flex-1 overflow-hidden rounded-full bg-border"
        >
          <div
            className="h-full rounded-full bg-accent transition-[width] duration-500 motion-reduce:transition-none"
            style={{ width: `${progress}%` }}
          />
        </div>
        <span className="shrink-0 text-[11px] font-medium tabular-nums text-muted">
          {capturedCount} of {requiredDetails.length}
        </span>
      </div>

      <dl className="mt-3 divide-y divide-border/70 border-t border-border/70">
        {details.map((detail) => (
          <div
            key={detail.label}
            className="flex items-baseline justify-between gap-3 py-2.5"
          >
            <dt className="shrink-0 text-[12px] text-muted">{detail.label}</dt>
            <dd
              className={`min-w-0 break-words text-right text-[13px] ${
                detail.filled ? "font-medium text-foreground" : "text-muted"
              }`}
            >
              {detail.value}
            </dd>
          </div>
        ))}
      </dl>

      <p className="mt-3 text-[13px] leading-5 text-muted">
        {missingDetails.length > 0
          ? `Still needed: ${missingDetails.join(", ")}.`
          : "All key details are captured."}
      </p>
    </>
  );
}

function EmptyDraftSummary() {
  return (
    <section
      aria-labelledby="conversation-draft-heading"
      className="rounded-2xl border border-dashed border-border-strong bg-surface-muted p-4"
    >
      <p className="text-[11px] font-medium uppercase tracking-[0.14em] text-subtle">
        Transaction draft
      </p>
      <h2 id="conversation-draft-heading" className="sr-only">
        Transaction draft
      </h2>
      <p className="mt-2 text-sm leading-5 text-muted">
        Details will appear here as you chat.
      </p>
    </section>
  );
}

export function ConversationDraftSummary({
  drafts,
}: ConversationDraftSummaryProps) {
  if (drafts.length === 0) {
    return <EmptyDraftSummary />;
  }

  if (drafts.length === 1) {
    const draft = drafts[0];

    if (draft.scenario === null) {
      return <EmptyDraftSummary />;
    }

    const scenario = getTransactionScenarioConfig(draft.scenario);

    return (
      <section
        aria-labelledby="conversation-draft-heading"
        className="rounded-2xl border border-border bg-surface p-4"
      >
        <p className="text-[11px] font-medium uppercase tracking-[0.14em] text-subtle">
          Transaction draft
        </p>
        <h2
          id="conversation-draft-heading"
          className="mt-1 font-display text-[1.3rem] leading-tight tracking-[-0.01em]"
        >
          {scenario.label}
        </h2>
        <DraftSummaryBody draft={draft} />
      </section>
    );
  }

  return (
    <section
      aria-labelledby="conversation-draft-heading"
      className="rounded-2xl border border-border bg-surface p-4"
    >
      <p className="text-[11px] font-medium uppercase tracking-[0.14em] text-subtle">
        Transactions in progress
      </p>
      <h2
        id="conversation-draft-heading"
        className="mt-1 font-display text-[1.3rem] leading-tight tracking-[-0.01em]"
      >
        {drafts.length} drafts
      </h2>
      <p className="mt-1 text-[13px] leading-5 text-muted">
        Details fill in as you chat.
      </p>

      <div className="mt-4 space-y-3">
        {drafts.map((draft, index) =>
          draft.scenario === null ? (
            <div
              key={index}
              className="rounded-xl border border-dashed border-border-strong bg-surface-muted p-3.5"
            >
              <p className="text-[11px] font-medium uppercase tracking-[0.12em] text-subtle">
                Transaction {index + 1}
              </p>
              <p className="mt-2 text-[13px] leading-5 text-muted">
                Details will appear here as you chat.
              </p>
            </div>
          ) : (
            <div
              key={index}
              className="rounded-xl border border-border bg-surface-muted p-3.5"
            >
              <div className="flex items-center justify-between gap-3">
                <p className="text-[11px] font-medium uppercase tracking-[0.12em] text-subtle">
                  Transaction {index + 1}
                </p>
                <p className="text-[12px] font-medium text-foreground">
                  {getTransactionScenarioConfig(draft.scenario).label}
                </p>
              </div>
              <DraftSummaryBody draft={draft} />
            </div>
          ),
        )}
      </div>
    </section>
  );
}
