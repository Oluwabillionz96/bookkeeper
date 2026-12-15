import type { Metadata } from "next";

import { AuthShell } from "@/components/auth/auth-shell";
import { LoginForm } from "@/components/login-form";

export const metadata: Metadata = {
  title: "Sign in | Bookkeeper",
  description:
    "Sign in to your Bookkeeper workspace and keep income, expenses, and the numbers that matter current.",
};

export default function LoginPage() {
  return (
    <AuthShell
      headline="Back to the books."
      description="Sign in to your workspace and pick up exactly where you left off."
    >
      <LoginForm />
    </AuthShell>
  );
}
