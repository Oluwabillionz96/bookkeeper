"use client";

import { useRouter } from "next/navigation";
import { type FormEvent, useState } from "react";

import { addOpeningBalances } from "@/app/businesses/actions";
import { validateOpeningBalanceDraft } from "@/libs/opening-balance-form";

import { useOpeningBalanceFields } from "./use-opening-balance-fields";

export type OpeningBalancesFormFieldErrors = {
  openingDate?: string[];
  cash?: string[];
  bank?: string[];
  customers?: string[];
  suppliers?: string[];
  form?: string[];
  [key: string]: string[] | undefined;
};

export function useOpeningBalancesForm(businessId: string) {
  const router = useRouter();
  const [pending, setPending] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [fieldErrors, setFieldErrors] =
    useState<OpeningBalancesFormFieldErrors>({});

  function clearFieldError(field: keyof OpeningBalancesFormFieldErrors) {
    setError(null);
    setFieldErrors((previous) => {
      if (!previous[field] && !previous.form) {
        return previous;
      }

      const next = { ...previous };
      delete next[field];
      delete next.form;

      return next;
    });
  }

  const opening = useOpeningBalanceFields(undefined, clearFieldError);

  function resetForm() {
    setError(null);
    setFieldErrors({});
    opening.reset();
  }

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();

    if (pending) {
      return;
    }

    setError(null);

    const validation = validateOpeningBalanceDraft(opening.draft, {
      requireBalance: true,
    });

    if (validation.hasErrors) {
      setFieldErrors(validation.errors);
      return;
    }

    setFieldErrors({});
    setPending(true);

    try {
      const result = await addOpeningBalances({
        businessId,
        ...validation.payload,
      });

      if (result.status === "success") {
        resetForm();
        router.push(`/businesses/${businessId}`);
        return;
      }

      if (result.status === "unauthenticated") {
        router.push("/api/auth/logout");
        return;
      }

      if (result.status === "invalid") {
        setFieldErrors(result.fieldErrors);
        return;
      }

      if (result.status === "conflict") {
        setError(result.message);
        return;
      }

      setError(result.message);
    } catch {
      setError(
        "We couldn't reach the server. Check your connection and try again.",
      );
    } finally {
      setPending(false);
    }
  }

  return {
    pending,
    error,
    fieldErrors,
    opening,
    handleSubmit,
  };
}
