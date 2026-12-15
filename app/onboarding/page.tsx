import type { Metadata } from "next";

import { AuthShell } from "@/components/auth/auth-shell";
import { BusinessForm } from "@/components/onboarding/business-form";

export const metadata: Metadata = {
  title: "Set up your business | Bookkeeper",
  description:
    "Create your first business to start keeping income, expenses, and reports in one place.",
};

export default function OnboardingPage() {
  return (
    <AuthShell
      headline="Start with a name."
      description="Every set of books begins with a business. Name yours and we'll give the numbers a home."
      footer="Only the name is needed to begin."
    >
      <BusinessForm />
    </AuthShell>
  );
}
