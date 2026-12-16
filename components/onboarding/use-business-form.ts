"use client";

import { useRouter } from "next/navigation";
import { type FormEvent, useState } from "react";

import { createBusiness } from "@/app/businesses/actions";
import { validateOpeningBalanceDraft } from "@/libs/opening-balance-form";
import { getBusinessNameIssue } from "@/libs/validation";

import { useOpeningBalanceFields } from "@/components/opening-balances/use-opening-balance-fields";

export type BusinessFieldErrors = {
  name?: string[];
  openingDate?: string[];
  cash?: string[];
  bank?: string[];
  customers?: string[];
  suppliers?: string[];
  form?: string[];
  [key: string]: string[] | undefined;
};

export function useBusinessForm(initialOpeningDate?: string) {
  const router = useRouter();
  const [pending, setPending] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [fieldErrors, setFieldErrors] = useState<BusinessFieldErrors>({});
  const [name, setName] = useState("");

  function clearFieldError(field: keyof BusinessFieldErrors) {
    setError(null);
    setFieldErrors((previous) => {
      if (!previous[field] && (field === "name" || !previous.form)) {
        return previous;
      }

      const next = { ...previous };
      delete next[field];

      if (field !== "name") {
        delete next.form;
      }

      return next;
    });
  }

  const opening = useOpeningBalanceFields(initialOpeningDate, clearFieldError);

  function changeName(value: string) {
    setName(value);
    clearFieldError("name");
  }

  function resetForm() {
    setName("");
    setError(null);
    setFieldErrors({});
    opening.reset();
  }

  async function submitBusiness(skipOpeningBalances: boolean) {
    if (pending) {
      return;
    }

    setError(null);

    const nameIssue = getBusinessNameIssue(name);
    const nextFieldErrors: BusinessFieldErrors = {};

    if (nameIssue) {
      nextFieldErrors.name = [nameIssue];
    }

    let openingPayload: ReturnType<
      typeof validateOpeningBalanceDraft
    >["payload"] | null = null;

    if (!skipOpeningBalances) {
      const openingValidation = validateOpeningBalanceDraft(opening.draft);

      Object.assign(nextFieldErrors, openingValidation.errors);

      if (openingValidation.hasNonBlankInput) {
        openingPayload = openingValidation.payload;
      }
    }

    if (Object.keys(nextFieldErrors).length > 0) {
      setFieldErrors(nextFieldErrors);
      return;
    }

    setFieldErrors({});
    setPending(true);

    try {
      const result = await createBusiness({
        name: name.trim(),
        openingBalances: skipOpeningBalances ? null : openingPayload,
      });

      if (result.status === "success") {
        resetForm();
        router.push(`/businesses/${result.businessId}`);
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

      setError(result.message);
    } catch {
      setError(
        "We couldn't reach the server. Check your connection and try again.",
      );
    } finally {
      setPending(false);
    }
  }

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    await submitBusiness(false);
  }

  async function handleSkip() {
    await submitBusiness(true);
  }

  return {
    pending,
    error,
    fieldErrors,
    name,
    opening,
    changeName,
    handleSubmit,
    handleSkip,
  };
}
