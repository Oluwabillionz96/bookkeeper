"use client";

import { useRouter } from "next/navigation";
import { type FormEvent, useState } from "react";

type FieldErrors = {
  name?: string[];
  email?: string[];
  password?: string[];
};

const inputClass =
  "mt-2 w-full rounded-lg border bg-white px-3.5 py-2.5 text-[15px] text-[#10231D] outline-none transition placeholder:text-[#9AA69E] focus:ring-4";

function fieldClass(hasError: boolean) {
  return `${inputClass} ${
    hasError
      ? "border-[#C25B4B] focus:border-[#B23A2E] focus:ring-[#B23A2E]/12"
      : "border-[#D5DCD1] focus:border-[#0E2B22] focus:ring-[#0E2B22]/10"
  }`;
}

export function RegisterForm() {
  const router = useRouter();
  const [pending, setPending] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [fieldErrors, setFieldErrors] = useState<FieldErrors>({});
  const [showPassword, setShowPassword] = useState(false);

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();

    if (pending) {
      return;
    }

    setPending(true);
    setError(null);
    setFieldErrors({});

    const form = new FormData(event.currentTarget);

    try {
      const response = await fetch("/api/auth/register", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          name: String(form.get("name") ?? ""),
          email: String(form.get("email") ?? ""),
          password: String(form.get("password") ?? ""),
        }),
      });

      if (response.status === 201) {
        router.push("/");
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

  return (
    <div className="w-full max-w-md">
      <h2 className="font-display text-[2rem] leading-tight tracking-[-0.01em] text-[#10231D]">
        Create your account
      </h2>
      <p className="mt-2 text-[15px] leading-6 text-[#5C6B63]">
        Set up your workspace in about a minute.
      </p>

      {error ? (
        <div
          role="alert"
          className="mt-6 rounded-lg border border-[#E4C4BE] bg-[#FBEFEC] px-3.5 py-2.5 text-sm text-[#8E2F24]"
        >
          {error}
        </div>
      ) : null}

      <form onSubmit={handleSubmit} noValidate className="mt-7">
        <div>
          <label
            htmlFor="name"
            className="block text-sm font-medium text-[#24382F]"
          >
            Full name
          </label>
          <input
            id="name"
            name="name"
            type="text"
            autoComplete="name"
            required
            aria-invalid={Boolean(fieldErrors.name)}
            aria-describedby={fieldErrors.name ? "name-error" : undefined}
            className={fieldClass(Boolean(fieldErrors.name))}
          />
          {fieldErrors.name ? (
            <p id="name-error" className="mt-1.5 text-[13px] text-[#B23A2E]">
              {fieldErrors.name.join(" ")}
            </p>
          ) : null}
        </div>

        <div className="mt-5">
          <label
            htmlFor="email"
            className="block text-sm font-medium text-[#24382F]"
          >
            Email
          </label>
          <input
            id="email"
            name="email"
            type="email"
            autoComplete="email"
            required
            aria-invalid={Boolean(fieldErrors.email)}
            aria-describedby={fieldErrors.email ? "email-error" : undefined}
            className={fieldClass(Boolean(fieldErrors.email))}
          />
          {fieldErrors.email ? (
            <p id="email-error" className="mt-1.5 text-[13px] text-[#B23A2E]">
              {fieldErrors.email.join(" ")}
            </p>
          ) : null}
        </div>

        <div className="mt-5">
          <label
            htmlFor="password"
            className="block text-sm font-medium text-[#24382F]"
          >
            Password
          </label>
          <div className="relative">
            <input
              id="password"
              name="password"
              type={showPassword ? "text" : "password"}
              autoComplete="new-password"
              required
              aria-invalid={Boolean(fieldErrors.password)}
              aria-describedby="password-hint"
              className={`${fieldClass(Boolean(fieldErrors.password))} pr-16`}
            />
            <button
              type="button"
              onClick={() => setShowPassword((value) => !value)}
              className="absolute right-2 top-1/2 -translate-y-1/2 rounded-md px-2.5 py-1 text-[13px] font-medium text-[#5C6B63] transition hover:bg-[#EEF1E9] hover:text-[#0E2B22] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#0E2B22]/25"
            >
              {showPassword ? "Hide" : "Show"}
            </button>
          </div>
          <p
            id="password-hint"
            className={`mt-1.5 text-[13px] ${
              fieldErrors.password ? "text-[#B23A2E]" : "text-[#626F66]"
            }`}
          >
            {fieldErrors.password
              ? fieldErrors.password.join(" ")
              : "At least 8 characters, with an uppercase letter, a lowercase letter, a number, and a symbol."}
          </p>
        </div>

        <button
          type="submit"
          disabled={pending}
          className="mt-7 inline-flex w-full items-center justify-center gap-2 rounded-lg bg-[#0E2B22] px-4 py-3 text-[15px] font-medium text-[#F3F8F2] transition hover:bg-[#17453A] focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-[#0E2B22]/25 disabled:cursor-not-allowed disabled:opacity-70"
        >
          {pending ? (
            <>
              <span
                aria-hidden="true"
                className="h-4 w-4 animate-spin rounded-full border-2 border-[#F3F8F2]/35 border-t-[#F3F8F2] motion-reduce:animate-none"
              />
              Creating account
            </>
          ) : (
            "Create account"
          )}
        </button>
      </form>

      <p className="mt-6 text-xs leading-5 text-[#626F66]">
        Passwords are hashed with Argon2 before they are stored.
      </p>

      <p className="mt-8 text-sm text-[#5C6B63]">
        Already have an account?{" "}
        <a
          href="/login"
          className="font-medium text-[#0E2B22] underline underline-offset-4 transition hover:text-[#17453A]"
        >
          Sign in
        </a>
      </p>
    </div>
  );
}
