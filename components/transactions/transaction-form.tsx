"use client";

import { AlertCircle, Check, LoaderCircle } from "lucide-react";

import { FieldError } from "@/components/auth/field-error";
import { fieldClass } from "@/components/auth/field-styles";
import { TextField } from "@/components/auth/text-field";
import type { CustomerOption } from "@/libs/customers";
import type { SupplierOption } from "@/libs/suppliers";
import { transactionScenarioOptions } from "@/libs/transaction-scenarios";

import { useTransactionForm } from "./use-transaction-form";

type TransactionFormProps = {
  businessId: string;
  customers: CustomerOption[];
  suppliers: SupplierOption[];
};

const paymentMethods = [
  { value: "cash", label: "Cash" },
  { value: "bank", label: "Bank" },
] as const;

export function TransactionForm({
  businessId,
  customers,
  suppliers,
}: TransactionFormProps) {
  const form = useTransactionForm(businessId, customers, suppliers);
  const scenarioError = form.fieldErrors.scenario?.[0];
  const paymentMethodError = form.fieldErrors.paymentMethod?.[0];
  const customerError = form.fieldErrors.customerId?.[0];
  const supplierError = form.fieldErrors.supplierId?.[0];
  const scenarioDescribedBy =
    [
      form.scenarioHint ? "transaction-scenario-hint" : null,
      scenarioError ? "transaction-scenario-error" : null,
    ]
      .filter(Boolean)
      .join(" ") || undefined;

  return (
    <div className="mt-8">
      {form.success ? (
        <div
          role="status"
          className="mb-6 flex items-start gap-2 rounded-lg border border-success/30 bg-success/10 px-3.5 py-2.5 text-sm text-success-text"
        >
          <Check className="mt-0.5 h-4 w-4 shrink-0" aria-hidden="true" />
          <span>Transaction recorded. Opening the dashboard…</span>
        </div>
      ) : null}

      {form.error ? (
        <div
          role="alert"
          className="mb-6 flex items-start gap-2 rounded-lg border border-error-border bg-error-surface px-3.5 py-2.5 text-sm text-error"
        >
          <AlertCircle
            className="mt-0.5 h-4 w-4 shrink-0"
            aria-hidden="true"
          />
          <span>{form.error}</span>
        </div>
      ) : null}

      <form onSubmit={form.handleSubmit} noValidate>
        <fieldset
          disabled={form.pending}
          className="m-0 min-w-0 border-0 p-0"
        >
          <div>
            <label
              htmlFor="scenario"
              className="block text-sm font-medium text-label"
            >
              Transaction type
            </label>
            <select
              id="scenario"
              name="scenario"
              required
              value={form.scenario}
              onChange={(event) => form.changeScenario(event.target.value)}
              aria-invalid={Boolean(scenarioError)}
              aria-describedby={scenarioDescribedBy}
              className={`${fieldClass(Boolean(scenarioError))} mt-2`}
            >
              <option value="">Choose what happened</option>
              {transactionScenarioOptions.map((option) => (
                <option key={option.value} value={option.value}>
                  {option.label}
                </option>
              ))}
            </select>
            {form.scenarioHint ? (
              <p
                id="transaction-scenario-hint"
                className="mt-1.5 text-[13px] leading-5 text-muted"
              >
                {form.scenarioHint}
              </p>
            ) : null}
            {scenarioError ? (
              <FieldError
                id="transaction-scenario-error"
                message={scenarioError}
              />
            ) : null}
          </div>

          <TextField
            id="description"
            name="description"
            label="Description"
            autoComplete="off"
            placeholder="e.g. Sold two bags of rice"
            value={form.description}
            error={form.fieldErrors.description?.[0]}
            onChange={form.changeDescription}
            className="mt-5"
          />

          <TextField
            id="amount"
            name="amount"
            label="Amount"
            autoComplete="off"
            placeholder="0.00"
            prefix="₦"
            inputMode="decimal"
            describedBy="transaction-amount-preview"
            value={form.amount}
            error={form.fieldErrors.amount?.[0]}
            onBlur={form.formatAmount}
            onChange={form.changeAmount}
            className="mt-5"
          />
          <p
            id="transaction-amount-preview"
            className="mt-1.5 text-[13px] leading-5 text-muted"
          >
            {form.amountPreview
              ? `Records as ${form.amountPreview}`
              : "Enter an amount in naira."}
          </p>

          {form.showPaymentMethod ? (
            <fieldset
              className="mt-5"
              aria-invalid={Boolean(paymentMethodError)}
              aria-describedby={
                paymentMethodError
                  ? "transaction-payment-method-error"
                  : undefined
              }
            >
              <legend className="text-sm font-medium text-label">
                Payment method
              </legend>
              <div className="mt-2 grid grid-cols-2 gap-2">
                {!form.requiresPaymentMethod ? (
                  <label
                    className={`flex cursor-pointer items-center gap-2 rounded-lg border px-3.5 py-2.5 text-sm font-medium transition ${
                      form.paymentMethod === null
                        ? "border-primary bg-surface-muted text-foreground"
                        : "border-border bg-surface text-muted hover:text-foreground"
                    }`}
                  >
                    <input
                      type="radio"
                      name="paymentMethod"
                      value="none"
                      checked={form.paymentMethod === null}
                      onChange={() => form.changePaymentMethod(null)}
                      className="h-4 w-4 accent-primary"
                    />
                    No payment now
                  </label>
                ) : null}
                {paymentMethods.map((method) => (
                  <label
                    key={method.value}
                    className={`flex cursor-pointer items-center gap-2 rounded-lg border px-3.5 py-2.5 text-sm font-medium transition ${
                      form.paymentMethod === method.value
                        ? "border-primary bg-surface-muted text-foreground"
                        : "border-border bg-surface text-muted hover:text-foreground"
                    }`}
                  >
                    <input
                      type="radio"
                      name="paymentMethod"
                      value={method.value}
                      checked={form.paymentMethod === method.value}
                      onChange={() => form.changePaymentMethod(method.value)}
                      className="h-4 w-4 accent-primary"
                    />
                    {method.label}
                  </label>
                ))}
              </div>
              {paymentMethodError ? (
                <FieldError
                  id="transaction-payment-method-error"
                  message={paymentMethodError}
                />
              ) : null}
            </fieldset>
          ) : null}

          {form.showCustomer ? (
            <div className="mt-5">
              <div className="flex items-center justify-between gap-3">
                <label
                  htmlFor="customerId"
                  className="block text-sm font-medium text-label"
                >
                  Customer
                </label>
                <button
                  type="button"
                  onClick={form.toggleNewCustomer}
                  className="rounded text-[13px] font-medium text-primary underline-offset-4 transition hover:underline focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-primary/25"
                >
                  {form.showNewCustomer ? "Cancel" : "Add new customer"}
                </button>
              </div>
              <select
                id="customerId"
                name="customerId"
                value={form.customerId}
                onChange={(event) => form.changeCustomerId(event.target.value)}
                aria-invalid={Boolean(customerError)}
                aria-describedby={
                  customerError ? "transaction-customer-error" : undefined
                }
                className={`${fieldClass(Boolean(customerError))} mt-2`}
              >
                <option value="">Choose a customer</option>
                {form.customers.map((customer) => (
                  <option key={customer.id} value={customer.id}>
                    {customer.name}
                  </option>
                ))}
              </select>
              {customerError ? (
                <FieldError
                  id="transaction-customer-error"
                  message={customerError}
                />
              ) : null}

              {form.showNewCustomer ? (
                <div className="mt-3 rounded-xl border border-border bg-surface-muted p-3">
                  <TextField
                    id="newCustomerName"
                    name="newCustomerName"
                    label="New customer name"
                    autoComplete="off"
                    placeholder="e.g. Ada Obi"
                    value={form.newCustomerName}
                    error={form.fieldErrors.customerName?.[0]}
                    onChange={form.changeNewCustomerName}
                  />
                  <button
                    type="button"
                    onClick={form.createNewCustomer}
                    disabled={form.creatingCustomer}
                    className="mt-3 inline-flex min-h-11 items-center justify-center rounded-lg border border-border bg-surface px-4 py-2.5 text-sm font-medium text-foreground transition hover:bg-surface-muted focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-primary/25 disabled:cursor-not-allowed disabled:opacity-60"
                  >
                    {form.creatingCustomer
                      ? "Saving customer"
                      : "Save customer"}
                  </button>
                </div>
              ) : null}

              {form.customerActionError ? (
                <p
                  role="alert"
                  className="mt-2 text-[13px] leading-5 text-error"
                >
                  {form.customerActionError}
                </p>
              ) : null}
            </div>
          ) : null}

          {form.showSupplier ? (
            <div className="mt-5">
              <div className="flex items-center justify-between gap-3">
                <label
                  htmlFor="supplierId"
                  className="block text-sm font-medium text-label"
                >
                  Supplier
                </label>
                <button
                  type="button"
                  onClick={form.toggleNewSupplier}
                  className="rounded text-[13px] font-medium text-primary underline-offset-4 transition hover:underline focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-primary/25"
                >
                  {form.showNewSupplier ? "Cancel" : "Add new supplier"}
                </button>
              </div>
              <select
                id="supplierId"
                name="supplierId"
                value={form.supplierId}
                onChange={(event) => form.changeSupplierId(event.target.value)}
                aria-invalid={Boolean(supplierError)}
                aria-describedby={
                  supplierError ? "transaction-supplier-error" : undefined
                }
                className={`${fieldClass(Boolean(supplierError))} mt-2`}
              >
                <option value="">Choose a supplier</option>
                {form.suppliers.map((supplier) => (
                  <option key={supplier.id} value={supplier.id}>
                    {supplier.name}
                  </option>
                ))}
              </select>
              {supplierError ? (
                <FieldError
                  id="transaction-supplier-error"
                  message={supplierError}
                />
              ) : null}

              {form.showNewSupplier ? (
                <div className="mt-3 rounded-xl border border-border bg-surface-muted p-3">
                  <TextField
                    id="newSupplierName"
                    name="newSupplierName"
                    label="New supplier name"
                    autoComplete="off"
                    placeholder="e.g. Ada Supplies"
                    value={form.newSupplierName}
                    error={form.fieldErrors.supplierName?.[0]}
                    onChange={form.changeNewSupplierName}
                  />
                  <button
                    type="button"
                    onClick={form.createNewSupplier}
                    disabled={form.creatingSupplier}
                    className="mt-3 inline-flex min-h-11 items-center justify-center rounded-lg border border-border bg-surface px-4 py-2.5 text-sm font-medium text-foreground transition hover:bg-surface-muted focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-primary/25 disabled:cursor-not-allowed disabled:opacity-60"
                  >
                    {form.creatingSupplier
                      ? "Saving supplier"
                      : "Save supplier"}
                  </button>
                </div>
              ) : null}

              {form.supplierActionError ? (
                <p
                  role="alert"
                  className="mt-2 text-[13px] leading-5 text-error"
                >
                  {form.supplierActionError}
                </p>
              ) : null}
            </div>
          ) : null}

          <TextField
            id="transactionDate"
            name="transactionDate"
            label="Transaction date"
            type="date"
            value={form.transactionDate}
            error={form.fieldErrors.transactionDate?.[0]}
            onChange={form.changeTransactionDate}
            className="mt-5"
          />
        </fieldset>

        <button
          type="submit"
          disabled={form.pending}
          className="mt-7 inline-flex w-full items-center justify-center gap-2 rounded-lg bg-primary px-4 py-3 text-[15px] font-medium text-primary-foreground transition hover:bg-primary-hover focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-primary/25 disabled:cursor-not-allowed disabled:opacity-70"
        >
          {form.success ? (
            <>
              <Check className="h-4 w-4" aria-hidden="true" />
              Saved
            </>
          ) : form.pending ? (
            <>
              <LoaderCircle
                className="h-4 w-4 animate-spin motion-reduce:animate-none"
                aria-hidden="true"
              />
              Recording transaction
            </>
          ) : (
            "Record transaction"
          )}
        </button>
      </form>
    </div>
  );
}
