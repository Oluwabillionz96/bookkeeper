"use client";

import { AlertCircle, LoaderCircle, ShieldCheck } from "lucide-react";

import { PasswordInput } from "@/components/auth/password-input";
import { TextField } from "@/components/auth/text-field";

import { PasswordField } from "./password-field";
import { useRegisterForm } from "./use-register-form";

export function RegisterForm() {
  const form = useRegisterForm();

  return (
    <div className="w-full max-w-md">
      <h2 className="font-display text-[2rem] leading-tight tracking-[-0.01em] text-foreground">
        Create your account
      </h2>
      <p className="mt-2 text-[15px] leading-6 text-muted">
        Set up your workspace in about a minute.
      </p>

      {form.error ? (
        <div
          role="alert"
          className="mt-6 flex items-start gap-2 rounded-lg border border-error-border bg-error-surface px-3.5 py-2.5 text-sm text-error"
        >
          <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" aria-hidden="true" />
          <span>{form.error}</span>
        </div>
      ) : null}

      <form onSubmit={form.handleSubmit} noValidate className="mt-7">
        <TextField
          id="name"
          name="name"
          label="Full name"
          autoComplete="name"
          value={form.name}
          error={form.fieldErrors.name?.[0]}
          onChange={form.changeName}
        />

        <TextField
          id="email"
          name="email"
          label="Email"
          type="email"
          autoComplete="email"
          value={form.email}
          error={form.fieldErrors.email?.[0]}
          className="mt-5"
          onChange={form.changeEmail}
        />

        <div className="mt-5">
          <PasswordField
            value={form.password}
            visible={form.showPassword}
            error={form.fieldErrors.password?.[0]}
            onChange={form.changePassword}
            onToggle={form.togglePassword}
          />
        </div>

        <div className="mt-5">
          <PasswordInput
            id="confirmPassword"
            name="confirmPassword"
            label="Confirm password"
            value={form.confirmPassword}
            autoComplete="new-password"
            visible={form.showConfirmPassword}
            error={form.confirmError ?? undefined}
            noun="password confirmation"
            onChange={form.changeConfirmPassword}
            onToggle={form.toggleConfirmPassword}
          />
        </div>

        <button
          type="submit"
          disabled={form.pending}
          className="mt-7 inline-flex w-full items-center justify-center gap-2 rounded-lg bg-primary px-4 py-3 text-[15px] font-medium text-primary-foreground transition hover:bg-primary-hover focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-primary/25 disabled:cursor-not-allowed disabled:opacity-70"
        >
          {form.pending ? (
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

      <p className="mt-6 flex items-start gap-1.5 text-xs leading-5 text-subtle">
        <ShieldCheck
          className="mt-0.5 h-3.5 w-3.5 shrink-0"
          aria-hidden="true"
        />
        Passwords are hashed with Argon2 before they are stored.
      </p>

      <p className="mt-8 text-sm text-muted">
        Already have an account?{" "}
        <a
          href="/login"
          className="-my-3 inline-flex min-h-11 items-center py-3 font-medium text-primary underline underline-offset-4 transition hover:text-primary-hover"
        >
          Sign in
        </a>
      </p>
    </div>
  );
}
