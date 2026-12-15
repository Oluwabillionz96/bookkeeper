import type { Metadata } from "next";

export const metadata: Metadata = {
  title: "Dashboard | Bookkeeper",
  description: "Your Bookkeeper workspace.",
};

export default function DashboardPage() {
  return (
    <main className="flex min-h-screen flex-col bg-[#F2F4ED] px-6 py-8 text-[#10231D] sm:px-10">
      <header className="mx-auto flex w-full max-w-3xl items-center gap-2.5">
        <span className="grid h-8 w-8 place-items-center rounded-[7px] bg-[#C6A15B] font-display text-[17px] font-semibold leading-none text-[#0E2B22]">
          B
        </span>
        <span className="font-display text-[19px] tracking-[-0.01em]">
          Bookkeeper
        </span>
      </header>

      <section className="mx-auto flex w-full max-w-3xl flex-1 flex-col justify-center py-16">
        <p className="text-[12px] font-medium uppercase tracking-[0.16em] text-[#7A6A45]">
          Dashboard
        </p>
        <h1 className="mt-3 font-display text-[clamp(2.6rem,5vw,4rem)] leading-[1.05] tracking-[-0.02em]">
          Your workspace is ready.
        </h1>
        <p className="mt-5 max-w-xl text-[15px] leading-7 text-[#5C6B63]">
          This is where your books will live. Income, expenses, and reports are
          coming next.
        </p>

        <div className="mt-10 max-w-xl rounded-lg border border-dashed border-[#C9D2C2] bg-[#FAFBF7] px-5 py-6">
          <p className="font-display text-lg">Nothing here yet.</p>
          <p className="mt-1 text-sm leading-6 text-[#5C6B63]">
            We are building the tools that keep every number in its place.
          </p>
        </div>
      </section>
    </main>
  );
}
