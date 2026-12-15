import type { Metadata } from "next";

import { AuthShell } from "@/components/auth/auth-shell";
import { RegisterForm } from "@/components/register-form";

export const metadata: Metadata = {
  title: "Create your account | Bookkeeper",
  description:
    "Set up your Bookkeeper workspace and keep income, expenses, and the numbers that matter in one place.",
};

export default function RegisterPage() {
  return (
    <AuthShell
      headline="Your books, finally in order."
      description="Income, expenses, and the numbers that matter, kept current without the spreadsheet gymnastics."
    >
      <RegisterForm />
    </AuthShell>
  );
}
