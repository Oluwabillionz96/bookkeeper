import type { Metadata } from "next";
import Link from "next/link";
import {
  ArrowRight,
  BookOpenText,
  Check,
  Download,
  FileText,
  Lock,
  MessageSquareText,
  PenLine,
  Scale,
  ShieldCheck,
  TrendingUp,
} from "lucide-react";

import { ThemeToggle } from "@/components/theme-toggle";
import { BOOKS } from "@/libs/books";

export const metadata: Metadata = {
  title: "Bookkeeper | Simple books for small businesses",
  description:
    "Record sales, purchases, expenses, and repayments in Naira. Bookkeeper keeps double-entry books, reports, and PDF exports in one place.",
};

const heroPoints = [
  "Manual and AI-assisted recording",
  "Balanced journals behind every report",
  "Downloadable PDF reports",
];

const proofPoints = [
  {
    value: "11",
    label: "Default accounts ready for every new business",
  },
  {
    value: "5",
    label: "Reports ready to download as PDF",
  },
  {
    value: "₦",
    label: "Naira-first records, books, and reports",
  },
  {
    value: "2",
    label: "Ways to record: guided forms and AI chat",
  },
];

const features = [
  {
    icon: MessageSquareText,
    title: "Describe it, review it, save it",
    description:
      "Use the AI chat assistant to record transactions in plain language. It asks for missing details and prepares up to five drafts per conversation. Nothing is saved until you confirm.",
  },
  {
    icon: PenLine,
    title: "Manual entry for everyday records",
    description:
      "Record cash and credit sales, purchases, expenses, owner money, repayments, and returns with guided forms built around Naira amounts.",
  },
  {
    icon: Scale,
    title: "Double-entry from the first transaction",
    description:
      "Every transaction becomes a balanced journal entry with equal debits and credits. Your books and reports come from those same journal lines.",
  },
  {
    icon: BookOpenText,
    title: "Every book in one workspace",
    description:
      "Cash, sales, purchases, returns, debtors, creditors, general journal, and general ledger stay together under one business.",
  },
  {
    icon: TrendingUp,
    title: "Reports that reconcile",
    description:
      "Check the Trial Balance, Income Statement, Debtors Book, and Creditors Book. Control account reconciliation shows whether your subledgers match.",
  },
  {
    icon: Download,
    title: "PDFs ready to share",
    description:
      "Download the Trial Balance, Income Statement, Cash Book, Debtors Summary, and Creditors Summary as PDFs. Your selected dates and filters carry into the export.",
  },
];

const steps = [
  {
    number: "01",
    title: "Set up your business",
    description:
      "Add your business name and, if you want, opening cash, bank, customer, and supplier balances. You can also start from zero.",
  },
  {
    number: "02",
    title: "Record money as it moves",
    description:
      "Enter a transaction by hand or describe it in the AI chat. The assistant prepares drafts, and you confirm before anything is saved.",
  },
  {
    number: "03",
    title: "Open your books and share reports",
    description:
      "Review cash, sales, purchases, debtors, creditors, journals, and ledgers. Download a PDF when you need a record for your files.",
  },
];

const journalFlow = [
  {
    title: "Transaction recorded",
    description: "What happened is stored once, in Naira and on its business date.",
  },
  {
    title: "Journal entry created",
    description: "Total debits and total credits are checked before the record is saved.",
  },
  {
    title: "Journal lines posted",
    description: "Each normal entry has one debit line and one credit line for the same amount.",
  },
  {
    title: "Books and reports built",
    description: "Every book and report is derived from the same recorded journal lines.",
  },
];

const reportGroups = ["Money", "Sales", "Purchases", "Accounting"].map(
  (group) => ({
    group,
    books: BOOKS.filter((book) => book.group === group),
  }),
);

const securityPoints = [
  {
    icon: ShieldCheck,
    title: "Ownership checks on the server",
    description:
      "Each account can access only its own businesses. Business pages and PDF downloads check ownership before showing data.",
  },
  {
    icon: Lock,
    title: "Password and session protection",
    description:
      "Passwords are hashed with Argon2id. Sessions use an HTTP-only cookie, so browser scripts cannot read the session token.",
  },
  {
    icon: FileText,
    title: "Clear reporting limits",
    description:
      "The Income Statement reports a preliminary result and states plainly that inventory and Cost of Goods Sold are not adjusted.",
  },
];

