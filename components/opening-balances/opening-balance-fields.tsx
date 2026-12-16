"use client";

import { Plus, Trash2 } from "lucide-react";

import { FieldError } from "@/components/auth/field-error";
import { TextField } from "@/components/auth/text-field";
import { formatNaira } from "@/libs/format";
import { type OpeningBalanceFieldErrors, type OpeningBalanceRowDraft } from "@/libs/opening-balance-form";

import type { OpeningBalanceFieldsController } from "./use-opening-balance-fields";

type OpeningBalanceFieldsProps = {
  fields: OpeningBalanceFieldsController;
  errors: OpeningBalanceFieldErrors;
  optional?: boolean;
};

type BalanceRowsProps = {
  kind: "customer" | "supplier";
  title: string;
  description: string;
  addLabel: string;
  nameLabel: string;
  amountLabel: string;
  rows: OpeningBalanceRowDraft[];
  error?: string;
  onAdd: () => void;
  onUpdate: (id: string, field: "name" | "amount", value: string) => void;
  onRemove: (id: string) => void;
};

function BalanceRows({
  kind,
  title,
  description,
  addLabel,
  nameLabel,
  amountLabel,
  rows,
  error,
  onAdd,
  onUpdate,
  onRemove,
}: BalanceRowsProps) {
  const errorId = `${kind}-opening-balance-error`;

  return (
    <div className="mt-6">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
        <div>
          <h3 className="text-sm font-medium text-foreground">{title}</h3>
          <p className="mt-1 text-[13px] leading-5 text-muted">{description}</p>
        </div>
        <button
          type="button"
          onClick={onAdd}
          className="inline-flex w-fit shrink-0 items-center justify-center gap-1.5 rounded-lg border border-border bg-surface min-h-10 px-3 py-2 text-sm font-medium text-foreground transition hover:bg-surface-muted focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-primary/25"
        >
          <Plus className="h-4 w-4" aria-hidden="true" />
          {addLabel}
        </button>
      </div>

      {rows.length === 0 ? (
        <p className="mt-3 rounded-lg border border-dashed border-border px-3.5 py-3 text-[13px] text-subtle">
          None added yet.
        </p>
      ) : (
        <ul className="mt-3 space-y-3">
          {rows.map((row, index) => (
            <li
              key={row.id}
              className="grid gap-3 rounded-xl border border-border bg-surface p-3 sm:grid-cols-[minmax(0,1fr)_170px_auto] sm:items-start"
            >
              <TextField
                id={`${row.id}-name`}
                name={`${kind}-${index}-name`}
                label={nameLabel}
                placeholder="Name"
                autoComplete="off"
                required={false}
                value={row.name}
                onChange={(value) => onUpdate(row.id, "name", value)}
              />
              <TextField
                id={`${row.id}-amount`}
                name={`${kind}-${index}-amount`}
                label={amountLabel}
                prefix="₦"
                inputMode="decimal"
                placeholder="0.00"
                autoComplete="off"
                required={false}
                value={row.amount}
                describedBy={error ? errorId : undefined}
                onChange={(value) => onUpdate(row.id, "amount", value)}
              />
              <button
                type="button"
                onClick={() => onRemove(row.id)}
                aria-label={`Remove ${row.name.trim() || kind}`}
                className="mt-0 inline-flex h-11 w-11 items-center justify-center justify-self-end rounded-lg border border-border bg-surface text-muted transition hover:bg-surface-muted hover:text-error focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-primary/25 sm:mt-7"
              >
                <Trash2 className="h-4 w-4" aria-hidden="true" />
              </button>
            </li>
          ))}
        </ul>
      )}

      {error ? <FieldError id={errorId} message={error} /> : null}
    </div>
  );
}

function SummaryRow({ label, value }: { label: string; value: number }) {
  return (
    <div className="flex items-baseline justify-between gap-4 py-1.5">
      <dt className="text-sm text-muted">{label}</dt>
      <dd className="text-sm font-medium tabular-nums text-foreground">
        {formatNaira(value)}
      </dd>
    </div>
  );
}

