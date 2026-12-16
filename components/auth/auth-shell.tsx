import Link from "next/link";
import type { ReactNode } from "react";

import { ThemeToggle } from "@/components/theme-toggle";

type AuthShellProps = {
  headline: string;
  description: string;
  footer?: string;
  children: ReactNode;
};

export function AuthShell({
  headline,
  description,
  footer = "For sole traders, studios, and small shops.",
  children,
}: AuthShellProps) {
  return (
    <main className="grid min-h-screen grid-cols-1 lg:h-screen lg:overflow-hidden lg:grid-cols-[1.05fr_0.95fr]">
      <section className="relative flex flex-col overflow-hidden bg-panel px-6 py-9 sm:px-10 lg:h-screen lg:px-14 lg:py-12">
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 [background-image:repeating-linear-gradient(to_bottom,transparent_0,transparent_43px,rgba(198,161,91,0.10)_43px,rgba(198,161,91,0.10)_44px)]"
        />
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-y-0 left-8 w-px bg-accent/25 sm:left-12 lg:left-16"
        />
        <div
          aria-hidden="true"
          className="pointer-events-none absolute -right-24 top-1/3 h-72 w-72 rounded-full bg-glow opacity-30 blur-[100px]"
        />

        <header className="relative flex items-center justify-between gap-2.5">
          <div className="flex items-center gap-2.5">
            <span className="grid h-8 w-8 place-items-center rounded-[7px] bg-accent font-display text-[17px] font-semibold leading-none text-accent-foreground">
              B
            </span>
            <span className="font-display text-[19px] tracking-[-0.01em] text-panel-foreground">
              Bookkeeper
            </span>
          </div>
          <div className="flex items-center gap-2 lg:hidden">
            <ThemeToggle />
            <Link
              href="/api/auth/logout"
              className="inline-flex min-h-9 items-center justify-center rounded-lg px-2.5 text-sm font-medium text-muted transition hover:text-foreground focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-primary/25"
            >
              Sign out
            </Link>
          </div>
        </header>

        <div className="relative mt-8 flex flex-col lg:mt-0 lg:flex-1 lg:justify-center lg:py-20">
          <h1 className="font-display text-[clamp(2.2rem,6vw,4.6rem)] leading-[1.05] tracking-[-0.022em] text-panel-foreground">
            {headline}
          </h1>
          <p className="mt-4 max-w-md text-[15px] leading-7 text-panel-muted lg:mt-6">
            {description}
          </p>
        </div>

        <footer className="relative mt-8 text-[13px] leading-6 text-panel-subtle lg:mt-0">
          {footer}
        </footer>
      </section>

      <section className="relative bg-background px-5 sm:px-8 lg:h-screen lg:overflow-y-auto lg:border-l lg:border-border lg:px-14">
        <div className="absolute right-4 top-4 flex items-center gap-2 sm:right-6 sm:top-6">
          <div className="hidden lg:block">
            <ThemeToggle />
          </div>
          <Link
            href="/api/auth/logout"
            className="hidden min-h-9 items-center justify-center rounded-lg px-2.5 text-sm font-medium text-muted transition hover:text-foreground focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-primary/25 lg:inline-flex"
          >
            Sign out
          </Link>
        </div>
        <div className="flex min-h-full items-center justify-center py-14">
          {children}
        </div>
      </section>
    </main>
  );
}
