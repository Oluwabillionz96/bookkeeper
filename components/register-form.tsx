"use client";

import {
  AlertCircle,
  Check,
  Circle,
  Eye,
  EyeOff,
  LoaderCircle,
  ShieldCheck,
} from "lucide-react";
import { useRouter } from "next/navigation";
import { type FormEvent, useState } from "react";

import { getPasswordIssue, passwordRules } from "@/libs/password";

type FieldErrors = {
  name?: string[];
  email?: string[];
  password?: string[];
};

const strengthLevels = [
  { label: "—", text: "text-[#626F66]", bar: "bg-[#C7CEC3]", percent: 0 },
  { label: "Weak", text: "text-[#A23226]", bar: "bg-[#B23A2E]", percent: 25 },
  { label: "Fair", text: "text-[#8A5A12]", bar: "bg-[#C08A2E]", percent: 50 },
  { label: "Good", text: "text-[#5A6A22]", bar: "bg-[#7C8C34]", percent: 75 },
  { label: "Strong", text: "text-[#1B6A4B]", bar: "bg-[#217A57]", percent: 100 },
] as const;

const inputClass =
  "mt-2 w-full rounded-lg border bg-white px-3.5 py-2.5 text-[15px] text-[#10231D] outline-none transition placeholder:text-[#6F7D74] focus:ring-4";

function fieldClass(hasError: boolean) {
  return `${inputClass} ${
    hasError
      ? "border-[#C25B4B] focus:border-[#B23A2E] focus:ring-[#B23A2E]/12"
      : "border-[#D5DCD1] focus:border-[#0E2B22] focus:ring-[#0E2B22]/10"
  }`;
}

function errorText(id: string, message: string) {
  return (
    <p
      id={id}
      className="mt-1.5 flex items-center gap-1.5 text-[13px] text-[#B23A2E]"
    >
      <AlertCircle className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
      {message}
    </p>
  );
}

