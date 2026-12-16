import Link from "next/link";
import type { ReactNode } from "react";

import { ThemeToggle } from "@/components/theme-toggle";

type BusinessesWorkspaceLayoutProps = {
  children: ReactNode;
};

export default function BusinessesWorkspaceLayout({
  children,
}: BusinessesWorkspaceLayoutProps) {
  return (
    <main className="flex min-h-screen flex-col bg-background px-6 py-8 text-foreground sm:px-10">
      <header className="mx-auto flex w-full max-w-5xl items-center gap-2.5">
        <Link
          href="/businesses"
          className="flex items-center gap-2.5 rounded-lg focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-primary/25"
        >
          <span className="grid h-8 w-8 place-items-center rounded-[7px] bg-accent font-display text-[17px] font-semibold leading-none text-accent-foreground">
            B
          </span>
          <span className="font-display text-[19px] tracking-[-0.01em]">
            Bookkeeper
          </span>
        </Link>
        <div className="ml-auto flex items-center gap-2">
          <ThemeToggle />
          <Link
            href="/api/auth/logout"
            className="inline-flex min-h-11 items-center justify-center rounded-lg px-3 text-sm font-medium text-muted transition hover:text-foreground focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-primary/25"
          >
            Sign out
          </Link>
        </div>
      </header>

      {children}
    </main>
  );
}
