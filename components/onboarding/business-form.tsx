"use client";

import { AlertCircle, Check, LoaderCircle } from "lucide-react";
import Link from "next/link";

import { TextField } from "@/components/auth/text-field";

import { useBusinessForm } from "./use-business-form";

export function BusinessForm() {
  const form = useBusinessForm();

  return (
    <div className="w-full max-w-md">
      <p className="text-[12px] font-medium uppercase tracking-[0.16em] text-[#7A6A45]">
        Welcome to Bookkeeper
      </p>
      <h2 className="mt-3 font-display text-[2rem] leading-tight tracking-[-0.01em] text-[#10231D]">
        Set up your first business
      </h2>
      <p className="mt-2 text-[15px] leading-6 text-[#5C6B63]">
        A business is the home for your books. It keeps income, expenses, and
        reports together, so every number has a place from day one.
      </p>

      <div className="mt-5 rounded-lg border border-[#D9DFD2] bg-[#FAFBF7] px-4 py-3">
        <ul className="space-y-1.5 text-[13px] leading-5 text-[#4F5F56]">
          <li className="flex gap-2">
            <Check
              className="mt-0.5 h-3.5 w-3.5 shrink-0 text-[#217A57]"
              aria-hidden="true"
            />
            Track income and expenses in one place.
          </li>
          <li className="flex gap-2">
            <Check
              className="mt-0.5 h-3.5 w-3.5 shrink-0 text-[#217A57]"
              aria-hidden="true"
            />
            Keep reports tied to the right set of books.
          </li>
          <li className="flex gap-2">
            <Check
              className="mt-0.5 h-3.5 w-3.5 shrink-0 text-[#217A57]"
              aria-hidden="true"
            />
            Add more businesses later when you need them.
          </li>
        </ul>
      </div>

      {form.error ? (
        <div
          role="alert"
          className="mt-6 flex items-start gap-2 rounded-lg border border-[#E4C4BE] bg-[#FBEFEC] px-3.5 py-2.5 text-sm text-[#8E2F24]"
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
          className="mt-6 inline-flex w-full items-center justify-center gap-2 rounded-lg bg-[#0E2B22] px-4 py-3 text-[15px] font-medium text-[#F3F8F2] transition hover:bg-[#17453A] focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-[#0E2B22]/25 disabled:cursor-not-allowed disabled:opacity-70"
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

      <div className="mt-6 text-center">
        <Link
          href="/dashboard"
          className="text-sm font-medium text-[#0E2B22] underline underline-offset-4 transition hover:text-[#17453A]"
        >
          Skip for now
        </Link>
        <p className="mt-1 text-xs leading-5 text-[#6F7D74]">
          You can add a business later.
        </p>
      </div>
    </div>
  );
}