export function RegisterForm() {
  const router = useRouter();
  const [pending, setPending] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [fieldErrors, setFieldErrors] = useState<FieldErrors>({});
  const [password, setPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [confirmError, setConfirmError] = useState<string | null>(null);
  const [showPassword, setShowPassword] = useState(false);
  const [showConfirmPassword, setShowConfirmPassword] = useState(false);

  const metCount = passwordRules.filter((rule) => rule.test(password)).length;
  const score =
    password.length === 0
      ? 0
      : metCount <= 2
        ? 1
        : metCount === 3
          ? 2
          : metCount === 4
            ? 3
            : 4;
  const strength = strengthLevels[score];

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();

    if (pending) {
      return;
    }

    setError(null);
    setFieldErrors({});
    setConfirmError(null);

    const passwordIssue = getPasswordIssue(password);

    if (passwordIssue) {
      setFieldErrors({ password: [passwordIssue] });
      return;
    }

    if (confirmPassword.length === 0) {
      setConfirmError("Confirm your password");
      return;
    }

    if (password !== confirmPassword) {
      setConfirmError("Passwords do not match");
      return;
    }

    setPending(true);

    const form = new FormData(event.currentTarget);

    try {
      const response = await fetch("/api/auth/register", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          name: String(form.get("name") ?? ""),
          email: String(form.get("email") ?? ""),
          password,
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
          className="mt-6 flex items-start gap-2 rounded-lg border border-[#E4C4BE] bg-[#FBEFEC] px-3.5 py-2.5 text-sm text-[#8E2F24]"
        >
          <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" aria-hidden="true" />
          <span>{error}</span>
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
          {fieldErrors.name
            ? errorText("name-error", fieldErrors.name[0])
            : null}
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
          {fieldErrors.email
            ? errorText("email-error", fieldErrors.email[0])
            : null}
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
              value={password}
              onChange={(event) => {
                setPassword(event.target.value);
                setConfirmError(null);
                setFieldErrors((previous) =>
                  previous.password
                    ? { ...previous, password: undefined }
                    : previous,
                );
              }}
              aria-invalid={Boolean(fieldErrors.password)}
              aria-describedby={
                fieldErrors.password
                  ? "password-error password-requirements"
                  : "password-requirements"
              }
              className={`${fieldClass(Boolean(fieldErrors.password))} pr-11`}
            />
            <button
              type="button"
              onClick={() => setShowPassword((value) => !value)}
              aria-label={showPassword ? "Hide password" : "Show password"}
              aria-pressed={showPassword}
              className="absolute right-1.5 top-1/2 -translate-y-1/2 rounded-md p-2 text-[#5C6B63] transition hover:bg-[#EEF1E9] hover:text-[#0E2B22] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#0E2B22]/25"
            >
              {showPassword ? (
                <EyeOff className="h-4 w-4" aria-hidden="true" />
              ) : (
                <Eye className="h-4 w-4" aria-hidden="true" />
              )}
            </button>
          </div>

          {fieldErrors.password
            ? errorText("password-error", fieldErrors.password[0])
            : null}

          <div className="mt-3">
            <div className="flex items-center justify-between gap-3">
              <span className="text-[13px] text-[#626F66]">
                Password strength
              </span>
              <span
                aria-live="polite"
                className={`text-[13px] font-medium ${strength.text}`}
              >
                {strength.label}
              </span>
            </div>
            <div
              role="progressbar"
              aria-label="Password strength"
              aria-valuemin={0}
              aria-valuemax={4}
              aria-valuenow={score}
              aria-valuetext={
                password.length === 0
                  ? "No password entered"
                  : `${strength.label}, ${metCount} of ${passwordRules.length} requirements met`
              }
              className="mt-1.5 h-1.5 w-full overflow-hidden rounded-full bg-[#E1E6DB]"
            >
              <div
                className={`h-full rounded-full transition-[width] duration-300 ease-out motion-reduce:transition-none ${strength.bar}`}
                style={{ width: `${strength.percent}%` }}
              />
            </div>
          </div>

          <ul
            id="password-requirements"
            className="mt-3 grid gap-1.5 sm:grid-cols-2"
          >
            {passwordRules.map((rule) => {
              const met = rule.test(password);

              return (
                <li
                  key={rule.key}
                  className={`flex items-center gap-1.5 text-[13px] ${
                    met ? "text-[#1B6A4B]" : "text-[#626F66]"
                  }`}
                >
                  {met ? (
                    <Check
                      className="h-3.5 w-3.5 shrink-0"
                      aria-hidden="true"
                    />
                  ) : (
                    <Circle
                      className="h-3.5 w-3.5 shrink-0 text-[#6F7D74]"
                      aria-hidden="true"
                    />
                  )}
                  <span className="sr-only">
                    {met ? "Met: " : "Not met: "}
                  </span>
                  {rule.label}
                </li>
              );
            })}
          </ul>
        </div>

        <div className="mt-5">
          <label
            htmlFor="confirmPassword"
            className="block text-sm font-medium text-[#24382F]"
          >
            Confirm password
          </label>
          <div className="relative">
            <input
              id="confirmPassword"
              name="confirmPassword"
              type={showConfirmPassword ? "text" : "password"}
              autoComplete="new-password"
              required
              value={confirmPassword}
              onChange={(event) => {
                setConfirmPassword(event.target.value);
                setConfirmError(null);
              }}
              aria-invalid={Boolean(confirmError)}
              aria-describedby={
                confirmError ? "confirm-password-error" : undefined
              }
              className={`${fieldClass(Boolean(confirmError))} pr-11`}
            />
            <button
              type="button"
              onClick={() => setShowConfirmPassword((value) => !value)}
              aria-label={
                showConfirmPassword
                  ? "Hide confirmed password"
                  : "Show confirmed password"
              }
              aria-pressed={showConfirmPassword}
              className="absolute right-1.5 top-1/2 -translate-y-1/2 rounded-md p-2 text-[#5C6B63] transition hover:bg-[#EEF1E9] hover:text-[#0E2B22] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#0E2B22]/25"
            >
              {showConfirmPassword ? (
                <EyeOff className="h-4 w-4" aria-hidden="true" />
              ) : (
                <Eye className="h-4 w-4" aria-hidden="true" />
              )}
            </button>
          </div>
          {confirmError
            ? errorText("confirm-password-error", confirmError)
            : null}
        </div>

        <button
          type="submit"
          disabled={pending}
          className="mt-7 inline-flex w-full items-center justify-center gap-2 rounded-lg bg-[#0E2B22] px-4 py-3 text-[15px] font-medium text-[#F3F8F2] transition hover:bg-[#17453A] focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-[#0E2B22]/25 disabled:cursor-not-allowed disabled:opacity-70"
        >
          {pending ? (
            <>
              <LoaderCircle
                className="h-4 w-4 animate-spin motion-reduce:animate-none"
                aria-hidden="true"
              />
              Creating account
            </>
          ) : (
            "Create account"
          )}
        </button>
      </form>

      <p className="mt-6 flex items-start gap-1.5 text-xs leading-5 text-[#626F66]">
        <ShieldCheck
          className="mt-0.5 h-3.5 w-3.5 shrink-0"
          aria-hidden="true"
        />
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
