import type { Metadata } from "next";

import { ThemeToggle } from "@/components/theme-toggle";

export const metadata: Metadata = {
  title: "Dashboard | Bookkeeper",
  description: "Your Bookkeeper workspace.",
};

export default function DashboardPage() {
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
          Your workspace is ready.
        </h1>
        <p className="mt-5 max-w-xl text-[15px] leading-7 text-muted">
          This is where your books will live. Income, expenses, and reports are
          coming next.
        </p>

        <div className="mt-10 max-w-xl rounded-lg border border-dashed border-border-strong bg-surface-muted px-5 py-6">
          <p className="font-display text-lg">Nothing here yet.</p>
          <p className="mt-1 text-sm leading-6 text-muted">
            We are building the tools that keep every number in its place.
          </p>
        </div>
      </section>
    </main>
  );
}
