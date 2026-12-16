import type { Metadata } from "next";
import { redirect } from "next/navigation";

import { AuthShell } from "@/components/auth/auth-shell";
import { BusinessForm } from "@/components/onboarding/business-form";
import { readSession } from "@/libs/session";

export const metadata: Metadata = {
  title: "Add a business | Bookkeeper",
  description: "Create a new business to keep its income and expenses in order.",
};

export const instant = false;

export default async function NewBusinessPage() {
  const session = await readSession();

  if (!session) {
    redirect("/api/auth/logout");
  }

  return (
    <AuthShell
      headline="A new set of books."
      description="Add a business and keep its income, expenses, and reports together. You can add what it already has now, or start from zero and add opening balances later."
      footer="Only the name is required. Opening balances are optional."
    >
      <BusinessForm
        eyebrow="New business"
        title="Add a business"
        description="Name the business you want to keep books for. You can add more later."
        backHref="/businesses"
      />
    </AuthShell>
  );
}
