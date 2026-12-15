import Link from "next/link";

import { ThemeToggle } from "@/components/theme-toggle";

export default function Home() {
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
          Bookkeeping for small businesses
        </p>
        <h1 className="mt-3 max-w-2xl font-display text-[clamp(2.8rem,6vw,4.8rem)] leading-[1.02] tracking-[-0.02em]">
          Your books, finally in order.
        </h1>
        <p className="mt-5 max-w-xl text-[15px] leading-7 text-muted">
          Income, expenses, and the numbers that matter, kept current without
          the spreadsheet gymnastics.
        </p>
        <div className="mt-8 flex flex-wrap items-center gap-3">
          <Link
            href="/register"
            className="inline-flex items-center justify-center rounded-lg bg-primary min-h-11 px-4 py-3 text-sm font-medium text-primary-foreground transition hover:bg-primary-hover focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-primary/25"
          >
            Create an account
          </Link>
          <Link
            href="/login"
            className="inline-flex items-center justify-center rounded-lg border border-border bg-surface min-h-11 px-4 py-3 text-sm font-medium text-foreground transition hover:bg-surface-muted focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-primary/25"
          >
            Sign in
          </Link>
        </div>
      </section>
    </main>
  );
}
