"use client";

import { useRouter } from "next/navigation";
import { type FormEvent, useState } from "react";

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
      const response = await fetch("/api/businesses", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ name: name.trim() }),
      });

      if (response.status === 201) {
        router.push("/dashboard");
        return;
      }

      if (response.status === 401) {
        router.push("/login");
        return;
      }

      const data = await response.json().catch(() => null);

      if (data?.issues) {
        setFieldErrors(data.issues);
        return;
      }

      setError(data?.error ?? "We couldn't create your business.");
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
