"use client";

import { useRouter } from "next/navigation";
import { type FormEvent, useState } from "react";

import { getEmailIssue } from "@/libs/validation";

export type LoginFieldErrors = {
  email?: string[];
  password?: string[];
};

export function useLoginForm() {
  const router = useRouter();
  const [pending, setPending] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [fieldErrors, setFieldErrors] = useState<LoginFieldErrors>({});
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);

  function clearFieldError(field: keyof LoginFieldErrors) {
    setFieldErrors((previous) =>
      previous[field] ? { ...previous, [field]: undefined } : previous,
    );
  }

  function changeEmail(value: string) {
    setEmail(value);
    clearFieldError("email");
  }

  function changePassword(value: string) {
    setPassword(value);
    clearFieldError("password");
  }

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();

    if (pending) {
      return;
    }

    setError(null);

    const errors: LoginFieldErrors = {};
    const emailIssue = getEmailIssue(email);

    if (emailIssue) {
      errors.email = [emailIssue];
    }

    if (password.length === 0) {
      errors.password = ["Password is required"];
    }

    if (Object.keys(errors).length > 0) {
      setFieldErrors(errors);
      return;
    }

    setFieldErrors({});
    setPending(true);

    try {
      const response = await fetch("/api/auth/login", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          email: email.trim().toLowerCase(),
          password,
        }),
      });

      if (response.ok) {
        router.push("/businesses");
        return;
      }

      const data = await response.json().catch(() => null);

      if (response.status === 401) {
        setError(data?.error ?? "Invalid email or password");
        return;
      }

      if (data?.issues) {
        setFieldErrors(data.issues);
        return;
      }

      setError(data?.error ?? "We couldn't sign you in.");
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
    email,
    password,
    showPassword,
    changeEmail,
    changePassword,
    togglePassword: () => setShowPassword((value) => !value),
    handleSubmit,
  };
}
