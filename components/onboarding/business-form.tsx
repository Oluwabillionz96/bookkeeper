"use client";

import { AlertCircle, ArrowLeft, LoaderCircle } from "lucide-react";
import Link from "next/link";

import { TextField } from "@/components/auth/text-field";
import { OpeningBalanceFields } from "@/components/opening-balances/opening-balance-fields";

import { useBusinessForm } from "./use-business-form";

type BusinessFormProps = {
  eyebrow?: string;
  title?: string;
  description?: string;
  backHref?: string;
  showSkip?: boolean;
  initialOpeningDate?: string;
};

export function BusinessForm({
  eyebrow = "Welcome to Bookkeeper",
  title = "Set up your first business",
  description = "A business is the home for your books. It keeps income, expenses, and reports together, so every number has a place from day one.",
  backHref,
  showSkip = true,
  initialOpeningDate,
}: BusinessFormProps) {
  const form = useBusinessForm(initialOpeningDate);

  return (
    <div className="w-full max-w-xl">
      {backHref ? (
        <Link
          href={backHref}
          className="mb-6 inline-flex items-center gap-1.5 text-sm font-medium text-muted transition hover:text-foreground focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-primary/25"
        >
          <ArrowLeft className="h-4 w-4" aria-hidden="true" />
          Back to businesses
        </Link>
      ) : null}
      <p className="text-[12px] font-medium uppercase tracking-[0.16em] text-eyebrow">
        {eyebrow}
      </p>
      <h2 className="mt-3 font-display text-[2rem] leading-tight tracking-[-0.01em] text-foreground">
        {title}
      </h2>
      <p className="mt-2 text-[15px] leading-6 text-muted">{description}</p>

      {form.error ? (
        <div
          role="alert"
          className="mt-6 flex items-start gap-2 rounded-lg border border-error-border bg-error-surface px-3.5 py-2.5 text-sm text-error"
        >
          <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" aria-hidden="true" />
          <span>{form.error}</span>
        </div>
      ) : null}

      <form onSubmit={form.handleSubmit} noValidate className="mt-6">
        <TextField
          id="name"
          name="name"
          label="Business name"
          autoComplete="organization"
          value={form.name}
          error={form.fieldErrors.name?.[0]}
          onChange={form.changeName}
        />

        <OpeningBalanceFields
          fields={form.opening}
          errors={form.fieldErrors}
        />

        <button
          type="submit"
          disabled={form.pending}
          className="mt-8 inline-flex w-full items-center justify-center gap-2 rounded-lg bg-primary px-4 py-3 text-[15px] font-medium text-primary-foreground transition hover:bg-primary-hover focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-primary/25 disabled:cursor-not-allowed disabled:opacity-70"
        >
          {form.pending ? (
            <>
              <LoaderCircle
                className="h-4 w-4 animate-spin motion-reduce:animate-none"
                aria-hidden="true"
              />
              Creating business
            </>
          ) : (
            "Create business"
          )}
        </button>
      </form>

      {showSkip ? (
        <div className="mt-6 text-center">
          <button
            type="button"
            onClick={form.handleSkip}
            disabled={form.pending}
            className="text-sm font-medium text-primary underline underline-offset-4 transition hover:text-primary-hover focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-primary/25 disabled:cursor-not-allowed disabled:opacity-60"
          >
            Skip for now
          </button>
          <p className="mx-auto mt-1 max-w-sm text-xs leading-5 text-subtle">
            Create the business with zero opening balances. You can add them
            later from the dashboard.
          </p>
        </div>
      ) : null}
    </div>
  );
}