export function OpeningBalanceFields({
  fields,
  errors,
  optional = true,
}: OpeningBalanceFieldsProps) {
  const { summary } = fields;

  return (
    <section aria-labelledby="opening-balances-heading" className="mt-8">
      <div className="border-t border-border pt-6">
        {optional ? (
          <p className="text-[12px] font-medium uppercase tracking-[0.16em] text-eyebrow">
            Optional
          </p>
        ) : null}
        <h2
          id="opening-balances-heading"
          className={`${optional ? "mt-1.5" : ""} font-display text-[1.35rem] leading-tight tracking-[-0.01em]`}
        >
          {optional ? "Starting balances" : "Opening balances"}
        </h2>
        <p className="mt-1.5 max-w-xl text-[13px] leading-5 text-muted">
          {optional
            ? "Add what the business already had on its opening date, like cash in hand or money customers owe you. Leave everything blank to start from zero."
            : "Enter what the business already had on its opening date, like cash in hand or money customers owe you."}
        </p>
      </div>

      <div className="mt-5 max-w-xs">
        <TextField
          id="opening-date"
          name="openingDate"
          type="date"
          label="Opening date"
          required={false}
          value={fields.openingDate}
          error={errors.openingDate?.[0]}
          onChange={fields.changeOpeningDate}
        />
      </div>

      <div className="mt-4 grid gap-3 sm:grid-cols-2">
        <TextField
          id="opening-cash"
          name="cash"
          label="Cash in hand"
          prefix="₦"
          inputMode="decimal"
          placeholder="0.00"
          autoComplete="off"
          required={false}
          value={fields.cash}
          error={errors.cash?.[0]}
          onChange={fields.changeCash}
        />
        <TextField
          id="opening-bank"
          name="bank"
          label="Money in bank"
          prefix="₦"
          inputMode="decimal"
          placeholder="0.00"
          autoComplete="off"
          required={false}
          value={fields.bank}
          error={errors.bank?.[0]}
          onChange={fields.changeBank}
        />
      </div>

      <BalanceRows
        kind="customer"
        title="Customers who owe you"
        description="Add customers who still need to pay the business."
        addLabel="Add customer"
        nameLabel="Customer name"
        amountLabel="Amount owed"
        rows={fields.customers}
        error={errors.customers?.[0]}
        onAdd={fields.addCustomer}
        onUpdate={fields.updateCustomer}
        onRemove={fields.removeCustomer}
      />

      <BalanceRows
        kind="supplier"
        title="Suppliers you owe"
        description="Add suppliers the business still needs to pay."
        addLabel="Add supplier"
        nameLabel="Supplier name"
        amountLabel="Amount owed"
        rows={fields.suppliers}
        error={errors.suppliers?.[0]}
        onAdd={fields.addSupplier}
        onUpdate={fields.updateSupplier}
        onRemove={fields.removeSupplier}
      />

      {errors.form ? (
        <FieldError id="opening-balance-form-error" message={errors.form[0]} />
      ) : null}

      <div className="mt-8 rounded-xl border border-border bg-surface-muted p-4">
        <div className="flex flex-wrap items-baseline justify-between gap-2">
          <h3 className="font-display text-[1.15rem] leading-tight tracking-[-0.01em]">
            Summary
          </h3>
          <p className="text-xs text-subtle">Updates as you type</p>
        </div>
        <dl className="mt-3 divide-y divide-border/70" aria-live="polite">
          <SummaryRow label="Total cash" value={summary.cash} />
          <SummaryRow label="Total bank" value={summary.bank} />
          <SummaryRow label="Total receivables" value={summary.receivables} />
          <SummaryRow label="Total payables" value={summary.payables} />
          <div className="flex items-start justify-between gap-4 border-t border-border pt-3">
            <dt>
              <span className="block text-sm font-medium text-foreground">
                Owner&apos;s capital
              </span>
              <span className="mt-0.5 block text-xs leading-5 text-muted">
                Cash + bank + receivables − payables
              </span>
            </dt>
            <dd className="font-display text-[1.35rem] leading-none tracking-[-0.01em] tabular-nums text-foreground">
              {formatNaira(summary.ownersCapital)}
            </dd>
          </div>
        </dl>
      </div>
    </section>
  );
}
