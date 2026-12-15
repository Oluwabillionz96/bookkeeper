"use client";

import { useRouter } from "next/navigation";
import { type FormEvent, useState } from "react";

import { createBusiness } from "@/app/businesses/actions";
import { getBusinessNameIssue } from "@/libs/validation";

export type BusinessFieldErrors = {
  name?: string[];
};

export function useBusinessForm() {
  const router = useRouter();
  const [pending, setPending] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [fieldErrors, setFieldErrors] = useState<BusinessFieldErrors>({});
  const [name, setName] = useState("");

  function changeName(value: string) {
    setName(value);
    setError(null);
    setFieldErrors((previous) =>
      previous.name ? { ...previous, name: undefined } : previous,
    );
  }

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();

    if (pending) {
      return;
    }

    setError(null);

    const nameIssue = getBusinessNameIssue(name);

    if (nameIssue) {
      setFieldErrors({ name: [nameIssue] });
      return;
    }

    setFieldErrors({});
    setPending(true);

    try {
      const result = await createBusiness({ name: name.trim() });

      if (result.status === "success") {
        router.push("/businesses");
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

  return {
    pending,
    error,
    fieldErrors,
    name,
    changeName,
    handleSubmit,
  };
}