const previewTransactions = [
  {
    description: "Cash sale · 12 bags of rice",
    date: "Today",
    amount: "+₦85,000",
    tone: "text-[#8be0b3]",
  },
  {
    description: "Business expense · Shop rent",
    date: "Yesterday",
    amount: "−₦120,000",
    tone: "text-[#f2a79c]",
  },
  {
    description: "Credit sale · Amina Bello",
    date: "Yesterday",
    amount: "+₦150,000",
    tone: "text-[#8be0b3]",
  },
];

function Brand() {
  return (
    <Link
      href="/"
      className="flex items-center gap-2.5 rounded-lg focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-primary/25"
    >
      <span className="grid h-8 w-8 place-items-center rounded-[7px] bg-accent font-display text-[17px] font-semibold leading-none text-accent-foreground">
        B
      </span>
      <span className="font-display text-[19px] tracking-[-0.01em]">
        Bookkeeper
      </span>
    </Link>
  );
}

function DashboardPreview() {
  return (
    <div className="relative mx-auto w-full max-w-xl">
      <div
        aria-hidden="true"
        className="absolute -inset-4 rotate-1 rounded-[1.9rem] border border-border bg-surface-muted/70 sm:-inset-5"
      />
      <div className="relative rounded-2xl border border-border bg-panel p-2 shadow-[0_28px_80px_-28px_rgba(14,43,34,0.55)]">
        <div className="rounded-[calc(1rem-2px)] border border-white/10 bg-panel p-4 text-panel-foreground sm:p-5">
          <div className="flex items-start justify-between gap-4">
            <div>
              <p className="text-[11px] font-medium uppercase tracking-[0.15em] text-panel-subtle">
                Business dashboard
              </p>
              <p className="mt-1 font-display text-[1.35rem] leading-tight tracking-[-0.01em]">
                Kemi &amp; Co. Stores
              </p>
            </div>
            <span className="rounded-full border border-white/15 bg-white/[0.06] px-2.5 py-1 text-[10px] font-medium uppercase tracking-[0.12em] text-panel-muted">
              Sample data
            </span>
          </div>

          <dl className="mt-5 grid grid-cols-2 gap-2.5">
            {[
              { label: "Cash balance", value: "₦425,000" },
              { label: "Bank balance", value: "₦1,250,000" },
              { label: "Total sales", value: "₦2,480,000" },
              { label: "Total expenses", value: "₦310,000" },
            ].map((item) => (
              <div
                key={item.label}
                className="rounded-xl border border-white/10 bg-white/[0.04] px-3.5 py-3"
              >
                <dt className="text-[10px] font-medium uppercase tracking-[0.12em] text-panel-subtle">
                  {item.label}
                </dt>
                <dd className="mt-1.5 font-display text-[1.15rem] leading-none tracking-[-0.01em] tabular-nums text-panel-foreground sm:text-[1.3rem]">
                  {item.value}
                </dd>
              </div>
            ))}
          </dl>

          <div className="mt-4 rounded-xl border border-white/10 bg-white/[0.04]">
            <div className="flex items-center justify-between border-b border-white/10 px-3.5 py-2.5">
              <p className="text-[11px] font-medium uppercase tracking-[0.12em] text-panel-subtle">
                Recent transactions
              </p>
              <span className="text-[11px] text-panel-subtle">Naira (₦)</span>
            </div>
            <ul className="divide-y divide-white/10">
              {previewTransactions.map((transaction) => (
                <li
                  key={transaction.description}
                  className="flex items-center justify-between gap-3 px-3.5 py-3"
                >
                  <div className="min-w-0">
                    <p className="truncate text-[13px] font-medium text-panel-foreground">
                      {transaction.description}
                    </p>
                    <p className="mt-0.5 text-[11px] text-panel-subtle">
                      {transaction.date}
                    </p>
                  </div>
                  <span
                    className={`shrink-0 text-[13px] font-medium tabular-nums ${transaction.tone}`}
                  >
                    {transaction.amount}
                  </span>
                </li>
              ))}
            </ul>
          </div>

          <div className="mt-4 flex items-center gap-2.5 rounded-xl border border-accent/25 bg-accent/10 px-3.5 py-3">
            <span className="grid h-7 w-7 shrink-0 place-items-center rounded-lg bg-accent text-accent-foreground">
              <Check className="h-4 w-4" aria-hidden="true" />
            </span>
            <div>
              <p className="text-[12px] font-medium text-panel-foreground">
                Trial balance balanced
              </p>
              <p className="text-[11px] text-panel-subtle">
                Total debits equal total credits
              </p>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}

export default function Home() {
  return (
    <div className="min-h-screen bg-background text-foreground">
      <header className="sticky top-0 z-50 border-b border-border/80 bg-background/85 backdrop-blur">
        <div className="mx-auto flex h-16 w-full max-w-6xl items-center justify-between gap-5 px-5 sm:px-8">
          <div className="shrink-0">
            <Brand />
          </div>

          <nav
            aria-label="Landing page"
            className="hidden flex-1 items-center justify-center gap-7 text-sm font-medium text-muted md:flex"
          >
            <a
              href="#features"
              className="transition hover:text-foreground focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-primary/25"
            >
              Features
            </a>
            <a
              href="#how-it-works"
              className="transition hover:text-foreground focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-primary/25"
            >
              How it works
            </a>
            <a
              href="#reports"
              className="transition hover:text-foreground focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-primary/25"
            >
              Reports
            </a>
            <a
              href="#security"
              className="transition hover:text-foreground focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-primary/25"
            >
              Security
            </a>
          </nav>

          <div className="flex shrink-0 items-center gap-2">
            <ThemeToggle />
            <Link
              href="/login"
              className="hidden min-h-11 items-center justify-center rounded-lg px-3 text-sm font-medium text-muted transition hover:text-foreground focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-primary/25 sm:inline-flex"
            >
              Sign in
            </Link>
            <Link
              href="/register"
              className="inline-flex min-h-11 items-center justify-center gap-1.5 rounded-lg bg-primary px-4 text-sm font-medium text-primary-foreground transition hover:bg-primary-hover focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-primary/25"
            >
              Get started
              <ArrowRight className="h-4 w-4" aria-hidden="true" />
            </Link>
          </div>
        </div>
      </header>

      <main>
        <section className="relative overflow-hidden border-b border-border">
          <div
            aria-hidden="true"
            className="pointer-events-none absolute inset-0 opacity-40 [background-image:linear-gradient(to_right,var(--border)_1px,transparent_1px),linear-gradient(to_bottom,var(--border)_1px,transparent_1px)] [background-size:56px_56px] [mask-image:linear-gradient(to_bottom,black,transparent_88%)]"
          />
          <div
            aria-hidden="true"
            className="pointer-events-none absolute -right-40 top-[-8rem] h-[32rem] w-[32rem] rounded-full bg-glow/20 blur-[120px]"
          />
          <div
            aria-hidden="true"
            className="pointer-events-none absolute -left-40 bottom-[-12rem] h-[26rem] w-[26rem] rounded-full bg-accent/15 blur-[110px]"
          />

          <div className="relative mx-auto grid w-full max-w-6xl gap-14 px-5 py-16 sm:px-8 lg:grid-cols-[1.04fr_0.96fr] lg:items-center lg:gap-12 lg:py-24">
            <div>
              <p className="inline-flex items-center gap-2 rounded-full border border-border bg-surface/80 px-3 py-1.5 text-[11px] font-medium uppercase tracking-[0.14em] text-eyebrow">
                <span className="h-1.5 w-1.5 rounded-full bg-accent" />
                Bookkeeping for Nigerian small businesses
              </p>

              <h1 className="mt-5 max-w-2xl font-display text-[clamp(3rem,7vw,5.4rem)] leading-[0.98] tracking-[-0.03em]">
                Your books, finally in order.
              </h1>

              <p className="mt-6 max-w-xl text-[16px] leading-7 text-muted">
                Record sales, purchases, expenses, and repayments in Naira.
                Bookkeeper turns each transaction into balanced double-entry
                records and clear reports, so you always know where your money
                stands.
              </p>

              <div className="mt-8 flex flex-wrap items-center gap-3">
                <Link
                  href="/register"
                  className="inline-flex min-h-12 items-center justify-center gap-2 rounded-lg bg-primary px-5 py-3 text-sm font-medium text-primary-foreground transition hover:bg-primary-hover focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-primary/25"
                >
                  Create an account
                  <ArrowRight className="h-4 w-4" aria-hidden="true" />
                </Link>
                <Link
                  href="/login"
                  className="inline-flex min-h-12 items-center justify-center rounded-lg border border-border bg-surface px-5 py-3 text-sm font-medium text-foreground transition hover:bg-surface-muted focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-primary/25"
                >
                  Sign in
                </Link>
              </div>

              <ul className="mt-8 grid gap-2.5 text-sm text-muted sm:grid-cols-2">
                {heroPoints.map((point) => (
                  <li key={point} className="flex items-center gap-2">
                    <span className="grid h-5 w-5 shrink-0 place-items-center rounded-full bg-success/10 text-success-text">
                      <Check className="h-3 w-3" aria-hidden="true" />
                    </span>
                    {point}
                  </li>
                ))}
              </ul>

              <p className="mt-6 text-xs leading-5 text-subtle">
                Start with just your business name. Opening balances are
                optional.
              </p>
            </div>

            <DashboardPreview />
          </div>
        </section>

        <section
          aria-label="Bookkeeper at a glance"
          className="border-b border-border bg-surface/60"
        >
          <dl className="mx-auto grid w-full max-w-6xl grid-cols-2 gap-x-6 gap-y-8 px-5 py-10 sm:px-8 lg:grid-cols-4 lg:py-12">
            {proofPoints.map((point) => (
              <div key={point.label}>
                <dt className="sr-only">{point.label}</dt>
                <dd>
                  <span className="block font-display text-[2.2rem] leading-none tracking-[-0.02em] text-foreground">
                    {point.value}
                  </span>
                  <span className="mt-2 block max-w-[15rem] text-[13px] leading-5 text-muted">
                    {point.label}
                  </span>
                </dd>
              </div>
            ))}
          </dl>
        </section>

        <section
          id="features"
          aria-labelledby="features-heading"
          className="mx-auto w-full max-w-6xl scroll-mt-20 px-5 py-20 sm:px-8 lg:py-28"
        >
          <div className="max-w-2xl">
            <p className="text-[12px] font-medium uppercase tracking-[0.16em] text-eyebrow">
              Everything in one place
            </p>
            <h2
              id="features-heading"
              className="mt-3 font-display text-[clamp(2.2rem,4.5vw,3.5rem)] leading-[1.04] tracking-[-0.02em]"
            >
              A complete set of books, without the spreadsheet juggling.
            </h2>
            <p className="mt-5 max-w-xl text-[15px] leading-7 text-muted">
              Record the day-to-day money movement in the way that suits you.
              Bookkeeper keeps the accounting records organised behind it.
            </p>
          </div>

          <div className="mt-10 grid gap-4 md:grid-cols-2 lg:grid-cols-3">
            {features.map((feature) => {
              const Icon = feature.icon;

              return (
                <article
                  key={feature.title}
                  className="rounded-2xl border border-border bg-surface p-6 transition hover:border-border-strong hover:bg-surface-muted"
                >
                  <span className="grid h-10 w-10 place-items-center rounded-xl bg-accent/15 text-eyebrow">
                    <Icon className="h-5 w-5" aria-hidden="true" />
                  </span>
                  <h3 className="mt-5 font-display text-[1.35rem] leading-tight tracking-[-0.01em]">
                    {feature.title}
                  </h3>
                  <p className="mt-2 text-sm leading-6 text-muted">
                    {feature.description}
                  </p>
                </article>
              );
            })}
          </div>
        </section>

        <section
          id="how-it-works"
          aria-labelledby="how-it-works-heading"
          className="relative scroll-mt-20 overflow-hidden border-y border-border bg-panel text-panel-foreground"
        >
          <div
            aria-hidden="true"
            className="pointer-events-none absolute inset-0 [background-image:repeating-linear-gradient(to_bottom,transparent_0,transparent_43px,rgba(198,161,91,0.10)_43px,rgba(198,161,91,0.10)_44px)]"
          />
          <div
            aria-hidden="true"
            className="pointer-events-none absolute -right-28 top-1/4 h-80 w-80 rounded-full bg-glow opacity-30 blur-[110px]"
          />

          <div className="relative mx-auto grid w-full max-w-6xl gap-12 px-5 py-20 sm:px-8 lg:grid-cols-[1fr_0.9fr] lg:gap-16 lg:py-28">
            <div>
              <p className="text-[12px] font-medium uppercase tracking-[0.16em] text-accent">
                How it works
              </p>
              <h2
                id="how-it-works-heading"
                className="mt-3 max-w-xl font-display text-[clamp(2.2rem,4.5vw,3.5rem)] leading-[1.04] tracking-[-0.02em] text-panel-foreground"
              >
                From a quick record to books you can trust.
              </h2>
              <p className="mt-5 max-w-lg text-[15px] leading-7 text-panel-muted">
                You do not need to understand journal entries to use
                Bookkeeper. You record what happened, and the books follow.
              </p>

              <ol className="mt-10 space-y-8">
                {steps.map((step) => (
                  <li key={step.number} className="flex gap-5">
                    <span className="mt-0.5 font-display text-[1.15rem] leading-none text-accent tabular-nums">
                      {step.number}
                    </span>
                    <span
                      aria-hidden="true"
                      className="mt-2 hidden h-px w-8 shrink-0 bg-accent/40 sm:block"
                    />
                    <div>
                      <h3 className="font-display text-[1.4rem] leading-tight tracking-[-0.01em] text-panel-foreground">
                        {step.title}
                      </h3>
                      <p className="mt-2 max-w-lg text-sm leading-6 text-panel-muted">
                        {step.description}
                      </p>
                    </div>
                  </li>
                ))}
              </ol>
            </div>

            <div className="self-center rounded-2xl border border-white/10 bg-white/[0.04] p-5 backdrop-blur-sm sm:p-7">
              <div className="flex items-center justify-between gap-4 border-b border-white/10 pb-4">
                <div>
                  <p className="text-[11px] font-medium uppercase tracking-[0.14em] text-panel-subtle">
                    Double-entry, explained
                  </p>
                  <h3 className="mt-1 font-display text-[1.4rem] leading-tight tracking-[-0.01em] text-panel-foreground">
                    One record, many reports
                  </h3>
                </div>
                <span className="grid h-9 w-9 shrink-0 place-items-center rounded-lg bg-accent text-accent-foreground">
                  <Scale className="h-4 w-4" aria-hidden="true" />
                </span>
              </div>

              <ol className="mt-6 space-y-6">
                {journalFlow.map((item, index) => (
                  <li key={item.title} className="relative flex gap-4">
                    {index < journalFlow.length - 1 ? (
                      <span
                        aria-hidden="true"
                        className="absolute left-[11px] top-6 h-[calc(100%+0.75rem)] w-px bg-white/10"
                      />
                    ) : null}
                    <span className="relative z-10 mt-0.5 grid h-[23px] w-[23px] shrink-0 place-items-center rounded-full border border-accent/40 bg-panel text-[10px] font-medium text-accent">
                      {index + 1}
                    </span>
                    <div>
                      <p className="text-sm font-medium text-panel-foreground">
                        {item.title}
                      </p>
                      <p className="mt-1 text-[13px] leading-6 text-panel-muted">
                        {item.description}
                      </p>
                    </div>
                  </li>
                ))}
              </ol>

              <p className="mt-6 rounded-xl border border-accent/20 bg-accent/10 px-4 py-3 text-[13px] leading-6 text-panel-muted">
                Opening balances follow the same rule. Each non-zero component
                gets its own balanced journal entry.
              </p>
            </div>
          </div>
        </section>

        <section
          id="reports"
          aria-labelledby="reports-heading"
          className="mx-auto w-full max-w-6xl scroll-mt-20 px-5 py-20 sm:px-8 lg:py-28"
        >
          <div className="flex flex-col gap-6 lg:flex-row lg:items-end lg:justify-between">
            <div className="max-w-2xl">
              <p className="text-[12px] font-medium uppercase tracking-[0.16em] text-eyebrow">
                Books and reports
              </p>
              <h2
                id="reports-heading"
                className="mt-3 font-display text-[clamp(2.2rem,4.5vw,3.5rem)] leading-[1.04] tracking-[-0.02em]"
              >
                Every report you expect. One source of truth.
              </h2>
              <p className="mt-5 max-w-xl text-[15px] leading-7 text-muted">
                Each book filters its records by date and relevant details.
                Because the books come from the same journal, the numbers stay
                connected.
              </p>
            </div>
            <Link
              href="/register"
              className="inline-flex w-fit items-center gap-1.5 text-sm font-medium text-foreground underline decoration-accent decoration-2 underline-offset-4 transition hover:text-muted focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-primary/25"
            >
              Start your books
              <ArrowRight className="h-4 w-4" aria-hidden="true" />
            </Link>
          </div>

          <div className="mt-10 grid gap-4 md:grid-cols-2">
            {reportGroups.map((group) => (
              <article
                key={group.group}
                className="rounded-2xl border border-border bg-surface p-6"
              >
                <div className="flex items-center justify-between gap-4 border-b border-border pb-4">
                  <h3 className="font-display text-[1.45rem] leading-tight tracking-[-0.01em]">
                    {group.group}
                  </h3>
                  <span className="rounded-full border border-border bg-surface-muted px-2.5 py-1 text-[11px] font-medium text-subtle">
                    {group.books.length}{" "}
                    {group.books.length === 1 ? "book" : "books"}
                  </span>
                </div>

                <ul className="mt-4 divide-y divide-border">
                  {group.books.map((book) => {
                    const Icon = book.icon;

                    return (
                      <li key={book.id} className="flex gap-3.5 py-3.5 first:pt-0 last:pb-0">
                        <span className="mt-0.5 grid h-8 w-8 shrink-0 place-items-center rounded-lg bg-surface-muted text-muted">
                          <Icon className="h-4 w-4" aria-hidden="true" />
                        </span>
                        <div>
                          <p className="text-sm font-medium text-foreground">
                            {book.name}
                          </p>
                          <p className="mt-1 text-[13px] leading-6 text-muted">
                            {book.description}
                          </p>
                        </div>
                      </li>
                    );
                  })}
                </ul>
              </article>
            ))}
          </div>

          <div className="mt-6 flex flex-col gap-5 rounded-2xl border border-border bg-surface-muted p-6 sm:flex-row sm:items-center sm:justify-between sm:p-7">
            <div className="flex items-start gap-4">
              <span className="grid h-11 w-11 shrink-0 place-items-center rounded-xl bg-surface text-foreground">
                <Download className="h-5 w-5" aria-hidden="true" />
              </span>
              <div>
                <h3 className="font-display text-[1.35rem] leading-tight tracking-[-0.01em]">
                  Take your reports with you
                </h3>
                <p className="mt-1.5 max-w-2xl text-sm leading-6 text-muted">
                  Export the Trial Balance, Income Statement, Cash Book,
                  Debtors Summary, and Creditors Summary as real PDF files.
                  Each file includes the business name, report title, period or
                  as-of date, generation time, Naira label, and page numbers.
                </p>
              </div>
            </div>
            <Link
              href="/register"
              className="inline-flex min-h-11 shrink-0 items-center justify-center gap-2 rounded-lg bg-primary px-4 py-2.5 text-sm font-medium text-primary-foreground transition hover:bg-primary-hover focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-primary/25"
            >
              Create an account
              <ArrowRight className="h-4 w-4" aria-hidden="true" />
            </Link>
          </div>
        </section>

        <section
          id="security"
          aria-labelledby="security-heading"
          className="scroll-mt-20 border-t border-border bg-surface/60"
        >
          <div className="mx-auto grid w-full max-w-6xl gap-10 px-5 py-20 sm:px-8 lg:grid-cols-[0.85fr_1.15fr] lg:gap-16 lg:py-24">
            <div>
              <p className="text-[12px] font-medium uppercase tracking-[0.16em] text-eyebrow">
                Privacy and trust
              </p>
              <h2
                id="security-heading"
                className="mt-3 font-display text-[clamp(2.2rem,4.5vw,3.3rem)] leading-[1.04] tracking-[-0.02em]"
              >
                Your books are yours alone.
              </h2>
              <p className="mt-5 max-w-md text-[15px] leading-7 text-muted">
                Financial records are private. Bookkeeper keeps access tied to
                your account and keeps the reporting limits visible.
              </p>
              <p className="mt-6 rounded-xl border border-border bg-surface px-4 py-3 text-[13px] leading-6 text-muted">
                Bookkeeper reports are not audited financial statements.
                Lenders set their own requirements and make their own decisions.
              </p>
            </div>

            <div className="grid gap-4">
              {securityPoints.map((point) => {
                const Icon = point.icon;

                return (
                  <article
                    key={point.title}
                    className="flex gap-4 rounded-2xl border border-border bg-surface p-5 sm:p-6"
                  >
                    <span className="grid h-10 w-10 shrink-0 place-items-center rounded-xl bg-surface-muted text-foreground">
                      <Icon className="h-5 w-5" aria-hidden="true" />
                    </span>
                    <div>
                      <h3 className="font-display text-[1.3rem] leading-tight tracking-[-0.01em]">
                        {point.title}
                      </h3>
                      <p className="mt-1.5 text-sm leading-6 text-muted">
                        {point.description}
                      </p>
                    </div>
                  </article>
                );
              })}
            </div>
          </div>
        </section>

        <section className="mx-auto w-full max-w-6xl px-5 py-16 sm:px-8 lg:py-24">
          <div className="relative overflow-hidden rounded-[2rem] bg-panel px-6 py-12 text-panel-foreground sm:px-12 lg:px-16 lg:py-16">
            <div
              aria-hidden="true"
              className="pointer-events-none absolute inset-y-0 left-8 w-px bg-accent/25 sm:left-12 lg:left-16"
            />
            <div
              aria-hidden="true"
              className="pointer-events-none absolute -right-20 top-1/2 h-72 w-72 -translate-y-1/2 rounded-full bg-glow opacity-30 blur-[100px]"
            />

            <div className="relative flex flex-col gap-8 lg:flex-row lg:items-center lg:justify-between">
              <div className="max-w-2xl">
                <p className="text-[12px] font-medium uppercase tracking-[0.16em] text-accent">
                  Start with a name
                </p>
                <h2 className="mt-3 font-display text-[clamp(2.3rem,5vw,3.9rem)] leading-[1.02] tracking-[-0.02em] text-panel-foreground">
                  Give every naira a clear paper trail.
                </h2>
                <p className="mt-5 max-w-xl text-[15px] leading-7 text-panel-muted">
                  Create an account, add your business, and record your first
                  transaction in minutes. Opening balances are optional.
                </p>
              </div>

              <div className="flex shrink-0 flex-col gap-3 sm:flex-row lg:flex-col">
                <Link
                  href="/register"
                  className="inline-flex min-h-12 items-center justify-center gap-2 rounded-lg bg-accent px-5 py-3 text-sm font-medium text-accent-foreground transition hover:bg-[#d4b26e] focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-accent/30"
                >
                  Create an account
                  <ArrowRight className="h-4 w-4" aria-hidden="true" />
                </Link>
                <Link
                  href="/login"
                  className="inline-flex min-h-12 items-center justify-center rounded-lg border border-white/20 bg-white/[0.06] px-5 py-3 text-sm font-medium text-panel-foreground transition hover:bg-white/[0.12] focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-accent/30"
                >
                  Sign in
                </Link>
              </div>
            </div>
          </div>
        </section>
      </main>

      <footer className="border-t border-border">
        <div className="mx-auto flex w-full max-w-6xl flex-col gap-6 px-5 py-9 sm:px-8 md:flex-row md:items-center md:justify-between">
          <div>
            <Brand />
            <p className="mt-3 max-w-xs text-[13px] leading-6 text-muted">
              Double-entry bookkeeping and clear reports for small businesses
              in Nigeria.
            </p>
          </div>

          <nav
            aria-label="Footer"
            className="flex flex-wrap items-center gap-x-6 gap-y-3 text-sm font-medium text-muted"
          >
            <a
              href="#features"
              className="transition hover:text-foreground focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-primary/25"
            >
              Features
            </a>
            <a
              href="#how-it-works"
              className="transition hover:text-foreground focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-primary/25"
            >
              How it works
            </a>
            <a
              href="#reports"
              className="transition hover:text-foreground focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-primary/25"
            >
              Reports
            </a>
            <Link
              href="/login"
              className="transition hover:text-foreground focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-primary/25"
            >
              Sign in
            </Link>
            <Link
              href="/register"
              className="transition hover:text-foreground focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-primary/25"
            >
              Create account
            </Link>
          </nav>
        </div>

        <div className="border-t border-border/70">
          <div className="mx-auto flex w-full max-w-6xl flex-col gap-2 px-5 py-5 text-[12px] leading-5 text-subtle sm:flex-row sm:items-center sm:justify-between sm:px-8">
            <p>Reports are not audited financial statements.</p>
            <p>Bookkeeper · Naira (₦) bookkeeping</p>
          </div>
        </div>
      </footer>
    </div>
  );
}
