"use client";

import { AlertCircle, ArrowLeft, Check, LoaderCircle } from "lucide-react";
import Link from "next/link";

import { TextField } from "@/components/auth/text-field";

import { useBusinessForm } from "./use-business-form";

type BusinessFormProps = {
  eyebrow?: string;
  title?: string;
  description?: string;
  backHref?: string;
  showSkip?: boolean;
};

export function BusinessForm({
  eyebrow = "Welcome to Bookkeeper",
  title = "Set up your first business",
  description = "A business is the home for your books. It keeps income, expenses, and reports together, so every number has a place from day one.",
  backHref,
  showSkip = true,
}: BusinessFormProps) {
  const form = useBusinessForm();

  return (
    <div className="w-full max-w-md">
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

      <div className="mt-5 rounded-lg border border-border bg-surface-muted px-4 py-3">
        <ul className="space-y-1.5 text-[13px] leading-5 text-muted">
          <li className="flex gap-2">
            <Check
              className="mt-0.5 h-3.5 w-3.5 shrink-0 text-success"
              aria-hidden="true"
            />
            Track income and expenses in one place.
          </li>
          <li className="flex gap-2">
            <Check
              className="mt-0.5 h-3.5 w-3.5 shrink-0 text-success"
              aria-hidden="true"
            />
            Keep reports tied to the right set of books.
          </li>
          <li className="flex gap-2">
            <Check
              className="mt-0.5 h-3.5 w-3.5 shrink-0 text-success"
              aria-hidden="true"
            />
            Add more businesses later when you need them.
          </li>
        </ul>
      </div>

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

        <button
          type="submit"
          disabled={form.pending}
          className="mt-6 inline-flex w-full items-center justify-center gap-2 rounded-lg bg-primary px-4 py-3 text-[15px] font-medium text-primary-foreground transition hover:bg-primary-hover focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-primary/25 disabled:cursor-not-allowed disabled:opacity-70"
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
          <Link
            href="/businesses"
            className="text-sm font-medium text-primary underline underline-offset-4 transition hover:text-primary-hover"
          >
            Skip for now
          </Link>
          <p className="mt-1 text-xs leading-5 text-subtle">
            You can add a business later.
          </p>
        </div>
      ) : null}
    </div>
  );
}
