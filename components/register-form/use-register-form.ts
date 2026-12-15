"use client";

import { useRouter } from "next/navigation";
import { type FormEvent, useState } from "react";

import { getPasswordIssue } from "@/libs/password";
import { getEmailIssue, getNameIssue } from "@/libs/validation";

export type FieldErrors = {
  name?: string[];
  email?: string[];
  password?: string[];
};

export function useRegisterForm() {
  const router = useRouter();
  const [pending, setPending] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [fieldErrors, setFieldErrors] = useState<FieldErrors>({});
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [confirmError, setConfirmError] = useState<string | null>(null);
  const [showPassword, setShowPassword] = useState(false);
  const [showConfirmPassword, setShowConfirmPassword] = useState(false);

  function clearFieldError(field: keyof FieldErrors) {
    setFieldErrors((previous) =>
      previous[field] ? { ...previous, [field]: undefined } : previous,
    );
  }

  function changeName(value: string) {
    setName(value);
    clearFieldError("name");
  }

  function changeEmail(value: string) {
    setEmail(value);
    clearFieldError("email");
  }

  function changePassword(value: string) {
    setPassword(value);
    setConfirmError(null);
    clearFieldError("password");
  }

  function changeConfirmPassword(value: string) {
    setConfirmPassword(value);
    setConfirmError(null);
  }

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();

    if (pending) {
      return;
    }

    setError(null);
    setConfirmError(null);

    const errors: FieldErrors = {};
    const nameIssue = getNameIssue(name);
    const emailIssue = getEmailIssue(email);
    const passwordIssue = getPasswordIssue(password);

    if (nameIssue) {
      errors.name = [nameIssue];
    }

    if (emailIssue) {
      errors.email = [emailIssue];
    }

    if (passwordIssue) {
      errors.password = [passwordIssue];
    }

    if (Object.keys(errors).length > 0) {
      setFieldErrors(errors);
      return;
    }

    setFieldErrors({});

    if (confirmPassword.length === 0) {
      setConfirmError("Confirm your password");
      return;
    }

    if (password !== confirmPassword) {
      setConfirmError("Passwords do not match");
      return;
    }

    setPending(true);

    try {
      const response = await fetch("/api/auth/register", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          name: name.trim(),
          email: email.trim().toLowerCase(),
          password,
        }),
      });

      if (response.status === 201) {
        router.push("/onboarding");
        return;
      }

      const data = await response.json().catch(() => null);

      if (response.status === 409) {
        setFieldErrors({
          email: [data?.error ?? "That email is already registered."],
        });
        return;
      }

      if (data?.issues) {
        setFieldErrors(data.issues);
        return;
      }

      setError(data?.error ?? "We couldn't create your account.");
    } catch {
      setError("We couldn't reach the server. Check your connection and try again.");
    } finally {
      setPending(false);
    }
  }

  return {
    pending,
    error,
    fieldErrors,
    confirmError,
    name,
    email,
    password,
    confirmPassword,
    showPassword,
    showConfirmPassword,
    changeName,
    changeEmail,
    changePassword,
    changeConfirmPassword,
    togglePassword: () => setShowPassword((value) => !value),
    toggleConfirmPassword: () => setShowConfirmPassword((value) => !value),
    handleSubmit,
  };
}
