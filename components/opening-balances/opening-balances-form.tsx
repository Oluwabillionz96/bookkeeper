"use client";

import { AlertCircle, LoaderCircle } from "lucide-react";
import Link from "next/link";

import { OpeningBalanceFields } from "./opening-balance-fields";
import { useOpeningBalancesForm } from "./use-opening-balances-form";

type OpeningBalancesFormProps = {
  businessId: string;
};

export function OpeningBalancesForm({ businessId }: OpeningBalancesFormProps) {
  const form = useOpeningBalancesForm(businessId);

  return (
    <div className="mt-8">
      {form.error ? (
        <div
          role="alert"
          className="mb-6 flex items-start gap-2 rounded-lg border border-error-border bg-error-surface px-3.5 py-2.5 text-sm text-error"
        >
          <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" aria-hidden="true" />
          <span>{form.error}</span>
        </div>
      ) : null}

      <form onSubmit={form.handleSubmit} noValidate>
        <OpeningBalanceFields
          fields={form.opening}
          errors={form.fieldErrors}
          optional={false}
        />

        <div className="mt-8 flex flex-col-reverse gap-3 sm:flex-row sm:justify-end">
          <Link
            href={`/businesses/${businessId}`}
            className="inline-flex min-h-11 items-center justify-center rounded-lg border border-border bg-surface px-4 py-3 text-sm font-medium text-foreground transition hover:bg-surface-muted focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-primary/25"
          >
            Cancel
          </Link>
          <button
            type="submit"
            disabled={form.pending}
            className="inline-flex min-h-11 items-center justify-center gap-2 rounded-lg bg-primary px-4 py-3 text-sm font-medium text-primary-foreground transition hover:bg-primary-hover focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-primary/25 disabled:cursor-not-allowed disabled:opacity-70"
          >
            {form.pending ? (
              <>
                <LoaderCircle
                  className="h-4 w-4 animate-spin motion-reduce:animate-none"
                  aria-hidden="true"
                />
                Saving opening balances
              </>
            ) : (
              "Save opening balances"
            )}
          </button>
        </div>
      </form>
    </div>
  );
}
