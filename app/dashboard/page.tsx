import type { Metadata } from "next";
import { desc, eq } from "drizzle-orm";
import { redirect } from "next/navigation";

import { BusinessList } from "@/components/dashboard/business-list";
import { DashboardEmptyState } from "@/components/dashboard/empty-state";
import { ThemeToggle } from "@/components/theme-toggle";
import { db } from "@/db";
import { businesses } from "@/db/schema";
import { readSession } from "@/libs/session";

export const metadata: Metadata = {
  title: "Dashboard | Bookkeeper",
  description: "Your Bookkeeper workspace.",
};

export const instant = false;

export default async function DashboardPage() {
  const session = await readSession();

  if (!session) {
    redirect("/api/auth/logout");
  }

  const userBusinesses = await db
    .select()
    .from(businesses)
    .where(eq(businesses.ownerId, session.userId))
    .orderBy(desc(businesses.createdAt));

  const hasBusinesses = userBusinesses.length > 0;

  return (
    <main className="flex min-h-screen flex-col bg-background px-6 py-8 text-foreground sm:px-10">
      <header className="mx-auto flex w-full max-w-3xl items-center gap-2.5">
        <span className="grid h-8 w-8 place-items-center rounded-[7px] bg-accent font-display text-[17px] font-semibold leading-none text-accent-foreground">
          B
        </span>
        <span className="font-display text-[19px] tracking-[-0.01em]">
          Bookkeeper
        </span>
        <div className="ml-auto">
          <ThemeToggle />
        </div>
      </header>

      <section className="mx-auto flex w-full max-w-3xl flex-1 flex-col justify-center py-16">
        <p className="text-[12px] font-medium uppercase tracking-[0.16em] text-eyebrow">
          Dashboard
        </p>
        <h1 className="mt-3 font-display text-[clamp(2.6rem,5vw,4rem)] leading-[1.05] tracking-[-0.02em]">
          {hasBusinesses ? "Your books have a home." : "Your workspace is ready."}
        </h1>
        <p className="mt-5 max-w-xl text-[15px] leading-7 text-muted">
          {hasBusinesses
            ? "Everything for your business lives here. Income, expenses, and reports are coming next."
            : "Start with the business whose books you want to keep. Everything else builds from there."}
        </p>

        {hasBusinesses ? (
          <BusinessList businesses={userBusinesses} />
        ) : (
          <DashboardEmptyState />
        )}
      </section>
    </main>
  );
}
