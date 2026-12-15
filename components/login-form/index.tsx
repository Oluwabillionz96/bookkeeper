"use client";

import { AlertCircle, LoaderCircle } from "lucide-react";

import { PasswordInput } from "@/components/auth/password-input";
import { TextField } from "@/components/auth/text-field";

import { useLoginForm } from "./use-login-form";

export function LoginForm() {
  const form = useLoginForm();

  return (
    <div className="w-full max-w-md">
      <h2 className="font-display text-[2rem] leading-tight tracking-[-0.01em] text-[#10231D]">
        Welcome back
      </h2>
      <p className="mt-2 text-[15px] leading-6 text-[#5C6B63]">
        Sign in to keep your books current.
      </p>

      {form.error ? (
        <div
          role="alert"
          className="mt-6 flex items-start gap-2 rounded-lg border border-[#E4C4BE] bg-[#FBEFEC] px-3.5 py-2.5 text-sm text-[#8E2F24]"
        >
          <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" aria-hidden="true" />
          <span>{form.error}</span>
        </div>
      ) : null}

      <form onSubmit={form.handleSubmit} noValidate className="mt-7">
        <TextField
          id="email"
          name="email"
          label="Email"
          type="email"
          autoComplete="email"
          value={form.email}
          error={form.fieldErrors.email?.[0]}
          onChange={form.changeEmail}
        />

        <div className="mt-5">
          <PasswordInput
            id="password"
            name="password"
            label="Password"
            value={form.password}
            autoComplete="current-password"
            visible={form.showPassword}
            error={form.fieldErrors.password?.[0]}
            onChange={form.changePassword}
            onToggle={form.togglePassword}
          />
        </div>

        <button
          type="submit"
          disabled={form.pending}
          className="mt-7 inline-flex w-full items-center justify-center gap-2 rounded-lg bg-[#0E2B22] px-4 py-3 text-[15px] font-medium text-[#F3F8F2] transition hover:bg-[#17453A] focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-[#0E2B22]/25 disabled:cursor-not-allowed disabled:opacity-70"
        >
          {form.pending ? (
            <>
              <LoaderCircle
                className="h-4 w-4 animate-spin motion-reduce:animate-none"
                aria-hidden="true"
              />
              Signing in
            </>
          ) : (
            "Sign in"
          )}
        </button>
      </form>

      <p className="mt-8 text-sm text-[#5C6B63]">
        New to Bookkeeper?{" "}
        <a
          href="/register"
          className="font-medium text-[#0E2B22] underline underline-offset-4 transition hover:text-[#17453A]"
        >
          Create an account
        </a>
      </p>
    </div>
  );
}
